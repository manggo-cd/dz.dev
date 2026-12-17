// node --experimental-strip-types --experimental-test-module-mocks --test scripts/songs.test.mjs
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

process.env.VERCEL = "1";
process.env.BLOB_READ_WRITE_TOKEN = "test-only";
class BlobPreconditionFailedError extends Error {}
const blobs = new Map();
let version = 0;
mock.module("@vercel/blob", {
  namedExports: {
    BlobPreconditionFailedError,
    async get(path, options) {
      assert.equal(options.access, "private");
      assert.equal(options.useCache, false);
      const blob = blobs.get(path);
      if (!blob) return null;
      return { statusCode: 200, blob, stream: new Response(blob.body).body };
    },
    async put(path, body, options) {
      assert.equal(options.access, "private");
      assert.equal(options.addRandomSuffix, false);
      const previous = blobs.get(path);
      if (options.allowOverwrite === false) {
        if (previous) throw Error("Already exists");
      } else if (!previous || options.ifMatch !== previous.etag) {
        throw new BlobPreconditionFailedError();
      }
      blobs.set(path, { body, etag: String(++version) });
    },
  },
});
const { GET, POST, PATCH, DELETE } = await import("../app/api/songs/route.ts");
const admin = await import("../app/api/songs/admin/route.ts");
beforeEach(() => {
  blobs.clear();
  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_DEPLOYMENT_ID = "first";
  process.env.ADMIN_TOKEN = "test-only-songs";
});
function post(track, ip = "192.0.2.1") {
  return POST(
    new Request("https://example.org/api/songs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-vercel-forwarded-for": ip,
      },
      body: JSON.stringify({ track, artist: "Artist" }),
    }),
  );
}
const list = async () => (await GET()).json();

function request(method, body, cookie = "", site = "same-origin") {
  return new Request("https://example.org/api/songs", {
    method,
    headers: {
      cookie,
      "Content-Type": "application/json",
      "x-song-admin": "1",
      "sec-fetch-site": site,
    },
    body: JSON.stringify(body),
  });
}
async function login() {
  const res = await admin.POST(
    request("POST", { token: process.env.ADMIN_TOKEN }),
  );
  assert.equal(res.status, 204);
  const header = res.headers.get("set-cookie");
  for (const flag of ["HttpOnly", "Secure", "SameSite=Strict", "Max-Age=1800"])
    assert.ok(header.includes(flag));
  assert.ok(!header.includes(process.env.ADMIN_TOKEN));
  return header.split(";")[0];
}

test("only a valid session can change songs, and it expires or rotates", async (t) => {
  const token = process.env.ADMIN_TOKEN;
  const auth = await login();
  const session = () => admin.GET(request("GET", undefined, auth)).status;
  assert.equal(session(), 204);
  assert.equal(
    (await admin.POST(request("POST", { token: "wrong" }))).status,
    401,
  );
  assert.equal(
    (await admin.POST(request("POST", { token }, "", "cross-site"))).status,
    403,
  );
  assert.equal((await PATCH(request("PATCH", {}))).status, 401);
  assert.equal((await DELETE(request("DELETE", {}, auth + "x"))).status, 401);
  assert.equal(
    (await DELETE(request("DELETE", {}, auth, "cross-site"))).status,
    403,
  );
  assert.equal(
    (
      await DELETE(
        new Request("https://example.org", {
          method: "DELETE",
          headers: { cookie: auth },
        }),
      )
    ).status,
    401,
  );
  const logout = admin.DELETE(request("DELETE", undefined, auth));
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);
  process.env.VERCEL_ENV = "production";
  assert.equal(session(), 401);
  process.env.VERCEL_ENV = "preview";
  delete process.env.ADMIN_TOKEN;
  assert.equal(session(), 401);
  assert.equal((await admin.POST(request("POST", { token }))).status, 503);
  process.env.ADMIN_TOKEN = "rotated";
  assert.equal(session(), 401);
  process.env.ADMIN_TOKEN = token;
  const future = Date.now() + 1801 * 1000;
  t.mock.method(Date, "now", () => future);
  assert.equal(session(), 401);
  assert.equal(blobs.size, 0);
});

test("editing during a post preserves order and identity, stale deletion fails", async () => {
  const auth = await login();
  const [original] = await (await post("Original")).json();
  const replacement = {
    track: " New ",
    artist: "B",
    name: "C",
    note: "D",
    id: "untrusted",
  };
  const edit = (value) =>
    PATCH(request("PATCH", { original, replacement: value }, auth));
  const remove = (row) => DELETE(request("DELETE", { original: row }, auth));
  assert.equal(
    (await edit({ ...replacement, note: "x".repeat(281) })).status,
    400,
  );
  assert.equal((await edit({ ...replacement, track: "  " })).status, 400);
  const [edited, added] = await Promise.all([
    edit(replacement),
    post("Visitor"),
  ]);
  assert.deepEqual([edited.status, added.status], [200, 201]);
  const [visitor, updated] = await list();
  assert.equal(visitor.track, "Visitor");
  assert.deepEqual(updated, { ...replacement, id: original.id, track: "New" });
  assert.equal((await remove(original)).status, 409);
  assert.equal((await edit(replacement)).status, 409);
  const removed = await remove(updated);
  assert.equal(removed.status, 200);
  assert.deepEqual(await removed.json(), [visitor]);
  assert.equal((await remove(updated)).status, 404);
  assert.deepEqual(await list(), [visitor]);
});

test("simultaneous creates and updates preserve both songs and hide counters", async () => {
  assert.deepEqual(await list(), []);
  for (const pair of [
    ["a", "b"],
    ["c", "d"],
  ]) {
    const responses = await Promise.all(pair.map((track) => post(track)));
    for (const response of responses) {
      assert.equal(response.status, 201);
      assert.ok(Array.isArray(await response.json()));
    }
  }
  const songs = await list();
  assert.deepEqual(songs.map((s) => s.track).sort(), ["a", "b", "c", "d"]);
  assert.deepEqual(Object.keys(songs[0]).sort(), [
    "artist",
    "id",
    "name",
    "note",
    "track",
  ]);
  assert.ok(![...blobs.values()][0].body.includes("192.0.2.1"));
});

test("preview posts stay out of production and other previews", async () => {
  assert.equal((await post("preview")).status, 201);
  process.env.VERCEL_DEPLOYMENT_ID = "second";
  assert.deepEqual(await list(), []);
  process.env.VERCEL_ENV = "production";
  assert.deepEqual(await list(), []);
  assert.equal((await post("live")).status, 201);
  process.env.VERCEL_DEPLOYMENT_ID = "third";
  assert.equal((await list())[0].track, "live");
});

test("limit survives simultaneous posts and resets each minute", async (t) => {
  let now = 60000;
  t.mock.method(Date, "now", () => now);
  for (let i = 0; i < 7; i++) assert.equal((await post(String(i))).status, 201);
  const pair = await Promise.all([post("eight"), post("nine")]);
  assert.deepEqual(pair.map((r) => r.status).sort(), [201, 429]);
  assert.equal((await post("another", "192.0.2.2")).status, 201);
  now += 60000;
  assert.equal((await post("next")).status, 201);
  assert.equal((await list()).length, 10);
});

test("retain the latest 80 and never overwrite unreadable data", async () => {
  for (let i = 0; i <= 80; i++)
    assert.equal((await post(String(i), "192.0.2." + i)).status, 201);
  const songs = await list();
  assert.equal(songs.length, 80);
  assert.equal(songs[0].track, "80");
  assert.equal(songs.at(-1).track, "1");
  const blob = [...blobs.values()][0];
  blob.body = "invalid";
  assert.equal((await GET()).status, 503);
  assert.equal((await post("retry")).status, 503);
  assert.equal([...blobs.values()][0].body, "invalid");
});

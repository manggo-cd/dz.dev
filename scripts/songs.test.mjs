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
const { GET, POST } = await import("../app/api/songs/route.ts");
beforeEach(() => {
  blobs.clear();
  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_DEPLOYMENT_ID = "first";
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

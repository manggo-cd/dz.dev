// Run with node --experimental-strip-types --test scripts/spotify.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

for (const k of [
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "SPOTIFY_CLIENT_ID",
  "SPOTIFY_REFRESH_TOKEN",
])
  delete process.env[k];
process.env.VERCEL = "1";
const track = {
  name: "Example",
  type: "track",
  id: "A".repeat(22),
  artists: [{ name: "Artist" }],
  album: { images: [{ url: "https://i.scdn.co/image/123" }] },
};
const empty = { now: null, top: [], recent: [], unavailable: true };
async function run(t, status) {
  let calls = 0;
  let storageCalls = 0;
  if (status === "storage-outage") {
    process.env.KV_REST_API_URL = "https://offline.upstash.io";
    process.env.KV_REST_API_TOKEN = "fake-storage";
  }
  if (status !== "missing") {
    process.env.SPOTIFY_CLIENT_ID = " test ";
    process.env.SPOTIFY_REFRESH_TOKEN = "fake-refresh\n";
  }
  const { getActivity } = await import(
    "../app/api/spotify/spotify.ts?scenario=" + status
  );
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (String(url).startsWith("https://offline.upstash.io")) {
      storageCalls++;
      throw Error("unavailable");
    }
    calls++;
    if (url.endsWith("/api/token")) {
      assert.equal(opts.body.get("client_id"), "test");
      assert.equal(opts.body.get("refresh_token"), "fake-refresh");
      if (status === "revoked") return new Response(null, { status: 400 });
      return Response.json({
        access_token: "fake-token",
        expires_in: 3600,
        refresh_token: status === "storage-outage" ? "fake-rotated" : undefined,
      });
    }
    assert.equal(opts.headers.Authorization, "Bearer fake-token");
    if (url.endsWith("currently-playing")) {
      if (status === "idle") return new Response(null, { status: 204 });
      return Response.json({
        context: { uri: "private-playlist" },
        is_playing: status !== "paused",
        currently_playing_type: "track",
        item: track,
      });
    }
    if (url.includes("recently-played"))
      return Response.json({
        items: [
          { track, played_at: "2026-12-16T00:00:00Z" },
          { track: { ...track, is_local: true } },
        ],
      });
    assert(url.includes("time_range=short_term"));
    if (status === "partial") return new Response(null, { status: 403 });
    return Response.json({ items: [track, { ...track, type: "episode" }] });
  });
  const result = await getActivity();
  if (status === "missing" || status === "revoked") {
    assert.deepEqual(result, empty);
    assert.equal(calls, status === "missing" ? 0 : 1);
    return;
  }
  if (["paused", "idle"].includes(status)) assert.equal(result.now, null);
  else assert.equal(result.now.track, "Example");
  assert.equal(result.recent.length, 1);
  assert.equal(result.top.length, status === "partial" ? 0 : 1);
  assert.equal(result.recent[0].playedAt, Date.parse("2026-12-16T00:00:00Z"));
  assert(!/fake-|private-playlist/.test(JSON.stringify(result)));
  await getActivity();
  assert.equal(calls, 4);
  if (status === "storage-outage") assert.equal(storageCalls, 2);
}
for (const status of [
  "missing",
  "playing",
  "paused",
  "idle",
  "partial",
  "revoked",
  "storage-outage",
])
  test(status, (t) => run(t, status));

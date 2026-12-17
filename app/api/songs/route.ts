import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { appendFile, readFile, mkdir } from "node:fs/promises";
import { createHmac, randomUUID } from "node:crypto";
import path from "node:path";
export const dynamic = "force-dynamic";
// The existing "suggestions" inbox is private. Only new, explicitly public posts belong here.
const file = path.join(process.cwd(), "data", "public-songs.ndjson");
const maxSongs = 80;
const perMinute = 8;
type Song = {
  id: string;
  track: string;
  artist: string;
  note: string;
  name: string;
};
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (status: number) =>
  reply({ error: "Cannot process recommendation" }, status);
type Feed = {
  songs: Song[];
  minute: number;
  counts: Record<string, number>;
};

function feedPath() {
  return process.env.VERCEL_ENV === "production"
    ? "songs/production.json"
    : `songs/preview/${process.env.VERCEL_DEPLOYMENT_ID || "development"}.json`;
}

async function readFeed(): Promise<{ feed: Feed; etag?: string }> {
  const result = await get(feedPath(), { access: "private", useCache: false });
  if (!result) return { feed: { songs: [], minute: 0, counts: {} } };
  if (result.statusCode !== 200 || !result.blob.etag)
    throw Error("Unable to read versioned feed");
  const feed: Feed = await new Response(result.stream).json();
  if (!Array.isArray(feed.songs)) throw Error("Invalid song feed");
  return { feed, etag: result.blob.etag };
}

async function postSong(req: Request, entry: Song) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw Error("Missing song storage token");
  const ip = req.headers.get("x-vercel-forwarded-for") || "unknown";
  // Apply the rate limit and insert in one conditional write across instances.
  for (let attempt = 0; ; attempt++) {
    const { feed, etag } = await readFeed();
    if (feed.songs.some((s) => s.id === entry.id))
      return reply(feed.songs, 201);
    const minute = Math.floor(Date.now() / 60000);
    const counts = minute === feed.minute ? feed.counts : {};
    const key = createHmac("sha256", token)
      .update(`${minute}:${ip}`)
      .digest("hex");
    if ((counts[key] ?? 0) >= perMinute) return error(429);
    counts[key] = (counts[key] ?? 0) + 1;
    const songs = [entry, ...feed.songs].slice(0, maxSongs);
    try {
      await put(feedPath(), JSON.stringify({ songs, minute, counts }), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return reply(songs, 201);
    } catch (e) {
      // An initial create can also race, before an ETag exists.
      if (attempt >= 4 || (etag && !(e instanceof BlobPreconditionFailedError)))
        throw e;
      await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
    }
  }
}

async function localSongs(): Promise<Song[]> {
  try {
    const content = await readFile(file, "utf8");
    return content
      .trim()
      .split("\n")
      .filter(Boolean)
      .slice(-maxSongs)
      .reverse()
      .map((line) => JSON.parse(line));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}
export async function GET() {
  try {
    return reply(
      process.env.VERCEL ? (await readFeed()).feed.songs : await localSongs(),
    );
  } catch {
    return error(503);
  }
}
let localMinute = 0;
let localCount = 0;
export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return error(403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return error(415);
  if (Number(req.headers.get("content-length")) > 4096) return error(413);
  let body;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return error(413);
    body = JSON.parse(raw);
  } catch {
    return error(400);
  }
  const entry: Song = {
    id: randomUUID(),
    track: "",
    artist: "",
    note: "",
    name: "",
  };
  for (const [field, max] of [
    ["track", 100],
    ["artist", 100],
    ["note", 280],
    ["name", 40],
  ] as const) {
    const v = body?.[field] ?? "";
    if (
      typeof v !== "string" ||
      v.length > max ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v)
    )
      return error(400);
    entry[field] = v.trim();
  }
  if (!entry.track || !entry.artist) return error(400);
  try {
    if (process.env.VERCEL) return await postSong(req, entry);
    const now = Math.floor(Date.now() / 60000);
    if (localMinute !== now) {
      localMinute = now;
      localCount = 0;
    }
    if (++localCount > perMinute) return error(429);
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, JSON.stringify(entry) + "\n");
    return reply(await localSongs(), 201);
  } catch {
    return error(503);
  }
}

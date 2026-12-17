import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { createHmac, randomUUID } from "node:crypto";
import path from "node:path";
import { authorized } from "./session.mjs";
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

type Change =
  | { action: "add"; entry: Song; ip: string }
  | { action: "moderate"; original: Song; replacement: Song | null };

function applyChange(feed: Feed, change: Change): Response | null {
  if (change.action === "add") {
    if (feed.songs.some((s) => s.id === change.entry.id))
      return reply(feed.songs, 201);
    const minute = Math.floor(Date.now() / 60000);
    if (feed.minute !== minute) {
      feed.minute = minute;
      feed.counts = {};
    }
    const key = process.env.VERCEL
      ? createHmac("sha256", process.env.BLOB_READ_WRITE_TOKEN!)
          .update(`${minute}:${change.ip}`)
          .digest("hex")
      : "local";
    if ((feed.counts[key] ?? 0) >= perMinute) return error(429);
    feed.counts[key] = (feed.counts[key] ?? 0) + 1;
    feed.songs = [change.entry, ...feed.songs].slice(0, maxSongs);
  } else {
    const { original, replacement } = change;
    const i = feed.songs.findIndex((s) => s.id === original.id);
    if (i < 0) return error(404);
    // Don't delete or replace a row another session has since edited.
    if (fields.some(([field]) => feed.songs[i][field] !== original[field]))
      return error(409);
    if (replacement) feed.songs[i] = replacement;
    else feed.songs.splice(i, 1);
  }
  return null;
}

async function saveHosted(change: Change) {
  // Retry against the latest snapshot if a visitor posts during an edit.
  for (let attempt = 0; ; attempt++) {
    const { feed, etag } = await readFeed();
    const result = applyChange(feed, change);
    if (result) return result;
    try {
      await put(feedPath(), JSON.stringify(feed), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return reply(feed.songs, change.action === "add" ? 201 : 200);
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
let localQueue = Promise.resolve();
const localLimit = { minute: 0, counts: {} };
async function saveLocal(change: Change) {
  const feed = { ...localLimit, songs: await localSongs() };
  const result = applyChange(feed, change);
  if (result) return result;
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = file + "." + randomUUID();
  await writeFile(
    tmp,
    [...feed.songs]
      .reverse()
      .map((s) => JSON.stringify(s) + "\n")
      .join(""),
  );
  await rename(tmp, file);
  localLimit.minute = feed.minute;
  localLimit.counts = feed.counts;
  return reply(feed.songs, change.action === "add" ? 201 : 200);
}

const fields = [
  ["track", 100],
  ["artist", 100],
  ["note", 280],
  ["name", 40],
] as const;
function parseSong(body: Partial<Song>, id: string): Song | null {
  const entry = { id, track: "", artist: "", note: "", name: "" };
  for (const [field, max] of fields) {
    const v = body?.[field] ?? "";
    if (
      typeof v !== "string" ||
      v.length > max ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v)
    )
      return null;
    entry[field] = v.trim();
  }
  return entry.track && entry.artist ? entry : null;
}

async function write(req: Request, method: "POST" | "PATCH" | "DELETE") {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return error(403);
  if (method !== "POST" && !authorized(req)) return error(401);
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
  let change: Change;
  if (method === "POST") {
    const entry = parseSong(body, randomUUID());
    if (!entry) return error(400);
    change = {
      action: "add",
      entry,
      ip: req.headers.get("x-vercel-forwarded-for") || "unknown",
    };
  } else {
    const id = body?.original?.id;
    if (typeof id !== "string" || !id) return error(400);
    const original = parseSong(body.original, id);
    const replacement =
      method === "PATCH" ? parseSong(body.replacement, id) : null;
    if (!original || (method === "PATCH" && !replacement)) return error(400);
    change = { action: "moderate", original, replacement };
  }
  try {
    if (process.env.VERCEL) return await saveHosted(change);
    const result = localQueue.then(() => saveLocal(change));
    localQueue = result.then(
      () => {},
      () => {},
    );
    return await result;
  } catch {
    return error(503);
  }
}

export const POST = (req: Request) => write(req, "POST");
export const PATCH = (req: Request) => write(req, "PATCH");
export const DELETE = (req: Request) => write(req, "DELETE");

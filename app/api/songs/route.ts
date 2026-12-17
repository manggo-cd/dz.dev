import { Redis } from "@upstash/redis";
import { appendFile, readFile, mkdir } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
export const dynamic = "force-dynamic";
// The existing "suggestions" inbox is private. Only new, explicitly public posts belong here.
const key = "portfolio:public-songs:v1";
const file = path.join(process.cwd(), "data", "public-songs.ndjson");
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token =
  process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const fileEnabled = !process.env.VERCEL && !url && !token;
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
async function latest(): Promise<Song[]> {
  if (redis) return redis.lrange<Song>(key, 0, 79);
  if (!fileEnabled) throw Error("Redis is not configured");
  try {
    const content = await readFile(file, "utf8");
    return content
      .trim()
      .split("\n")
      .filter(Boolean)
      .slice(-80)
      .reverse()
      .map((line) => JSON.parse(line));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}
export async function GET() {
  try {
    return reply(await latest());
  } catch {
    return error(503);
  }
}
const localLimit = new Map<string, number>();
let minute = 0;
async function limited(req: Request) {
  const id = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for") || "unknown"
    : "local";
  const now = Math.floor(Date.now() / 60000);
  if (redis) {
    const bucket =
      key +
      ":limit:" +
      now +
      ":" +
      createHash("sha256").update(id).digest("hex");
    const [n] = await redis
      .multi()
      .incr(bucket)
      .expire(bucket, 120)
      .exec<[number, number]>();
    return n > 8;
  }
  if (minute !== now) {
    localLimit.clear();
    minute = now;
  }
  const count = (localLimit.get(id) || 0) + 1;
  localLimit.set(id, count);
  return count > 8;
}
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
    if (await limited(req)) return error(429);
    if (redis) {
      const [, , rows] = await redis
        .multi()
        .lpush(key, entry)
        .ltrim(key, 0, 79)
        .lrange(key, 0, 79)
        .exec<[number, string, Song[]]>();
      return reply(rows, 201);
    }
    if (!fileEnabled) return error(503);
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, JSON.stringify(entry) + "\n");
    return reply(await latest(), 201);
  } catch {
    return error(503);
  }
}

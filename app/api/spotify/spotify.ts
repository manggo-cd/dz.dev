import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";
import type { Track, Activity } from "../../music/types";

type Auth = { clientId: string; refreshToken: string };
const authFile = path.join(process.cwd(), "data", "spotify-auth.json");
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token =
  process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const fromEnv =
  !!process.env.SPOTIFY_CLIENT_ID?.trim() &&
  !!process.env.SPOTIFY_REFRESH_TOKEN?.trim();
async function credentials(): Promise<Auth | null> {
  if (fromEnv)
    return {
      clientId: process.env.SPOTIFY_CLIENT_ID!.trim(),
      refreshToken: process.env.SPOTIFY_REFRESH_TOKEN!.trim(),
    };
  if (process.env.VERCEL) return null;
  try {
    const local = JSON.parse(await readFile(authFile, "utf8"));
    return local.clientId && local.refreshToken ? local : null;
  } catch {
    return null;
  }
}
const fallback: Activity = {
  now: null,
  recent: [],
  top: [],
  unavailable: true,
};
let access = "",
  expires = 0,
  backoff = 0;
let refresh: Promise<string> | undefined;
async function renew(auth: Auth) {
  const key =
    "portfolio:spotify:refresh:" +
    createHash("sha256")
      .update(auth.clientId + ":" + auth.refreshToken)
      .digest("hex");
  const stored = fromEnv && redis ? await redis.get<string>(key) : null;
  const current = stored || auth.refreshToken;
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: auth.clientId,
      refresh_token: current,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    pause(res);
    throw Error("Authorization unavailable");
  }
  const body = await res.json();
  if (typeof body.access_token !== "string")
    throw Error("Invalid authorization response");
  if (
    typeof body.refresh_token === "string" &&
    body.refresh_token !== current
  ) {
    if (!fromEnv)
      await writeFile(
        authFile,
        JSON.stringify({ ...auth, refreshToken: body.refresh_token }),
        { mode: 0o600 },
      );
    else if (redis)
      await redis.set(key, body.refresh_token, { ex: 180 * 86400 });
    else process.env.SPOTIFY_REFRESH_TOKEN = body.refresh_token;
  }
  access = body.access_token;
  expires =
    Date.now() + Math.max(1, (Number(body.expires_in) || 3600) - 60) * 1000;
  return access;
}
function getToken(auth: Auth) {
  if (access && Date.now() < expires) return Promise.resolve(access);
  refresh ??= renew(auth).finally(() => {
    refresh = undefined;
  });
  return refresh;
}
function pause(res: Response) {
  if (res.status === 429)
    backoff =
      Date.now() +
      1000 * Math.max(15, Number(res.headers.get("retry-after")) || 60);
  if (res.status === 401) expires = 0;
}
// Only expose display fields. Never return context, device, playlist or authorization details.
type RawTrack = {
  type?: string;
  id?: string;
  is_local?: boolean;
  name?: string;
  artists?: { name: string }[];
  album?: { images?: { url: string }[] };
};
function clean(item?: RawTrack): Track | null {
  if (
    !item ||
    item.type !== "track" ||
    item.is_local ||
    !item.id ||
    !/^[A-Za-z0-9]{22}$/.test(item.id) ||
    !item.name
  )
    return null;
  const artist = item.artists?.map((a) => a.name).join(", ");
  if (!artist) return null;
  const images = item.album?.images ?? [];
  return {
    track: item.name,
    artist,
    spotify: item.id,
    cover:
      images.find((i) => i.url.startsWith("https://i.scdn.co/image/"))?.url ??
      "",
  };
}
const paths = {
  now: "player/currently-playing",
  recent: "player/recently-played?limit=6",
  top: "top/tracks?time_range=short_term&limit=6",
};
const ttl = { now: 20000, recent: 90000, top: 3600000 };
type Section = keyof typeof paths;
const cached = new Map<Section, { until: number; rows: Track[] }>();
const pending = new Map<Section, Promise<Track[]>>();
async function fetchRows(k: Section, bearer: string) {
  const res = await fetch("https://api.spotify.com/v1/me/" + paths[k], {
    headers: { Authorization: "Bearer " + bearer },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    pause(res);
    throw Error("Activity unavailable");
  }
  const rows: Track[] = [];
  if (res.status !== 204) {
    const data = await res.json();
    if (k === "now") {
      const track =
        data.is_playing && data.currently_playing_type === "track"
          ? clean(data.item)
          : null;
      if (track) rows.push(track);
    } else {
      for (const item of data.items ?? []) {
        const track = clean(k === "recent" ? item.track : item);
        if (!track) continue;
        if (k === "recent" && Number.isFinite(Date.parse(item.played_at)))
          track.playedAt = Date.parse(item.played_at);
        rows.push(track);
        if (rows.length === 6) break;
      }
    }
  }
  cached.set(k, { rows, until: Date.now() + ttl[k] });
  return rows;
}
function section(k: Section, bearer: string): Promise<Track[]> {
  const previous = cached.get(k);
  if (previous && previous.until > Date.now())
    return Promise.resolve(previous.rows);
  const inFlight = pending.get(k);
  if (inFlight) return inFlight;
  const task = fetchRows(k, bearer)
    .catch(() => {
      cached.set(k, { rows: [], until: Date.now() + 30000 });
      return [];
    })
    .finally(() => pending.delete(k));
  pending.set(k, task);
  return task;
}
export async function getActivity(): Promise<Activity> {
  const auth = await credentials();
  if (!auth || backoff > Date.now()) return fallback;
  try {
    const bearer = await getToken(auth);
    const [now, recent, top] = await Promise.all([
      section("now", bearer),
      section("recent", bearer),
      section("top", bearer),
    ]);
    return { now: now[0] ?? null, recent, top };
  } catch {
    backoff = Math.max(backoff, Date.now() + 60000);
    return fallback;
  }
}

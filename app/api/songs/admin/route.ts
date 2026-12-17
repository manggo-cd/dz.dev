import {
  adminRequest,
  authorized,
  sessionCookie,
  validToken,
} from "../session.mjs";

function reply(status: number, cookie?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status, headers });
}

export function GET(req: Request) {
  return reply(authorized(req) ? 204 : 401);
}

// Bound repeated failed unlock attempts on each running instance.
const failures = new Map<string, number>();
let minute = 0;
export async function POST(req: Request) {
  if (!adminRequest(req)) return reply(403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply(415);
  if (!process.env.ADMIN_TOKEN) return reply(503);
  if (Number(req.headers.get("content-length")) > 4096) return reply(413);
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    failures.clear();
    minute = now;
  }
  const ip = req.headers.get("x-vercel-forwarded-for") || "local";
  if ((failures.get(ip) ?? 0) >= 8) return reply(429);
  let body;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return reply(413);
    body = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  if (!validToken(body?.token)) {
    failures.set(ip, (failures.get(ip) ?? 0) + 1);
    return reply(401);
  }
  failures.delete(ip);
  return reply(204, sessionCookie());
}

export function DELETE(req: Request) {
  if (!adminRequest(req)) return reply(403);
  return reply(204, sessionCookie(true));
}

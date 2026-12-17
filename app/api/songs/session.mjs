import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const lifetime = 30 * 60;
const cookieName = () =>
  process.env.VERCEL ? "__Host-song-admin" : "song-admin";

export function adminRequest(req) {
  const site = req.headers.get("sec-fetch-site");
  return (
    (!site || site === "same-origin") && req.headers.get("x-song-admin") === "1"
  );
}

function matches(a, b) {
  const digest = (value) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function validToken(token) {
  const secret = process.env.ADMIN_TOKEN;
  return Boolean(secret && typeof token === "string" && matches(token, secret));
}

function sign(payload) {
  // Bind the session to this deployment and invalidate it on token rotation.
  return createHmac(
    "sha256",
    process.env.BLOB_READ_WRITE_TOKEN || process.env.ADMIN_TOKEN,
  )
    .update(
      JSON.stringify([
        "song-admin",
        process.env.VERCEL_ENV,
        process.env.VERCEL_DEPLOYMENT_ID,
        process.env.ADMIN_TOKEN,
        payload,
      ]),
    )
    .digest("base64url");
}

export function sessionCookie(clear = false) {
  let value = "";
  if (!clear) {
    const payload = `${Date.now() + lifetime * 1000}.${randomBytes(16).toString("hex")}`;
    value = payload + "." + sign(payload);
  }
  return `${cookieName()}=${value}; Path=/; Max-Age=${clear ? 0 : lifetime}; HttpOnly; SameSite=Strict${process.env.VERCEL ? "; Secure" : ""}`;
}

export function authorized(req) {
  if (!process.env.ADMIN_TOKEN || !adminRequest(req)) return false;
  const prefix = cookieName() + "=";
  const value = req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(prefix))
    ?.slice(prefix.length);
  if (!value) return false;
  const [expires, nonce, signature, extra] = value.split(".");
  return Boolean(
    !extra &&
    nonce &&
    signature &&
    Number(expires) > Date.now() &&
    matches(signature, sign(expires + "." + nonce)),
  );
}

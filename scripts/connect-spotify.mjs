import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
const terminal = createInterface({
  input: process.stdin,
  output: process.stdout,
});
const clientId = (
  process.env.SPOTIFY_CLIENT_ID ||
  (await terminal.question("Spotify app client ID (public ID only): "))
).trim();
terminal.close();
if (!/^[a-z0-9]{32}$/i.test(clientId))
  throw Error("Expected a Spotify app client ID.");
const redirect = "http://127.0.0.1:4387/callback";
const verifier = randomBytes(48).toString("base64url");
const state = randomBytes(32).toString("base64url");
const scopes = [
  "user-read-currently-playing",
  "user-read-recently-played",
  "user-top-read",
];
const authorization = new URL("https://accounts.spotify.com/authorize");
authorization.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirect,
  response_type: "code",
  state,
  scope: scopes.join(" "),
  code_challenge_method: "S256",
  code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  show_dialog: "true",
}).toString();
let claimed = false;
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  const u = new URL(req.url, redirect);
  if (
    req.method !== "GET" ||
    req.headers.host !== "127.0.0.1:4387" ||
    u.pathname !== "/callback" ||
    u.searchParams.get("state") !== state ||
    claimed
  ) {
    res.writeHead(400);
    res.end("Unexpected callback.");
    return;
  }
  claimed = true;
  try {
    const code = u.searchParams.get("code");
    if (!code) throw Error();
    const result = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirect,
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await result.json();
    if (
      !result.ok ||
      !data.refresh_token ||
      !scopes.every((s) => data.scope?.split(" ").includes(s))
    )
      throw Error();
    await mkdir("data", { recursive: true });
    await writeFile(
      "data/spotify-auth.json",
      JSON.stringify({ clientId, refreshToken: data.refresh_token }),
      { mode: 0o600 },
    );
    res.end(
      "Connected. Return to the Music page and refresh it. You can close this tab.",
    );
    console.log(
      "Spotify connected locally. Keep data/spotify-auth.json private.",
    );
  } catch {
    process.exitCode = 1;
    res.writeHead(400);
    res.end(
      "Spotify was not connected. Check the app settings and run the command again.",
    );
  } finally {
    server.close();
  }
});
server.listen(4387, "127.0.0.1", () => {
  console.log(
    "Open this link in your browser to share your current track, recent listens and top tracks with portfolio visitors. Sign in with the intended Spotify account.\n\n" +
      authorization.href,
  );
});
setTimeout(() => server.close(), 300000).unref();

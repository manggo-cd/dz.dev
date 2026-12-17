# Daniel Zhou

This is the Next.js implementation of the portfolio. The site uses the App Router and locally hosted artwork and fonts. It was built with Node 22.19.

## Run locally

    npm ci
    npm run dev -- --hostname 127.0.0.1

Open http://localhost:3000. To check the production build, run `npm run build` and then `npm run start`.

## Editing

- Edit the introduction in `app/page.tsx` and the shared 周 home link in `app/components/Header.tsx`.
- Edit roles, community links, projects, article summaries, track IDs and the Spotify profile in `app/data/portfolio.ts`.
- The Work page lives at `/work`. Projects use a carousel with arrow buttons, keyboard navigation, swipe gestures and direct links.
- Writing keeps the original `/blog` URLs and full articles. Reader comments are stored in the current browser only.
- The Music page lives at `/music`. Spotify hosts the covers. The optional player loads only when requested and can be limited to previews.
- Layout styles live in `app/globals.css`. Fonts, their licenses, artwork and logos are in `public/portfolio`.

## Connect your Spotify account

This is optional. Without authorization the page displays the three picks in `app/data/portfolio.ts`. Connecting shares the authorized account’s current track, up to six recent tracks with play times, and up to six top tracks from roughly the past four weeks with anyone visiting the page or its public endpoint. Visitors do not need to sign in. Only connect an account you intend to share.

1. In the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), create or select your Web API app. Development mode requires Premium for the app owner.
2. Register this exact redirect URI in the app settings and save it.

       http://127.0.0.1:4387/callback

3. Run `npm run spotify:connect` in the extracted project folder. Enter the app’s public client ID. Open the printed link on the same computer and approve with your own Spotify account. This uses PKCE and read-only permissions. No client secret is needed.
4. Run `npm run dev -- --hostname 127.0.0.1` and open [Music](http://127.0.0.1:3000/music). The page polls every 30 seconds while visible. It shows the most recent track when playback is idle.

The helper writes `data/spotify-auth.json` locally. Keep this file private. Do not commit it, share it in chat or put it inside a public directory. For deployment, use the hosting provider’s private environment settings to map `clientId` to `SPOTIFY_CLIENT_ID` and `refreshToken` to `SPOTIFY_REFRESH_TOKEN`. Use the Redis configuration below for persistent token rotation. Never use a `NEXT_PUBLIC_` prefix. Use separate authorizations for local and hosted instances.

To disconnect, remove the app’s access in Spotify and remove the corresponding local file or hosted variables. Restart the server or redeploy after changing hosted credentials. Re-run the helper if authorization expires. See [Spotify’s token lifetime guidance](https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens).

Vercel configures Preview and Production separately. For the redesign preview, scope both Spotify variables to Preview and the `codex/portfolio-redesign` branch, then redeploy that branch. When either variable is missing at build time, the Vercel preview shows the prototype’s labeled sample activity until live data is available. Production and local builds never use sample activity. All three tabs remain available even when Spotify is offline.

## Public recommendations

New posts to `/api/songs` appear immediately. The page shows a collapsed list when posts exist. Local development uses the ignored file `data/public-songs.ndjson`. The public feed returns the latest 80 entries and never reads the earlier private inbox.

Connect a private Vercel Blob store to the project in Production and Preview. Redeploy after connecting so the server receives `BLOB_READ_WRITE_TOKEN`. Production uses `songs/production.json`. Each preview uses a separate file under `songs/preview/`. Conditional writes protect simultaneous posts. The private file includes per-minute counters keyed by a rotating hash of each IP address to limit submissions to eight per minute. Only the songs are returned to visitors.

Spotify token rotation still uses an optional Upstash Redis REST pair (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_URL` and `KV_REST_API_TOKEN`).

### Managing public songs

Open `/music#admin` and unlock with the server's `ADMIN_TOKEN`. Use a strong, unique value, shared only with trusted administrators of both the private inbox and public songs. For local testing, set a separate value in `.env.local`. Access is disabled when the variable is missing. Never put the value in a URL or a public environment variable.

Search by song, artist, note or name. Save an edit to publish it immediately, or choose Delete and confirm permanent removal. Refresh fetches new submissions. Sign out to clear the browser's session cookie. Sessions expire after 30 minutes. The hash opens the controls only, and the server checks every write. Preview deployments use isolated test feeds.

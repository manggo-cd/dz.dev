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

New posts to `/api/songs` appear immediately. The page shows a collapsed list when posts exist. Local development uses the ignored file `data/public-songs.ndjson` if Redis is unset. The server returns at most 80 entries. The earlier private inbox and its admin page are separate and are never read by the public feed.

On Vercel, configure an Upstash Redis REST pair with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` or the existing `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Without a pair the public endpoint on Vercel returns 503. Set `SITE_URL` to your canonical URL when hosting outside Vercel. Use a separate store for test submissions. The public list key is `portfolio:public-songs:v1`. You can remove individual public entries from that list in the Redis console.

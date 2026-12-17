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

## Public recommendations

New posts to `/api/songs` appear immediately. The page shows a collapsed list when posts exist. Local development uses the ignored file `data/public-songs.ndjson` if Redis is unset. The server returns at most 80 entries. The earlier private inbox and its admin page are separate and are never read by the public feed.

On Vercel, configure an Upstash Redis REST pair with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` or the existing `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Without a pair the public endpoint on Vercel returns 503. Set `SITE_URL` to your canonical URL when hosting outside Vercel. Use a separate store for test submissions. The public list key is `portfolio:public-songs:v1`. You can remove individual public entries from that list in the Redis console.

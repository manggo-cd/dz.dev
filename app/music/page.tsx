import Music from "./Music";
import { sample } from "./sample";
export const metadata = { title: "Music · Daniel Zhou" };
export default function Page() {
  const showDemo =
    process.env.VERCEL_ENV === "preview" &&
    (!process.env.SPOTIFY_CLIENT_ID?.trim() ||
      !process.env.SPOTIFY_REFRESH_TOKEN?.trim());
  return <Music demoActivity={showDemo ? sample : null} />;
}

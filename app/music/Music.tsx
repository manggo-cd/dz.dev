"use client";
import Arrow from "../components/Arrow";
import { useEffect, useState } from "react";
import { picks, spotifyProfile } from "../data/portfolio";
import Recommendations from "./Recommendations";
import SongAdmin from "./SongAdmin";
import External from "./External";
import type { Activity, Track } from "./types";
import "./listening.css";

function age(playedAt: number) {
  const min = Math.max(0, Math.floor((Date.now() - playedAt) / 60000));
  if (min < 1) return "Just now";
  if (min < 60) return min + "m ago";
  if (min < 1440) return Math.floor(min / 60) + "h ago";
  return Math.floor(min / 1440) + "d ago";
}
function Cover({ song }: { song: Track }) {
  const [failed, setFailed] = useState(false);
  return !song.cover || failed ? (
    <span className="no-art" aria-hidden>
      {song.track.slice(0, 1)}
    </span>
  ) : (
    <img
      src={song.cover}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
const names = {
  recent: "Recently played",
  top: "Top tracks",
  picks: "My picks",
};
type Mode = keyof typeof names;
const link = (song: Track) => "https://open.spotify.com/track/" + song.spotify;
const empty: Activity = { now: null, recent: [], top: [] };
export default function Music({
  demoActivity,
}: {
  demoActivity: Activity | null;
}) {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    const sync = () => setAdmin(window.location.hash === "#admin");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return admin ? <SongAdmin /> : <Listening demoActivity={demoActivity} />;
}

function Listening({ demoActivity }: { demoActivity: Activity | null }) {
  const [data, setData] = useState<Activity | null>(null);
  const demo = !!demoActivity && (!data || data.unavailable === true);
  const activity = demo ? demoActivity : (data ?? empty);
  const [mode, setMode] = useState<Mode | null>(null);
  const [selection, select] = useState<Track | null>(null);
  const [player, setPlayer] = useState<Track | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    let busy = false;
    async function refresh() {
      clearTimeout(timer);
      if (document.hidden || busy) return;
      busy = true;
      try {
        const res = await fetch("/api/spotify", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw Error();
        const result: Activity = await res.json();
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted)
          setData({ ...empty, unavailable: true });
      } finally {
        busy = false;
        if (!controller.signal.aborted && !document.hidden)
          timer = setTimeout(refresh, 30000);
      }
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const lists: Record<Mode, Track[]> = {
    recent: activity.recent,
    top: activity.top,
    picks,
  };
  const active =
    mode ??
    (!data || lists.recent.length
      ? "recent"
      : lists.top.length
        ? "top"
        : "picks");
  const current = activity.now || activity.recent[0] || picks[0];
  const song = selection || current;
  const live = !!activity.now && !selection;
  const label = selection
    ? "Selected track"
    : live
      ? demo
        ? "Now playing · Demo"
        : "Now playing"
      : activity.recent.length
        ? "Last played"
        : "On rotation";
  const reset = () => {
    setPlayer(null);
    select(null);
  };
  function choose(t: Track) {
    select(t);
    if (player) setPlayer(t);
  }
  return (
    <section className="music">
      <Recommendations profile={spotifyProfile}>
        <div className="listening">
          <section className="featured-song">
            <div className="listening-label">
              <span>
                {live && (
                  <span className="meter" aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                )}
                {label}
              </span>
              {selection && (
                <button onClick={reset}>
                  {demo
                    ? "Back to demo"
                    : activity.now
                      ? "Back to live"
                      : "Reset"}
                </button>
              )}
            </div>
            <a
              className="pressing"
              href={link(song)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={"Open " + song.track + " on Spotify"}
            >
              <span className="vinyl" />
              <span className="album-art">
                <Cover key={song.spotify} song={song} />
              </span>
            </a>
            <div className="song-info" aria-live="polite">
              <h2>{song.track}</h2>
              <p>{song.artist}</p>
            </div>
            <div className="track-actions">
              <button
                className="listenhere"
                aria-controls="player"
                aria-expanded={!!player}
                onClick={() => {
                  if (player) setPlayer(null);
                  else {
                    select(song);
                    setPlayer(song);
                  }
                }}
              >
                {player ? "Close player" : "Listen here"}
              </button>
              {song.apple && (
                <External
                  url={"https://music.apple.com/us/song/" + song.apple}
                  label="Apple Music"
                />
              )}
            </div>
          </section>
          <section className="listening-log" aria-label="Spotify listening">
            <div
              className="music-tabs"
              role="group"
              aria-label="Listening history"
            >
              {(Object.keys(names) as Mode[]).map((k) => (
                <button
                  key={k}
                  aria-pressed={active === k}
                  onClick={() => setMode(k)}
                >
                  {names[k]}
                </button>
              ))}
            </div>
            <div className="playlog" key={active}>
              {!lists[active].length && (
                <div className="log-state" role="status">
                  {!data
                    ? "Loading Spotify…"
                    : data.unavailable
                      ? "Spotify activity is unavailable right now."
                      : active === "recent"
                        ? "No recent plays yet."
                        : "No top tracks yet."}
                </div>
              )}
              {lists[active].map((row, i) => (
                <div key={row.spotify + i} className="playline">
                  <button
                    aria-pressed={song.spotify === row.spotify}
                    onClick={() => choose(row)}
                    title={row.track + " · " + row.artist}
                  >
                    {active === "top" && <span className="rank">{i + 1}</span>}
                    <span className="thumb">
                      <Cover song={row} />
                    </span>
                    <span className="row-title">
                      <b>{row.track}</b>
                      <small>{row.artist}</small>
                    </span>
                    {active === "recent" && demo && (
                      <time>{4 + i * 5}m ago</time>
                    )}
                    {active === "recent" && row.playedAt && (
                      <time dateTime={new Date(row.playedAt).toISOString()}>
                        {age(row.playedAt)}
                      </time>
                    )}
                  </button>
                  <a
                    href={link(row)}
                    aria-label={"Open " + row.track + " on Spotify"}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Arrow />
                  </a>
                </div>
              ))}
            </div>
            <div className="attribution">
              <a
                className="spotify-logo"
                href={spotifyProfile}
                aria-label="Daniel on Spotify"
                target="_blank"
                rel="noopener noreferrer"
              />
              <small>
                {active === "picks"
                  ? "Handpicked by Daniel"
                  : active === "top"
                    ? demo
                      ? "Last 4 weeks · Sample"
                      : "Last 4 weeks"
                    : demo
                      ? "Sample activity"
                      : "Listening history"}
              </small>
            </div>
          </section>
          <div id="player">
            {player && (
              <>
                <iframe
                  key={player.spotify}
                  title={"Spotify player for " + player.track}
                  src={"https://open.spotify.com/embed/track/" + player.spotify}
                  width="100%"
                  height="152"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                />
                <small>
                  Playback is provided by Spotify and may be limited to a
                  preview.
                </small>
              </>
            )}
          </div>
        </div>
      </Recommendations>
    </section>
  );
}

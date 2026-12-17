"use client";
import { useState, useEffect, useRef, type FormEvent } from "react";
import External from "./External";
export type Song = {
  id: string;
  track: string;
  artist: string;
  note: string;
  name: string;
};
export function SongFields({
  song,
  input,
}: {
  song?: Song;
  input?: React.Ref<HTMLInputElement>;
}) {
  return (
    <>
      <div className="pair">
        <label>
          Song
          <input
            name="track"
            placeholder="Track title"
            maxLength={100}
            required
            ref={input}
            autoFocus={!!song}
            defaultValue={song?.track}
          />
        </label>
        <label>
          Artist
          <input
            name="artist"
            placeholder="Artist or band"
            required
            maxLength={100}
            defaultValue={song?.artist}
          />
        </label>
      </div>
      <label>
        Listening note <span>Optional</span>
        <textarea
          name="note"
          placeholder="What should I listen for?"
          rows={2}
          maxLength={280}
          defaultValue={song?.note}
        />
      </label>
      <label>
        Name <span>Optional</span>
        <input
          name="name"
          placeholder="Anonymous"
          maxLength={40}
          defaultValue={song?.name}
        />
      </label>
    </>
  );
}
export default function Recommendations({
  profile,
  children,
}: {
  profile: string;
  children: React.ReactNode;
}) {
  const [songs, update] = useState<Song[]>([]);
  const [open, toggle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDetailsElement>(null);
  const loading = useRef<AbortController | null>(null);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("recommend") === "1")
      toggle(true);
    const controller = new AbortController();
    loading.current = controller;
    fetch("/api/songs", { signal: controller.signal })
      .then(async (res) => {
        if (res.ok) {
          const items = await res.json();
          if (!controller.signal.aborted) update(items);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    if (!String(fields.track).trim() || !String(fields.artist).trim()) {
      setStatus("Enter a song and an artist.");
      return;
    }
    setBusy(true);
    setStatus("");
    loading.current?.abort();
    try {
      const res = await fetch("/api/songs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (!res.ok) {
        setStatus(
          res.status === 429
            ? "Please wait a minute before trying again."
            : res.status === 503
              ? "Song suggestions are temporarily unavailable. Please try again in a moment."
              : "Could not post this recommendation. Please try again later.",
        );
        return;
      }
      update(await res.json());
      form.reset();
      toggle(false);
      requestAnimationFrame(() => {
        if (list.current) {
          list.current.open = true;
          list.current.querySelector("summary")?.focus({ preventScroll: true });
          list.current.scrollIntoView({ block: "nearest" });
        }
      });
    } catch {
      setStatus("Connection interrupted. Check the list before trying again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="heading">
        <div className="music-title">
          <h1>Music</h1>
          <External url={profile} label="My Spotify" />
        </div>
        <button
          ref={trigger}
          id="suggest"
          aria-expanded={open}
          aria-controls="recommendation"
          onClick={() => toggle(!open)}
        >
          <span aria-hidden="true">+</span> Suggest a song
        </button>
      </div>
      <div
        id="recommendation"
        hidden={!open}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            toggle(false);
            trigger.current?.focus();
          }
        }}
      >
        <form id="send-song" onSubmit={submit}>
          <SongFields input={input} />
          <div className="submitline">
            <small>
              Your song, note and name will appear publicly right away.
            </small>
            <button disabled={busy}>{busy ? "Posting…" : "Post song"}</button>
          </div>
        </form>
        {status && (
          <p className="status" role="status">
            {status}
          </p>
        )}
      </div>
      {children}
      {!!songs.length && (
        <details ref={list} className="guestbook">
          <summary>Recommendations ({songs.length})</summary>
          {songs.map((s) => {
            const q = encodeURIComponent(s.track + " " + s.artist);
            return (
              <article key={s.id} className="rec">
                <div>
                  <h3>{s.track}</h3>
                  <small>{s.artist}</small>
                </div>
                <div className="recnote">
                  {s.note && <p>{s.note}</p>}
                  <small>From {s.name || "Anonymous"}</small>
                </div>
                <div className="services">
                  <External
                    url={"https://open.spotify.com/search/" + q}
                    label="Find on Spotify"
                  />
                  <External
                    url={"https://music.apple.com/us/search?term=" + q}
                    label="Apple Music"
                  />
                </div>
              </article>
            );
          })}
        </details>
      )}
    </>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import { SongFields, type Song } from "./Recommendations";
import "./admin.css";

const endpoint = "/api/songs/admin";
const headers = { "x-song-admin": "1", "Content-Type": "application/json" };
type Selection = { song: Song; mode: "edit" | "delete" };

export default function SongAdmin() {
  const [unlocked, unlock] = useState(false);
  const [busy, setBusy] = useState(true);
  const [songs, setSongs] = useState<Song[]>([]);
  const [query, setQuery] = useState("");
  const [selection, select] = useState<Selection | null>(null);
  const [message, notify] = useState("");

  async function request(
    method: "GET" | "POST" | "DELETE" | "PATCH",
    body?: object,
    signal?: AbortSignal,
  ) {
    const moderating = method === "PATCH" || (method === "DELETE" && !!body);
    setBusy(true);
    notify("");
    try {
      const res = await fetch(moderating ? "/api/songs" : endpoint, {
        method,
        headers,
        signal,
        cache: "no-store",
        body: JSON.stringify(body),
      });
      if (signal?.aborted) return;
      if (res.status === 401) {
        unlock(false);
        notify(
          method === "GET"
            ? ""
            : method === "POST"
              ? "Check your admin token."
              : "Session expired. Unlock to continue.",
        );
        return;
      }
      if (res.status === 429)
        return notify("Please wait a minute before trying again.");
      if (res.status === 400) return notify("Check the song title and artist.");
      const stale = moderating && (res.status === 409 || res.status === 404);
      if (!res.ok && !stale) throw Error();
      if (!moderating && method === "DELETE") {
        unlock(false);
        select(null);
        setSongs([]);
        setQuery("");
        notify("Signed out.");
        return;
      }
      const feed =
        moderating && res.ok
          ? res
          : await fetch("/api/songs", { cache: "no-store", signal });
      if (!feed.ok) throw Error();
      const rows = await feed.json();
      if (signal?.aborted) return;
      setSongs(rows);
      unlock(true);
      select(null);
      if (stale)
        notify("This song changed or was removed. Review the refreshed list.");
      else if (moderating)
        notify(
          method === "PATCH" ? "Changes saved." : "Recommendation deleted.",
        );
    } catch {
      if (!signal?.aborted)
        notify("Couldn’t confirm the request. Refresh and try again.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    request("GET", undefined, controller.signal);
    return () => controller.abort();
  }, []);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (!unlocked) {
      e.currentTarget.reset();
      request("POST", { token: fields.token });
    } else if (selection) {
      const original = selection.song;
      if (selection.mode === "delete") request("DELETE", { original });
      else request("PATCH", { original, replacement: fields });
    }
  }
  const filtered = songs.filter((s) =>
    [s.track, s.artist, s.note, s.name || "Anonymous"].some((text) =>
      text.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  const status = message && (
    <p className="status" role="status">
      {message}
    </p>
  );

  return (
    <section className="music song-admin" aria-busy={busy}>
      <div className="heading">
        <div className="music-title">
          <h1>Suggestions</h1>
          <a href="/music">Back to Music</a>
        </div>
        {unlocked && (
          <button disabled={busy} onClick={() => request("DELETE")}>
            Sign out
          </button>
        )}
      </div>
      {!unlocked ? (
        <form key="unlock" className="unlock" method="post" onSubmit={submit}>
          <label>
            Admin token
            <input
              name="token"
              type="password"
              autoComplete="current-password"
              required
              disabled={busy}
            />
          </label>
          <div>
            <small>Private access for 30 minutes</small>
            <button type="submit" disabled={busy}>
              {busy ? "Checking…" : "Unlock"}
            </button>
          </div>
          {status}
        </form>
      ) : (
        <>
          <div className="song-filter">
            <input
              type="search"
              value={query}
              placeholder="Search suggestions"
              aria-label="Search suggestions"
              disabled={busy || !!selection}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              disabled={busy || !!selection}
              onClick={() => request("GET")}
            >
              Refresh
            </button>
          </div>
          {!selection && status}
          {!filtered.length && (
            <p className="status">
              {songs.length ? "No matches." : "No suggestions yet."}
            </p>
          )}
          {filtered.map((song) => {
            const active = selection?.song.id === song.id;
            const editing = active && selection.mode === "edit";
            return (
              <article className="song-row" key={song.id}>
                {!editing && (
                  <div className="song-copy">
                    <h3>
                      {song.track} <span>by {song.artist}</span>
                    </h3>
                    {song.note && <p>{song.note}</p>}
                    <small>From {song.name || "Anonymous"}</small>
                  </div>
                )}
                {!active ? (
                  <div className="row-actions">
                    <button
                      disabled={busy || !!selection}
                      onClick={() => {
                        notify("");
                        select({ song, mode: "edit" });
                      }}
                    >
                      Edit
                    </button>
                    <button
                      disabled={busy || !!selection}
                      className="remove"
                      onClick={() => {
                        notify("");
                        select({ song, mode: "delete" });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ) : (
                  <form
                    key={selection.mode}
                    id="send-song"
                    onSubmit={submit}
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && !busy) {
                        select(null);
                        notify("");
                      }
                    }}
                  >
                    {editing ? (
                      <SongFields song={song} />
                    ) : (
                      <p>Delete this recommendation permanently?</p>
                    )}
                    {status}
                    <div className="row-actions">
                      <button
                        type="button"
                        autoFocus={!editing}
                        className="cancel"
                        disabled={busy}
                        onClick={() => {
                          select(null);
                          notify("");
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className={editing ? "" : "confirm-delete"}
                      >
                        {busy
                          ? "Saving…"
                          : editing
                            ? "Save changes"
                            : "Delete permanently"}
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </>
      )}
    </section>
  );
}

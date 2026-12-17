"use client";
import { useState } from "react";
import { spotifyProfile, picks } from "../data/portfolio";
import Recommendations from "./Recommendations";
import External from "./External";
export default function Music() {
  const [enabled, toggle] = useState(false);
  const [index, setIndex] = useState(0);
  const r = picks[index];
  return (
    <section className="music">
      <Recommendations profile={spotifyProfile}>
        <div className="pickhead">
          <h2>On rotation</h2>
          <button
            className="listenhere"
            aria-expanded={enabled}
            aria-controls="player"
            onClick={() => toggle(!enabled)}
          >
            {enabled ? "Close player" : "Listen here"}
          </button>
        </div>
        <div className={enabled ? "albums enabled" : "albums"}>
          {picks.map((p, i) => {
            const url = "https://open.spotify.com/track/" + p.spotify;
            const cover = (
              <>
                <span aria-hidden>{p.track}</span>
                <img
                  alt=""
                  src={p.cover}
                  referrerPolicy="no-referrer"
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              </>
            );
            return (
              <div className="album" key={p.spotify}>
                {enabled ? (
                  <>
                    <button
                      className="jacket"
                      aria-label={"Select " + p.track}
                      aria-pressed={index === i}
                      onClick={() => setIndex(i)}
                    >
                      {cover}
                    </button>
                    <button
                      className="previewTrack"
                      aria-pressed={index === i}
                      onClick={() => setIndex(i)}
                    >
                      {p.track}
                    </button>
                  </>
                ) : (
                  <>
                    <a
                      className="jacket"
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={"Open " + p.track + " on Spotify"}
                    >
                      {cover}
                    </a>
                    <h3>{p.track}</h3>
                  </>
                )}
                <small>{p.artist}</small>
                <div className="services">
                  <External url={url} label="Spotify" />
                  <External
                    url={"https://music.apple.com/us/song/" + p.apple}
                    label="Apple Music"
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div id="player">
          {enabled && (
            <>
              <iframe
                key={r.spotify}
                title={"Spotify player for " + r.track}
                src={"https://open.spotify.com/embed/track/" + r.spotify}
                width="100%"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              />
              <small>
                Playback is provided by Spotify and may be limited to a preview.
              </small>
            </>
          )}
        </div>
      </Recommendations>
    </section>
  );
}

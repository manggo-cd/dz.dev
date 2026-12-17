"use client";
import Arrow from "../components/Arrow";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { projects } from "../data/portfolio";
import { Frame } from "../components/Artwork";
const count = projects.length;
export default function Projects() {
  const [position, setPosition] = useState(0);
  const drag = useRef<number | null>(null),
    skip = useRef(false);
  const selected = projects[position];
  const step = (n: number) => setPosition((p) => (p + n + count) % count);
  useEffect(() => {
    try {
      const i = Number(sessionStorage.getItem("project-index"));
      if (projects[i]) setPosition(i);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem("project-index", String(position));
    } catch {}
  }, [position]);
  return (
    <section id="projects">
      <div className="heading">
        <h2>Projects</h2>
      </div>
      <div
        className="showcase"
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects"
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const root = e.currentTarget;
          const focus = !!(e.target as Element).closest(".deck");
          step(e.key === "ArrowLeft" ? -1 : 1);
          if (focus)
            requestAnimationFrame(() =>
              root
                .querySelector<HTMLElement>("[data-pos=front]")
                ?.focus({ preventScroll: true }),
            );
        }}
      >
        <div
          className="deck"
          onPointerDown={(e) => {
            if (e.button === 0 && e.isPrimary) {
              drag.current = e.clientX;
              skip.current = false;
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => {
            if (drag.current === null) return;
            const dx = e.clientX - drag.current;
            if (Math.abs(dx) > 6) skip.current = true;
            if (
              skip.current &&
              !matchMedia("(prefers-reduced-motion: reduce)").matches
            ) {
              e.currentTarget.classList.add("dragging");
              e.currentTarget.style.setProperty(
                "--offset",
                Math.max(-52, Math.min(52, dx * 0.38)) + "px",
              );
            }
          }}
          onPointerUp={(e) => {
            if (
              drag.current !== null &&
              Math.abs(e.clientX - drag.current) > 32
            )
              step(e.clientX < drag.current ? 1 : -1);
          }}
          onLostPointerCapture={(e) => {
            drag.current = null;
            e.currentTarget.classList.remove("dragging");
            e.currentTarget.style.removeProperty("--offset");
          }}
        >
          {projects.map((p, i) => {
            const offset = (i - position + count) % count;
            const pos =
              offset === 0
                ? "front"
                : offset === 1
                  ? "next"
                  : offset === count - 1
                    ? "prev"
                    : "back";
            return (
              <Link
                className="slide"
                key={p.id}
                draggable={false}
                data-pos={pos}
                tabIndex={offset ? -1 : 0}
                aria-hidden={!!offset}
                aria-label={p.name}
                href={"/work/" + p.id}
                onClick={(e) => {
                  if (skip.current && e.detail) {
                    e.preventDefault();
                    return;
                  }
                  if (offset) {
                    e.preventDefault();
                    setPosition(i);
                  }
                }}
              >
                <Frame project={p} />
              </Link>
            );
          })}
        </div>
        <Link
          className="description"
          href={"/work/" + selected.id}
          aria-live="polite"
        >
          <span key={selected.id}>
            <b>
              {selected.name} <Arrow />
            </b>
            <small>{selected.topic}</small>
          </span>
        </Link>
        <div className="slidecontrols">
          <button aria-label="Previous project" onClick={() => step(-1)}>
            <Arrow direction="left" />
          </button>
          <div className="dots">
            {projects.map((p, i) => (
              <button
                key={p.id}
                aria-label={"Show " + p.name}
                aria-pressed={position === i}
                onClick={() => setPosition(i)}
              />
            ))}
          </div>
          <button aria-label="Next project" onClick={() => step(1)}>
            <Arrow direction="right" />
          </button>
        </div>
      </div>
    </section>
  );
}

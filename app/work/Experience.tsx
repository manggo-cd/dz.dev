"use client";
import Arrow from "../components/Arrow";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { jobs } from "../data/portfolio";
import { Art, Logo } from "../components/Artwork";
const sections = [
  ["experience", "Experience"],
  ["community", "Community"],
  ["projects", "Projects"],
  ["education", "Education"],
];
export function Contents() {
  const [active, setActive] = useState("experience");
  const target = useRef("");
  useEffect(() => {
    target.current = location.hash.slice(1);
    function update() {
      let id = sections[0][0];
      for (const [name] of sections)
        if (
          (document.getElementById(name)?.getBoundingClientRect().top ??
            Infinity) <
          innerHeight * 0.36
        )
          id = name;
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4)
        id = target.current === "projects" ? "projects" : "education";
      setActive(id);
    }
    function reset() {
      target.current = "";
      update();
    }
    function hash() {
      target.current = location.hash.slice(1);
      update();
    }
    const events = {
      scroll: update,
      resize: update,
      wheel: reset,
      touchmove: reset,
      hashchange: hash,
    };
    Object.entries(events).forEach(([k, f]) =>
      window.addEventListener(k, f, { passive: true }),
    );
    update();
    return () =>
      Object.entries(events).forEach(([k, f]) =>
        window.removeEventListener(k, f),
      );
  }, []);
  return (
    <aside>
      <h1>Work</h1>
      <div className="contents">
        {sections.map(([id, label]) => (
          <a
            href={"#" + id}
            key={id}
            onClick={() => {
              target.current = id;
              setActive(id);
            }}
            className={active === id ? "active" : ""}
            aria-current={active === id ? "location" : undefined}
          >
            {label}
          </a>
        ))}
      </div>
    </aside>
  );
}
export function Experience() {
  const [index, set] = useState(0);
  const start = useRef(0);
  const current = jobs[index];
  const href = "/work/" + current.id;
  const step = (n: number) => set((i) => (i + n + jobs.length) % jobs.length);
  return (
    <div className="spread">
      <div className="display">
        <Link
          href={href}
          className="featured"
          aria-label={"Read about " + current.name}
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - start.current;
            if (Math.abs(d) > 42) step(d < 0 ? 1 : -1);
          }}
        >
          {jobs.map((j, i) => (
            <span key={j.id} className={i === index ? "layer shown" : "layer"}>
              <Art id={j.photo} />
            </span>
          ))}
        </Link>
        <div className="under">
          <Link className="legend" href={href} aria-live="polite">
            <span key={current.id}>
              <b>
                {current.topic} <Arrow />
              </b>
              <small>
                {[current.place, current.period].filter(Boolean).join(" · ")}
              </small>
            </span>
          </Link>
          <div className="arrows">
            <button aria-label="Previous experience" onClick={() => step(-1)}>
              <Arrow direction="left" />
            </button>
            <button aria-label="Next experience" onClick={() => step(1)}>
              <Arrow direction="right" />
            </button>
          </div>
        </div>
      </div>
      <div className="employers">
        {jobs.map((j, i) => (
          <Link
            key={j.id}
            href={"/work/" + j.id}
            onMouseEnter={() => set(i)}
            onFocus={() => set(i)}
            className={index === i ? "employer active" : "employer"}
          >
            <Logo id={j.id} />
            <span className="job">
              <b>
                {j.name} <Arrow />
              </b>
              <small>{j.role}</small>
            </span>
            <time>
              {j.period.includes("Present") ? "Now" : j.period.slice(-4)}
            </time>
          </Link>
        ))}
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import { Art } from "./components/Artwork";
import Shoreline from "./components/Shoreline";
export default function Home() {
  const [shown, setShown] = useState(-1);
  const mention = (name: string, href: string, id: number) => (
    <Link
      href={href}
      onMouseEnter={() => setShown(id)}
      onMouseLeave={() => setShown(-1)}
      onFocus={() => setShown(id)}
      onBlur={() => setShown(-1)}
    >
      {name}
    </Link>
  );
  return (
    <section className="home">
      <div className="hello">
        <h1>
          Hi, I’m <span>Daniel Zhou.</span>
        </h1>
        <p>
          I study computer science at {mention("UBC", "/work#education", 3)}.
          <br />
          I’ve interned at {mention("Tesla", "/work/tesla", 0)},{" "}
          {mention("Snowflake", "/work/snowflake", 1)}, and{" "}
          {mention("Global Relay", "/work/global-relay", 2)}.
        </p>
        <p>I love hiking, cooking, and spontaneous adventures.</p>
      </div>
      <div className="folio" aria-hidden="true">
        <Shoreline active={shown === -1} />
        {[0, 3, 1, 2].map((id) => (
          <div key={id} className={shown === id ? "leaf shown" : "leaf"}>
            <Art id={id} />
          </div>
        ))}
      </div>
    </section>
  );
}

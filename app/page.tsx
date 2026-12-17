"use client";
import { useState } from "react";
import Link from "next/link";
import { Art } from "./components/Artwork";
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
        <h1>Hi, I’m Daniel.</h1>
        <p>
          I study computer science at {mention("UBC", "/work#education", 3)}.
          My most recent internship was at {mention("Tesla", "/work/tesla", 0)},
          where I worked on data platforms for Autopilot, Cybercab and Robotaxi.
        </p>
        <p>
          Before that, I worked on Native Apps at{" "}
          {mention("Snowflake", "/work/snowflake", 1)} and data migration at{" "}
          {mention("Global Relay", "/work/global-relay", 2)}.
        </p>
        <p>
          Outside of software, I love hiking, cooking, and the occasional
          spontaneous adventure.
        </p>
      </div>
      <div className="folio">
        {[-1, 0, 3, 1, 2].map((id) => (
          <div key={id} className={shown === id ? "leaf shown" : "leaf"}>
            <Art id={id} />
          </div>
        ))}
      </div>
    </section>
  );
}

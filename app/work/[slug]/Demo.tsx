"use client";
import { useState, type CSSProperties } from "react";
import { projects } from "../../data/portfolio";
import { Frame } from "../../components/Artwork";
function download() {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Daniel Zhou//Portfolio demo//EN",
    ...["20260414", "20260417"].flatMap((date, i) => [
      "BEGIN:VEVENT",
      "UID:sample" + date + "@dz.dev",
      "DTSTAMP:20260301T000000Z",
      "SUMMARY:Example exam " + (i + 1),
      "DTSTART:" + date + "T090000",
      "DTEND:" + date + "T113000",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" }),
  );
  a.download = "sample-exams.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
export default function Demo({ item }: { item: (typeof projects)[number] }) {
  const [active, setActive] = useState(false);
  const note =
    item.id === "engine"
      ? "50 units filled at $100. The bid has 50 units left."
      : item.id === "vision"
        ? "Ace of spades and king of hearts, with their positions marked."
        : "Magnified detail of the pixel grid.";
  return (
    <>
      <div className="lead">
        {!active ? (
          <Frame project={item} />
        ) : (
          <div className={"demo on " + item.id} aria-hidden>
            {item.id === "engine" ? (
              <div className="book">
                <header>
                  Order book<span>Qty</span>
                </header>
                {[75, 42, 60, 50, 48, 82].map((v, i) => (
                  <div
                    key={i}
                    style={
                      {
                        "--v": v + "%",
                        "--c": i < 3 ? "#ff877d" : "#72dac2",
                      } as CSSProperties
                    }
                  >
                    <span>{103 - i}.00</span>
                    <b>{v}</b>
                  </div>
                ))}
              </div>
            ) : item.id === "vision" ? (
              <>
                <div className="card ace">
                  <b>
                    A<br />♠
                  </b>
                  ♠
                </div>
                <div className="card king">
                  <b>
                    K<br />♥
                  </b>
                  ♥
                </div>
              </>
            ) : (
              <div className="pixel">
                <svg viewBox="0 0 100 64" shapeRendering="crispEdges">
                  <path
                    fill="#ffde93"
                    d="M61 8h10v2h3v3h2v10h-2v3h-3v2H61v-2h-3v-3h-2V13h2v-3h3z"
                  />
                  <path
                    fill="#8674a0"
                    d="M0 39h9v-3h6v-4h4v-4h7v-4h5v3h6v4h8v5h6v3h5v-3h5v-4h7v-3h5v-4h6v-3h4v-3h3v-3h5v5h4v4h6v42H0z"
                  />
                  <path
                    fill="#404272"
                    d="M0 28h7v4h5v3h5v3h8v4h14v3h11v4h12v-4h6v-4h9v-5h11v-4h8v-3h5v38H0z"
                  />
                </svg>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="action">
        <p aria-live="polite">{active ? note : item.note}</p>
        <button
          onClick={() =>
            item.id === "scheduler" ? download() : setActive(!active)
          }
        >
          {active ? "Reset" : item.action}
        </button>
      </div>
    </>
  );
}

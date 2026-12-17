import Arrow from "../components/Arrow";
import { groups } from "../data/portfolio";
import { Logo, Picture } from "../components/Artwork";
import { Experience, Contents } from "./Experience";
import Projects from "./Projects";
export const metadata = { title: "Work · Daniel Zhou" };
export default function Work() {
  return (
    <div className="layout">
      <Contents />
      <div className="body">
        <section id="experience">
          <h2>Experience</h2>
          <Experience />
        </section>
        <section id="community">
          <h2>Campus &amp; community</h2>
          <div className="groups">
            {groups.map((g) => (
              <a
                className="group"
                key={g.id}
                href={g.url}
                target="_blank"
                rel="noopener"
              >
                <Logo id={g.id} />
                <span>
                  <b>{g.name}</b>
                  <small>{g.role}</small>
                </span>
                <time title={g.period}>
                  {g.period.match(/\d{4}|Present/g)?.join(" – ")}
                </time>
                <Arrow />
              </a>
            ))}
          </div>
        </section>
        <Projects />
        <section id="education">
          <h2>Education</h2>
          <div className="school">
            <Picture id={3} />
            <div>
              <h3>University of British Columbia</h3>
              <p>Computer Science · Vancouver, BC</p>
              <a href="#community">
                Campus &amp; community <Arrow direction="up" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

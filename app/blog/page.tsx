import Arrow from "../components/Arrow";
import Link from "next/link";
import { essays } from "../data/portfolio";
import { Picture } from "../components/Artwork";
export const metadata = { title: "Writing · Daniel Zhou" };
export default function Writing() {
  return (
    <section className="writing">
      <h1>Writing</h1>
      {essays.map((e) => (
        <Link className="post" href={"/blog/" + e.id} key={e.id}>
          <div>
            <small>{e.date}</small>
            <h2>
              {e.name} <Arrow />
            </h2>
            <p>{e.summary}</p>
          </div>
          <Picture id={e.art} />
        </Link>
      ))}
    </section>
  );
}

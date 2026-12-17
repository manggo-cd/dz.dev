import Arrow from "./Arrow";
import Link from "next/link";
import { essays } from "../data/portfolio";
import { Picture } from "./Artwork";
import Comments from "./Comments";
export function BlogShell({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  const i = essays.findIndex((e) => e.id === slug);
  const essay = essays[i],
    next = essays[(i + 1) % essays.length];
  return (
    <article>
      <Link className="back" href="/blog">
        <Arrow direction="left" /> &nbsp; All writing
      </Link>
      <h1>{essay.name}</h1>
      <small>{essay.date}</small>
      <div className="lead">
        <Picture id={essay.art} />
      </div>
      <div className="prose">{children}</div>
      <Comments key={slug} slug={slug} />
      <Link className="next" href={"/blog/" + next.id}>
        <Picture id={next.art} />
        <div>
          <small>Read next</small>
          {next.name} <Arrow direction="right" />
        </div>
      </Link>
    </article>
  );
}

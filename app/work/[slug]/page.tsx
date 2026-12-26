import Arrow from "../../components/Arrow";
import Link from "next/link";
import { notFound } from "next/navigation";
import { jobs, projects } from "../../data/portfolio";
import { Picture } from "../../components/Artwork";
import Demo from "./Demo";
type Props = { params: Promise<{ slug: string }> };
const items = [...jobs, ...projects];
export function generateStaticParams() {
  return items.map((i) => ({ slug: i.id }));
}
async function lookup({ params }: Props) {
  const { slug } = await params;
  return items.find((i) => i.id === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  return { title: (await lookup(props)).name + " · Daniel Zhou" };
}
export default async function Detail(props: Props) {
  const item = await lookup(props);
  const job = "role" in item;
  const next = job
    ? jobs[(jobs.indexOf(item) + 1) % jobs.length]
    : projects[(projects.indexOf(item) + 1) % projects.length];
  return (
    <article className="detail">
      <Link className="back" href={job ? "/work" : "/work#projects"}>
        <Arrow direction="left" /> &nbsp; {job ? "Experience" : "Projects"}
      </Link>
      <h1>{item.name}</h1>
      <small>
        {job
          ? [item.role, item.place, item.period].filter(Boolean).join(" · ")
          : item.year + " · Project"}
      </small>
      {job ? (
        <div className="lead">
          <Picture id={item.photo} />
        </div>
      ) : (
        <Demo item={item} />
      )}
      <h2>{item.topic}</h2>
      <p>{item.desc}</p>
      {item.stack && (
        <div className="fact">
          <span>Tools</span>
          {item.stack}
        </div>
      )}
      {(!job || item.site) && (
        <div className="fact">
          <span>{job ? "Website" : "Source"}</span>
          <a
            href={
              job
                ? "https://www." + item.site
                : "https://github.com/manggo-cd/" + item.repo
            }
            target="_blank"
            rel="noopener"
          >
            {job ? item.name : "View on GitHub"} <Arrow />
          </a>
        </div>
      )}
      <Link className="next" href={"/work/" + next.id}>
        {"photo" in next && <Picture id={next.photo} />}
        <div>
          <small>{job ? "Next role" : "Next project"}</small>
          {next.name} <Arrow direction="right" />
        </div>
      </Link>
    </article>
  );
}

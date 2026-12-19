export function Art({ id }: { id: number }) {
  const atlas = id < 0 ? "art0" : `art${1 + Math.floor(id / 4)} part${id % 4}`;
  return <span aria-hidden className={"art " + atlas} />;
}
export function Picture({ id }: { id: number | string }) {
  return (
    <div className="image">
      {typeof id === "string" ? (
        <span
          aria-hidden
          className="art"
          style={{ backgroundImage: `url(${id})` }}
        />
      ) : (
        <Art id={id} />
      )}
    </div>
  );
}
export function Logo({ id }: { id: string }) {
  const ext = ["tesla", "snowflake"].includes(id) ? "svg" : "png";
  return (
    <span className={"swatch " + id}>
      <img src={`/portfolio/${id}.${ext}`} alt="" />
    </span>
  );
}
export function Frame({ project }: { project: { id: string; art: number } }) {
  return (
    <span className="mat">
      <span className="still" data-picture={project.id}>
        <Art id={project.art} />
      </span>
    </span>
  );
}

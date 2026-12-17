export default function External({
  url,
  label,
}: {
  url: string;
  label: string;
}) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {label} <i>↗</i>
    </a>
  );
}

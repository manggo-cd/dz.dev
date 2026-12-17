const paths = {
  "up-right": "M3.5 12.5 12.5 3.5M4 3.5h8.5V12",
  right: "M2 8h12M9 3l5 5-5 5",
  left: "M14 8H2m5-5L2 8l5 5",
  up: "M8 14V2M3 7l5-5 5 5",
};

export default function Arrow({
  direction = "up-right",
}: {
  direction?: keyof typeof paths;
}) {
  return (
    <svg
      className="arrow"
      aria-hidden="true"
      focusable="false"
      width="1em"
      height="1em"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[direction]} />
    </svg>
  );
}

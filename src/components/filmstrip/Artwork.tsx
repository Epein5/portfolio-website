import Valley from "./Valley";
import signature from "@/data/signature.json";

export default function Artwork() {
  const { viewBox, transform, strokes } = signature.artwork;
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <Valley />
        <symbol id="ag-burst" viewBox="0 0 42 44">
          <path
            d="M5 19Q6 15 7 3M16 28Q23 17 33 12M22 39L39 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </symbol>
        <symbol id="ag-once" viewBox="0 0 96 96">
          <rect width="96" height="96" rx="12" fill="#fd411f" />
          <path
            fill="white"
            d="M33 21h11v11H33zM52 21h11v11H52zM22 32h11v11H22zM63 32h11v11H63zM22 52h11v11H22zM63 52h11v11H63zM33 63h11v11H33zM52 63h11v11H52z"
          />
        </symbol>
        <symbol id="tj-sig" viewBox={viewBox}>
          <g transform={transform}>
            {strokes.map(({ outline, path }) => (
              <path key={path} d={outline ?? path} fill="currentColor" />
            ))}
          </g>
        </symbol>
      </defs>
    </svg>
  );
}

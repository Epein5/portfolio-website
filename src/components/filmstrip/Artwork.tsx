import signature from "@/data/signature.json";

export default function Artwork() {
  const { viewBox, transform, strokes } = signature.artwork;
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <symbol id="tj-smile" viewBox="0 0 100 100">
          <path
            d="M52 3C82 4 98 27 97 52S77 97 48 97C21 97 2 76 3 48S27 1 52 3"
            fill="#f6c546"
            stroke="#fffdf4"
            strokeWidth="5"
          />
          <path
            d="M88 50C89 71 72 91 50 90S9 73 10 49S30 9 51 10S90 26 88 50Z"
            fill="none"
            stroke="#28291f"
            strokeWidth="2.7"
          />
          <g fill="#28291f">
            <ellipse cx="38" cy="40" rx="3.8" ry="10" />
            <ellipse cx="61" cy="39" rx="3.8" ry="10" />
          </g>
          <path
            d="M23 54Q48 96 76 54M20 57L27 51M72 51L79 56"
            fill="none"
            stroke="#28291f"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path d="M16 42Q21 14 52 12" stroke="#fffefa" fill="none" strokeWidth="3" opacity=".57" />
        </symbol>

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
        <symbol id="ag-sin" viewBox="0 0 240 196">
          <rect width="240" height="196" fill="#9ac6c5" />
          <circle cx="153" cy="72" r="50" fill="#ffda8c" />
          <path
            fill="#feecd0"
            d="M4 44h69q-4-7-17-5c-7-14-29-13-33 0q-16-1-19 5m145-9h73q-11-8-21-6c-5-12-27-10-29 0q-16-1-23 6"
          />
          <path
            d="M6 16q6-2 9 5 1-7 8-8m6 11q5-1 7 3 2-5 6-4m143 40q4-1 6 4 0-5 5-6"
            fill="none"
            stroke="#23475a"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            fill="#718f8b"
            d="M0 75h14v21h4V72h7v-8h4v8h8v39h8V86h10v11h8V77h5v-9h5v9h5v49h14V93h15v12h7V80h15v35h6V89h15v27h7V81h11v44h11V99h15v22h13V90h12v30h7v-19h13v52H0z"
          />
          <g stroke="#f8f0d8" fill="none">
            <circle cx="43" cy="92" r="32" strokeWidth="3" />
            <circle cx="43" cy="92" r="29" />
            <path
              d="M43 60v64M11 92h64M20 69l46 46M20 115l46-46M31 63l24 58M14 80l58 24M14 104l58-24M31 121l24-58"
              strokeWidth=".65"
            />
            <path d="M27 145l16-53 17 53" strokeWidth="3" />
          </g>
          <g fill="#354e5c" stroke="#314c54" strokeLinejoin="round">
            <path d="M92 71l14-1 11 75H87zm36-2 14-1 12 77h-32zm36-4 16-2 10 81h-32z" />
            <path d="M78 63q78 2 120-10-6 16-22 17l-81 6Q81 73 78 63Z" fill="#34616d" />
          </g>
          <path
            fill="#f8d6b0"
            d="M93 76h4l-4 66h-7zm36-3h4l-3 69h-9zm36-2h4l-2 71h-10zM78 63q75 1 120-10l-3 5q-27 9-113 9z"
          />
          <path
            d="M0 139Q16 118 29 135Q61 117 79 136Q113 126 138 135Q173 114 200 136Q228 122 240 133V153H0Z"
            fill="#345950"
          />
          <path d="M178 137q-4-16-14-20l20 3q-1-9 6-17l8 13 16-7-5 15 16 4q-11 6-31 9z" fill="#fff0d2" />
          <path d="M0 146H240V196H0Z" fill="#458b97" />
          <path
            d="M0 146H240M85 151h77m-47 6h78m-89 5h44m-22 6h34m-53 6h51m-24 7h37m-50 7h26M9 157h47m-16 17h27m131-19h28m-25 26h28"
            stroke="#ffe0aa"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M26 165h45l-9 7H34Z" fill="#263c49" />
          <path d="M36 165l5-10h16l5 10Z" fill="#d95336" />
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

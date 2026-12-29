import { useState, useSyncExternalStore } from "react";
import { postcardTime } from "@/lib/entrance/cityTime";
import "./postcard.css";

const minute = () => Math.floor(Date.now() / 60000);

function onMinute(update: () => void) {
  let timer = 0;
  function schedule() {
    clearTimeout(timer);
    if (document.hidden) return;
    update();
    timer = window.setTimeout(schedule, 60020 - (Date.now() % 60000));
  }
  document.addEventListener("visibilitychange", schedule);
  schedule();
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
  };
}

const palettes = {
  day: { sky: "#9ac6c5", sun: "#ffda8c", cloud: "#feecd0", city: "#718f8b", bay: "#458b97" },
  morning: { sky: "#efb7a3", sun: "#fff5bd", cloud: "#fff0d2", city: "#887a8a", bay: "#5999a4" },
  evening: { sky: "#e88361", sun: "#ffdc72", cloud: "#ffbf88", city: "#936374", bay: "#48617c" },
  night: { sky: "#35436b", sun: "#ffedb6", cloud: "#595780", city: "#262d50", bay: "#245073" },
};

// The small film frame references this same drawing.
function Waterfront({ light }: { light: keyof typeof palettes }) {
  const colors = palettes[light];
  const night = light === "night";
  return (
    <g id="ag-sin">
      <rect width="240" height="196" fill={colors.sky} />
      {night ? (
        <>
          <path fill={colors.sun} d="M157 12a22 22 0 1 0 26 28 23 23 0 0 1-26-28Z" />
          <path stroke="#fff7d0" strokeLinecap="round" strokeWidth="1.6"
            d="M16 16h.2M35 57h.2M90 10h.2M215 18h.2M227 73h.2M113 47h.2M85 29v8m-4-4h8m109 7v9m-4.5-4h9M28 9v6m-3-3h6" />
        </>
      ) : (
        <circle cx={light === "morning" ? 88 : 153} cy={light === "day" ? 72 : 98} r="50" fill={colors.sun} />
      )}
      <path fill={colors.cloud}
        d="M4 44h69q-4-7-17-5c-7-14-29-13-33 0q-16-1-19 5m145-9h73q-11-8-21-6c-5-12-27-10-29 0q-16-1-23 6" />
      {!night && (
        <path d="M6 16q6-2 9 5 1-7 8-8m6 11q5-1 7 3 2-5 6-4m143 40q4-1 6 4 0-5 5-6"
          fill="none" stroke="#23475a" strokeWidth="1.7" strokeLinecap="round" />
      )}
      <path
        fill={colors.city}
        d="M0 75h14v21h4V72h7v-8h4v8h8v39h8V86h10v11h8V77h5v-9h5v9h5v49h14V93h15v12h7V80h15v35h6V89h15v27h7V81h11v44h11V99h15v22h13V90h12v30h7v-19h13v52H0z"
      />
      <g stroke={night ? "#ffb184" : "#f8f0d8"} fill="none">
        <circle cx="43" cy="92" r="32" strokeWidth="3" />
        <circle cx="43" cy="92" r="29" />
        <path
          d="M43 60v64M11 92h64M20 69l46 46M20 115l46-46M31 63l24 58M14 80l58 24M14 104l58-24M31 121l24-58"
          strokeWidth=".65"
        />
        <path d="M27 145l16-53 17 53" strokeWidth="3" />
      </g>
      <g fill={night ? "#121f3a" : "#354e5c"} stroke={night ? "#18243d" : "#314c54"} strokeLinejoin="round">
        <path d="M92 71l14-1 11 75H87zm36-2 14-1 12 77h-32zm36-4 16-2 10 81h-32z" />
        <path d="M78 63q78 2 120-10-6 16-22 17l-81 6Q81 73 78 63Z" fill={night ? "#222749" : "#34616d"} />
      </g>
      <path
        fill={night ? "#ffc784" : "#f8d6b0"}
        d="M93 76h4l-4 66h-7zm36-3h4l-3 69h-9zm36-2h4l-2 71h-10zM78 63q75 1 120-10l-3 5q-27 9-113 9z"
      />
      {night && (
        <path fill="none" stroke="#ffdca7" strokeWidth="2.8" strokeDasharray="3 3 1 3 4 2"
          d="M102 78l4 48m-8-24-1 23m41-47 4 50m-6-26v24m38-52 3 40m-6-32 1 30m45-15v23M8 89v32" />
      )}
      <path
        d="M0 139Q16 118 29 135Q61 117 79 136Q113 126 138 135Q173 114 200 136Q228 122 240 133V153H0Z"
        fill={night ? "#192d3c" : "#345950"}
      />
      <path d="M178 137q-4-16-14-20l20 3q-1-9 6-17l8 13 16-7-5 15 16 4q-11 6-31 9z" fill="#fff0d2" />
      <path d="M0 146H240V196H0Z" fill={colors.bay} />
      <path
        d="M0 146H240M85 151h77m-47 6h78m-89 5h44m-22 6h34m-53 6h51m-24 7h37m-50 7h26M9 157h47m-16 17h27m131-19h28m-25 26h28"
        stroke={night ? "#ffbb7d" : "#ffe0aa"}
        strokeWidth="2.3"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M26 165h45l-9 7H34Z" fill="#263c49" />
      <path d="M36 165l5-10h16l5 10Z" fill="#d95336" />
    </g>
  );
}

type Times = ReturnType<typeof postcardTime>;

function Postmark({ times }: { times: Times }) {
  return (
    <svg fill="none" className="ag-postmark" viewBox="0 0 250 250">
      <g transform="translate(167 10) rotate(6 35 39)">
        <rect width="72" height="80" fill="#fff9e9" stroke="#ae947e" strokeDasharray="3 4" strokeWidth="1.5" />
        <svg x="6" y="6" width="60" height="68" viewBox="63 0 173 196">
          <use href="#ag-sin" />
        </svg>
      </g>
      <g className="ag-frank" transform="translate(107 63) rotate(-8)" fill="none" color="#a32c1c" stroke="currentColor">
        <path strokeWidth="2" d="M54-16q15-7 36 1t36 1M54-4q15-7 36 1t36 1M54 9q15-7 36 1t36 1" />
        <circle r="52" strokeWidth="2.9" />
        <circle r="47.4" strokeWidth="1.3" />
        <path d="M-44-16h88M-44 16h88" strokeWidth="1.5" />
        <path id="ag-post-curve" d="M-39 0a39 39 0 0 1 78 0" stroke="none" />
        <g stroke="none" textAnchor="middle" fill="currentColor">
          <text className="ag-post-town" dy="11">
            <textPath href="#ag-post-curve" startOffset="50%">SINGAPORE</textPath>
          </text>
          <text className="ag-hours" y="9">{times.away.text}</text>
          <path d="m0 20 3 7 8 1-6 5 2 7-7-4-7 4 2-7-6-5 8-1Z" />
        </g>
      </g>
      <g transform="rotate(-3 123 184)" fill="#26465c">
        <path d="M18 166h209M18 218h209" stroke="#736f65" strokeWidth="1.7" opacity=".6" />
        <text x="22" y="160">Kathmandu</text>
        <text className="ag-hours" x="23" y="208">{times.home.text}</text>
        <use href="#tj-sig" x="129" y="172" width="97" height="50" color="#26465c" />
      </g>
    </svg>
  );
}

export default function Postcard({ next }: { next: () => void }) {
  const [turned, turn] = useState(false);
  const current = useSyncExternalStore(onMinute, minute, () => null);
  const times = current === null ? null : postcardTime(new Date(current * 60000));
  const back = turned && times;
  return (
    <>
      <div className="ag-piece">
        <span className="ag-cardback" />
        <button type="button" className="ag-postcard" onClick={() => turn(!turned)}
          aria-label="Turn over the Singapore postcard" aria-pressed={turned} aria-describedby="ag-post-time">
          <span className="ag-trip-paper" aria-hidden="true">
            <span className="ag-print ag-trip-front">
              <span className="ag-trip-view">
                <svg viewBox="0 0 240 196" preserveAspectRatio="xMidYMid slice">
                  <Waterfront light={times?.light ?? "day"} />
                </svg>
              </span>
              <span className="ag-trip-sign">Marina Bay</span>
              <span className="ag-boarding">
                SIN
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2 13v-2l8-1 5-8h2l-2 8 6 1q3 1 0 2l-6 1 2 8h-2l-5-8-8-1M3 12 1 7h2l3 5-3 5H1Z" />
                </svg>
              </span>
            </span>
            <span className="ag-print ag-trip-back">
              {times && <Postmark times={times} />}
            </span>
          </span>
          <span className="ag-again" aria-hidden="true">
            turn over
            <svg viewBox="0 0 48 28" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5">
              <path d="M4 20c11 1 29-3 23-12-5-7-15 3-5 8q8 5 21-4m-9-2 9 2-4 8" />
            </svg>
          </span>
        </button>
        <span id="ag-post-time" className="sr-only">
          {times && (back ? `Kathmandu ${times.home.text}. Singapore ${times.away.text}.`
            : `Illustrated waterfront. Local time in Singapore ${times.away.text}.`)}
        </span>
      </div>
      <div className="ag-copy">
        <div className="ag-overline">{back ? "Right now" : "Work trip"}</div>
        <h2><em>Singapore.</em></h2>
        <p>{back ? `${Math.floor(back.ahead / 60)} hours and ${back.ahead % 60} minutes ahead of Kathmandu.`
          : <>It’s <time>{times?.away.text}</time> there right now.</>}</p>
        <button className="ag-next" type="button" onClick={next}>My toolkit</button>
      </div>
    </>
  );
}

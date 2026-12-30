import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { experience } from "@/data/resume";
import "./keepsakes.css";

const skies = [
  { name: "Daylight", color: "#f6dfb1", sun: "#d9361f", clouds: "#fff9e8" },
  { name: "Sunset", color: "#eb7251", sun: "#fff4cd", clouds: "#ffcd99" },
  { name: "Night", color: "#364766", sun: "#fff9db", clouds: "#98aec9" },
  { name: "Morning", color: "#9dd3d0", sun: "#ee593a", clouds: "#fffcf1" },
];

const skyKey = "portfolio:sky";
function savedSky() {
  try {
    const name = localStorage.getItem(skyKey);
    return skies.findIndex(sky => sky.name === name);
  } catch {
    return -1;
  }
}
function subscribe(change: () => void) {
  window.addEventListener("storage", change);
  return () => window.removeEventListener("storage", change);
}

// The value in the line below is the actual CSS background of this little page.
export function FirstPage() {
  const saved = useSyncExternalStore(subscribe, savedSky, () => -1);
  const [chosen, setChosen] = useState<number>();
  const index = chosen ?? Math.max(0, saved);
  const sky = skies[index];
  const inks = { "--sun": sky.sun, "--cloud": sky.clouds } as CSSProperties;
  function changeSky() {
    const next = (index + 1) % skies.length;
    setChosen(next);
    try { localStorage.setItem(skyKey, skies[next].name); } catch { /* Still works for this visit. */ }
  }
  return (
    <div className="ag-piece">
      <div className="ag-browser">
        <span className="ag-browser-bar" aria-hidden="true">
          <i /><i /><i /><span>Aayush Gautam</span>
          <svg key={sky.name} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 10a8.2 8.2 0 1 0-1.7 8M20 4v6h-6" />
          </svg>
        </span>
        <span className="ag-mini-page" style={{ background: sky.color }}>
          <svg viewBox="0 0 400 254" aria-hidden="true" fill="none">
            <defs>
              <g id="ag-live-sky" style={inks}>
                <rect width="400" height="254" fill={sky.color} />
                <use href="#ag-kathmandu" />
              </g>
            </defs>
            <use href="#ag-kathmandu" style={inks} />
          </svg>
        </span>
        <span className="ag-source" aria-hidden="true">
          background: <b key={index}><i style={{ background: sky.color }} />{sky.color}</b>;
        </span>
        <button type="button" className="ag-sky-button" onClick={changeSky}
          aria-label="Change the sky" aria-describedby="ag-sky-status">
          <span className="ag-edit-note" data-learned={chosen !== undefined || saved >= 0}>change the sky
            <svg viewBox="0 0 46 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
              <path d="M3 25Q33 29 39 4m-9 5 10-6 2 11" />
            </svg>
          </span>
        </button>
      </div>
      <span id="ag-sky-status" role="status" className="sr-only">
        {sky.name} over the Kathmandu skyline. Background {sky.color}.
      </span>
    </div>
  );
}

type PassProps = { kind: "current" | "work" | "education"; title: string; footer: string };

export function Pass({ kind, title, footer }: PassProps) {
  return (
    <span className="ag-pass" data-pass={kind} aria-hidden>
      <span className="ag-pass-clip" />
      <span className="ag-pass-company">
        {kind === "current" && <svg viewBox="0 0 96 96" fill="none"><use href="#ag-once" /></svg>}
        {title}
      </span>
      <span className="ag-pass-photo" />
      <span className="ag-pass-name">Aayush<br />Gautam</span>
      <svg className="ag-pass-autograph" viewBox="0 0 220 100" fill="none"><use href="#tj-sig" /></svg>
      <span className="ag-pass-location">{footer}</span>
    </span>
  );
}

export function WorkCard({ inspect }: { inspect: (button: HTMLButtonElement) => void }) {
  const [job] = experience;
  return (
    <div className="ag-piece">
      <span className="sr-only">{job.description}</span>
      <Pass kind="current" title={job.company} footer="Full-time · On-site" />
      <button type="button" className="ag-history" onClick={e => inspect(e.currentTarget)}>
        <span>Previous roles</span>
      </button>
    </div>
  );
}

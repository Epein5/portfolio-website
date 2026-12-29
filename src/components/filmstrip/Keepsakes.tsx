import { useState, type CSSProperties } from "react";
import { experience } from "@/data/resume";
import "./keepsakes.css";

const skies = [
  { name: "Daylight", color: "#f6dfb1", sun: "#d9361f", clouds: "#fff9e8" },
  { name: "Sunset", color: "#eb7251", sun: "#fff4cd", clouds: "#ffcd99" },
  { name: "Night", color: "#364766", sun: "#fff9db", clouds: "#98aec9" },
  { name: "Morning", color: "#9dd3d0", sun: "#ee593a", clouds: "#fffcf1" },
];

// The value in the line below is the actual CSS background of this little page.
export function FirstPage() {
  const [index, setIndex] = useState(0);
  const sky = skies[index];
  const inks = { "--sun": sky.sun, "--cloud": sky.clouds } as CSSProperties;
  return (
    <div className="ag-piece">
      <button type="button" className="ag-browser"
        onClick={() => setIndex(i => (i + 1) % skies.length)}
        aria-label="Change the sky" aria-describedby="ag-sky-status">
        <span className="ag-browser-bar" aria-hidden="true">
          <i /><i /><i />index.html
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
        <span className="ag-source">
          background: <b key={index}><i style={{ background: sky.color }} />{sky.color}</b>;
        </span>
        <span className="ag-edit-note">change the sky
          <svg viewBox="0 0 46 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
            <path d="M3 25Q33 29 39 4m-9 5 10-6 2 11" />
          </svg>
        </span>
      </button>
      <span id="ag-sky-status" role="status" className="sr-only">
        {sky.name} over the Kathmandu skyline. Background {sky.color}.
      </span>
    </div>
  );
}

export function WorkCard({ visit }: { visit: () => void }) {
  const [job] = experience;
  return (
    <div className="ag-piece">
      <span className="sr-only">{job.description}</span>
      <div className="ag-pass" aria-hidden>
        <span className="ag-pass-clip" />
        <span className="ag-pass-company">
          <svg viewBox="0 0 96 96" fill="none"><use href="#ag-once" /></svg>
          {job.company}
        </span>
        <span className="ag-pass-photo" />
        <span className="ag-pass-name">Aayush<br />Gautam</span>
        <svg className="ag-pass-autograph" viewBox="0 0 220 100" fill="none"><use href="#tj-sig" /></svg>
        <span className="ag-pass-location">Full-time · On-site</span>
      </div>
      <button type="button" className="ag-photo-hit" aria-label="Open Singapore" onClick={visit} />
    </div>
  );
}

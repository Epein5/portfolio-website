import { FirstPage, WorkCard } from "./Keepsakes";
import { useState } from "react";
import { experience, lessons, profiles, type BoardSelection } from "@/data/resume";
import type { SceneId } from "./scenes";
import GuitarStrings from "./GuitarStrings";
import { SignatureInk } from "../SignatureIntro";

const [currentJob] = experience;
const toolkit = [
  {
    name: "Code",
    icon: "laptop",
    mark: "</>",
    text: "Python, SQL, FastAPI and Next.js. I use Claude Code and Codex for prototyping.",
  },
  {
    name: "AI",
    icon: "folder",
    mark: "AI",
    text: "LangChain, LangGraph, RAG, vector databases and custom MCP servers I built. YOLO and CLIP for vision.",
  },
  {
    name: "Ship",
    icon: "servers",
    mark: "↑",
    text: "Azure Container Apps and Vercel for deployment. Sentry and Axiom for monitoring.",
  },
];

function Toolkit({ selection }: { selection: BoardSelection | null }) {
  const [picked, setPicked] = useState<{ selection: BoardSelection | null; index: number }>();
  const focus = selection?.topic === "skills" ? selection.focus : 0;
  const active =
    picked && picked.selection === selection ? picked.index : focus >= 4 ? 2 : focus >= 2 ? 1 : 0;
  const tab = toolkit[active];
  return (
    <>
      <div className="ag-piece" aria-hidden>
        <div className="ag-paper">
          <i className="ag-tape" />
        </div>
        <div className={"ag-illo ag-" + tab.icon} />
        <span className="ag-key">{tab.mark}</span>
      </div>
      <div className="ag-copy">
        <div className="ag-overline">My stack</div>
        <h2>
          What I <em>use.</em>
        </h2>
        <p className="ag-tech" aria-live="polite">
          {tab.text}
        </p>
        <div className="ag-tech-tabs" aria-label="Toolkit categories" role="group">
          {toolkit.map(({ name }, index) => (
            <button
              type="button"
              key={name}
              aria-pressed={active === index}
              onClick={() => setPicked({ selection, index })}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

type Props = {
  id: SceneId;
  visit: (id: SceneId) => void;
  open: () => void;
  spread: boolean;
  selection: BoardSelection | null;
};

function Notebook({ selection, visit }: Pick<Props, "selection" | "visit">) {
  const [picked, setPicked] = useState<{ selection: BoardSelection | null; index: number }>();
  const spoken = selection?.topic === "lore" ? selection.focus - 1 : -1;
  const current = picked && picked.selection === selection ? picked.index : spoken;
  const index = lessons[current] ? current : 0;
  const lesson = lessons[index];
  const next = lessons[index + 1];

  return (
    <>
      <div className="ag-piece">
        <div className="ag-copybook" role="group" aria-label="Things I learned">
          {lessons.map((entry, index) => (
            <button
              type="button"
              key={entry.name}
              aria-pressed={entry === lesson}
              aria-controls="ag-lesson"
              onClick={() => setPicked({ selection, index })}
            >
              <span>{entry.name}</span>
              <svg aria-hidden="true" viewBox="0 0 144 46" preserveAspectRatio="none">
                <path pathLength="1" d="M112 7C66 -1 4 7 4 25s128 23 135-4C143 6 86 1 50 6" />
              </svg>
            </button>
          ))}
          <svg className="ag-margin" viewBox="0 0 200 198" aria-hidden="true">
            <path d="M153 35q14-4 20 7t-8 18m-1-9-1 10 10-2M157 78q28 0 17 18t-13 6m1-7-5 8 10 3M151 119q28-4 30 10t-14 17m-2-7-1 8 12 1" />
          </svg>
        </div>
      </div>
      <div className="ag-copy">
        <div id="ag-lesson" aria-live="polite" aria-atomic="true">
          <div key={lesson.name}>
            <div className="ag-overline">{lesson.when}</div>
            <h2>{lesson.title} <em>{lesson.accent}</em></h2>
            <p>{lesson.story}</p>
          </div>
        </div>
        <button
          className="ag-next"
          type="button"
          aria-label={next ? `Next, ${next.name}` : undefined}
          onClick={() => next ? setPicked({ selection, index: index + 1 }) : visit("devops")}
        >
          {next?.name ?? "Deployment"}
        </button>
      </div>
    </>
  );
}

export default function Scene({ id, visit, open, spread, selection }: Props) {
  switch (id) {
    case "lore":
      return (
        <>
          <FirstPage />
          <div className="ag-copy">
            <div className="ag-overline">7 years ago</div>
            <h2>
              <button
                type="button"
                className="ag-cover-link"
                onClick={() => visit("rewind")}
                aria-label="Hello, world. Open the story"
              >
                Hello, <em>world.</em>
              </button>
            </h2>
            <p>
              I started with HTML and CSS. I’d change one line and hit refresh to see what I made.
            </p>
            <button type="button" className="ag-next" onClick={() => visit("rewind")}>
              Open the story
            </button>
          </div>
        </>
      );
    case "rewind":
      return (
        <>
          <div className="ag-piece">
            <button
              type="button"
              className="ag-throw"
              aria-label="Spread out all seven drawings"
              aria-expanded={spread}
              onClick={open}
              aria-controls="ag-prints"
            >
              <span className="ag-print-back"></span>
              <span className="ag-print-mid"></span>
              <span className="ag-print-top">
                <i></i>
                <em>old sketches</em>
              </span>
              <svg className="ag-marks" viewBox="0 0 42 44" aria-hidden="true">
                <use href="#ag-burst" />
              </svg>
            </button>
          </div>
          <div className="ag-copy">
            <div className="ag-overline">Before that</div>
            <h2>
              I used to draw.
              <br />
              <em>Then I quit.</em>
            </h2>
            <button
              className="ag-next ag-loose-link"
              type="button"
              aria-controls="ag-prints"
              aria-expanded={spread}
              onClick={open}
            >
              See the sketches
            </button>
          </div>
        </>
      );
    case "learning":
      return <Notebook selection={selection} visit={visit} />;
    case "devops":
      return (
        <>
          <div className="ag-piece">
            <div className="ag-parcel">
              <span className="ag-boxpacking"></span>
              <div className="ag-shipping">
                <b>Azure</b>
                <span>CONTAINER 01</span>
                <i></i>
              </div>
              <span className="ag-up">↑↑</span>
            </div>
            <div className="ag-illo ag-airplane"></div>
            <button
              type="button"
              className="ag-photo-hit"
              aria-label="Open Oncefound"
              onClick={() => visit("work")}
            />
          </div>
          <div className="ag-copy">
            <div className="ag-overline">DevOps</div>
            <h2>Deployment.</h2>
            <p>I deployed containers on Azure Container Apps and websites on Vercel.</p>
            <button className="ag-next" type="button" onClick={() => visit("work")}>
              Where I work
            </button>
          </div>
        </>
      );
    case "work":
      return (
        <>
          <WorkCard visit={() => visit("singapore")} />
          <div className="ag-copy">
            <div className="ag-overline">{currentJob.dates}</div>
            <h2>
              Full Stack
              <br />
              <em>Engineer.</em>
            </h2>
            <p>I work at {currentJob.company} on Next.js and AI orchestration.</p>
            <button className="ag-next" type="button" onClick={() => visit("singapore")}>
              A trip to Singapore
            </button>
          </div>
        </>
      );
    case "singapore":
      return (
        <>
          <div className="ag-piece">
            <div className="ag-cardback"></div>
            <figure className="ag-print">
              <div className="ag-trip-view">
                <svg
                  viewBox="0 0 240 196"
                  preserveAspectRatio="xMidYMid slice"
                  role="img"
                  aria-label="Illustrated postcard of Singapore’s waterfront"
                >
                  <use href="#ag-sin" />
                </svg>
              </div>
              <i className="ag-tape"></i>
              <figcaption>Singapore</figcaption>
            </figure>
            <span className="ag-boarding" aria-hidden="true">
              SIN{" "}
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M2 13v-2l8-1 5-8h2l-2 8 6 1q3 1 0 2l-6 1 2 8h-2l-5-8-8-1M3 12 1 7h2l3 5-3 5H1Z" />
              </svg>
            </span>
          </div>
          <div className="ag-copy">
            <div className="ag-overline">Travel journal</div>
            <h2>
              <em>Singapore.</em>
            </h2>
            <p>I went to Singapore for work.</p>
            <button className="ag-next" type="button" onClick={() => visit("tool")}>
              My toolkit
            </button>
          </div>
        </>
      );
    case "tool":
      return (
        <>
          <Toolkit selection={selection} />
        </>
      );
    case "hobby":
      return (
        <>
          <div className="ag-piece">
            <figure className="ag-print">
              <div className="ag-yellow" role="img" aria-label="Aayush’s black HEX electric guitar">
                <span className="ag-hex"></span>
                <svg className="ag-sound" viewBox="0 0 54 50" fill="currentColor" aria-hidden="true">
                  <path d="M14 12L43 3V31H40V13L17 20V39H14Z" />
                  <ellipse cx="10.5" cy="40" rx="8.5" ry="6" transform="rotate(-21 10.5 40)" />
                  <ellipse cx="36.5" cy="32" rx="8.5" ry="6" transform="rotate(-21 36.5 32)" />
                </svg>
              </div>
              <i className="ag-tape"></i>
              <figcaption>
                Guitar <span>↗</span>
              </figcaption>
              <button
                type="button"
                className="ag-photo-hit"
                onClick={() => visit("instrument")}
                aria-label="Guitar, open the black HEX"
              ></button>
            </figure>
          </div>
          <div className="ag-copy">
            <figure className="ag-print">
              <div className="ag-aqua" role="img" aria-label="Three of Aayush’s pencil sketches">
                <span className="ag-drawing"></span>
                <span className="ag-drawing"></span>
                <span className="ag-drawing"></span>
              </div>
              <i className="ag-tape"></i>
              <figcaption>
                Sketching <span>↗</span>
              </figcaption>
              <button
                type="button"
                className="ag-photo-hit"
                onClick={() => visit("gallery")}
                aria-label="Sketching, spread out the drawings"
              ></button>
            </figure>
          </div>
        </>
      );
    case "instrument":
      return (
        <>
          <div className="ag-piece">
            <div className="ag-vinyl"></div>
            <div className="ag-sleeve" role="img" aria-label="Aayush’s black HEX electric guitar">
              <i></i>
              <i></i>
              <i></i>
              <i></i>
              <div className="ag-hero-hex"></div>
            </div>
            <i className="ag-tape"></i>
            <button type="button" className="ag-listen" aria-label="Play Aayush’s guitar performance">
              <span className="ag-record-tag">
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M4 2 18 10 4 18Z" />
                  <rect x="3" y="3" width="14" height="14" rx="2" />
                </svg>
                <span data-record-label>Play</span>
              </span>
            </button>
          </div>
          <div className="ag-copy">
            <div className="ag-overline">Electric guitar</div>
            <h2>
              My black <em>HEX.</em>
            </h2>
            <p>This is the same guitar my avatar plays.</p>
            <GuitarStrings />
          </div>
        </>
      );
    case "gallery":
      return (
        <>
          <div className="ag-piece"></div>
          <div className="ag-copy"></div>
        </>
      );
    case "bulk":
      return (
        <>
          <div className="ag-piece" aria-hidden="true">
            <div className="ag-goal-note">
              <i className="ag-tape"></i>
              <span>
                80 <em>kg</em>
              </span>
              <svg viewBox="0 0 160 56" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 10Q79 -2 149 10Q95 6 49 15" stroke="#bb3828" strokeWidth="3" />
                <path
                  d="M68 24h30c-4 9-9 12-15 12s-11-4-15-12m-2 0h34m-24-6q-5-4-1-8m10 7q-4-4 0-7m-7 27h10"
                  transform="translate(0 11)"
                  stroke="#393327"
                  strokeWidth="2.1"
                />
              </svg>
            </div>
          </div>
          <div className="ag-copy">
            <div className="ag-overline">The goal</div>
            <h2>
              80 kgs, <em>baby.</em>
            </h2>
            <p>I’ve been trying to bulk for four or five years.</p>
            <button className="ag-next" type="button" onClick={() => visit("hobby")}>
              Back to hobbies
            </button>
          </div>
        </>
      );
    case "contact":
      return (
        <>
          <div className="ag-piece" aria-hidden="true">
            <div className="ag-envelope"></div>
            <div className="ag-letter">
              <svg className="post" viewBox="0 0 171 105" aria-hidden="true">
                <defs>
                  <path id="tj-city" d="M15 51a36 36 0 1 1 72 0" />
                  <path id="tj-country" d="M12 51a39 39 0 0 0 78 0" />
                </defs>
                <g fill="none" stroke="currentColor" strokeWidth="1.35">
                  <path d="M97 51C98 77 75 98 51 97C26 97 5 77 5 51S24 5 51 6S97 24 97 51Z" />
                  <circle cx="51" cy="51" r="43.8" strokeWidth=".8" />
                  <circle cx="51" cy="51" r="29.2" />
                  <path d="M23 54L34 44L40 48L53 31L65 48L70 43L81 55M42 45L47 43L49 45L53 38L58 43L61 42M47 51L52 41L50 48L56 45L60 49L61 46M30 49L33 50L35 47L37 51L40 49M26 60H77M33 67H70" />
                  <path d="M80 46C109 38 128 70 168 48M80 53C108 45 128 76 169 55M80 60C109 52 128 83 169 62M80 67C109 59 128 90 168 69M81 39C109 31 128 63 169 41" />
                </g>
                <g
                  fontFamily="monospace"
                  fontSize="10.6"
                  fill="currentColor"
                  letterSpacing="1.3"
                  fontWeight="bold"
                >
                  <text>
                    <textPath href="#tj-city" startOffset="50%" textAnchor="middle">
                      KATHMANDU
                    </textPath>
                  </text>
                  <text>
                    <textPath href="#tj-country" startOffset="50%" textAnchor="middle">
                      ✶ NEPAL ✶
                    </textPath>
                  </text>
                </g>
              </svg>
              <svg className="ag-sig" viewBox="-10 -181 713 315" aria-hidden="true">
                <SignatureInk letter />
              </svg>
              <div className="ag-illo ag-airplane"></div>
            </div>
          </div>
          <div className="ag-copy">
            <div className="ag-overline">Kathmandu, Nepal</div>
            <h2>
              Say <em>hello.</em>
            </h2>
            {profiles.slice(0, 2).map(([site, url]) => (
              <p key={site}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {site}<span className="ag-handle"> · {site === "GitHub" ? "@Epein5" : "Aayush Gautam"}</span>
                  <span aria-hidden="true"> ↗</span>
                </a>
              </p>
            ))}
          </div>
        </>
      );
  }
}

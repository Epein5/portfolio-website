import type { ReactElement } from "react";
import {
  awards, boardItems, education, experience, profiles, projects,
  type BoardSelection, type BoardTopic,
} from "@/data/resume";
import { Pass } from "./filmstrip/Keepsakes";
import { stepInStack } from "./filmstrip/scenes";
import "./answer-board.css";

type Drawing = "sketch" | "laptop" | "robot" | "server" | "books" | "folder" | "plane" | "scan";
type Tile = ({ art: Drawing; badge?: never } | { badge: ReactElement; art?: never }) & {
  subtitle?: string;
  detail?: string;
  description?: string;
  when?: string;
  links?: [string, string][];
};

export const headings: Record<BoardTopic, string> = {
  hobbies: "Off the clock", work: "Previous roles", projects: "Things I’ve built", skills: "My toolkit",
  lore: "The Lore", education: "Studies", awards: "Awards", contact: "Find me online",
};

// Key the short captions by company and repo so reordering the résumé is safe.
const workHighlights: Record<string, string> = {
  "Perceive Now": "I built patent research agents and Azure ML pipelines.",
  Tecnvirons: "I built a booking agent for voice calls and WhatsApp.",
  "Self-employed": "I worked on document search, CT scans and Python APIs.",
};
const projectHighlights: Record<string, { art: Drawing; detail: string }> = {
  "Nawap1/FlashNotes": { art: "folder", detail: "Turn PDFs and slides into quizzes and summaries." },
  "Epein5/FlightBuddy_AgenticRAG": { art: "plane", detail: "Search for flights in plain English." },
  "Epein5/Liver-Tumor-Segmentation-with-LLM-Response": { art: "scan", detail: "Identify liver tumors in CT scans." },
  "Epein5/MultiModal-Fashion-Search": { art: "sketch", detail: "Find clothes with a photo or description." },
  "Epein5/Deep-Research-Agentic-AI": { art: "books", detail: "One agent searches the web. A second writes up the findings." },
  "Nawap1/Video_Summarizer": { art: "laptop", detail: "Transcribe videos with Whisper and summarize them." },
};

function tileFor(topic: Exclude<BoardTopic, "hobbies" | "lore" | "skills">, index: number): Tile {
  switch (topic) {
    case "work": {
      const { company, role, dates } = experience[index];
      return {
        badge: <Pass kind="work" title={company} footer={dates} />,
        description: workHighlights[company], subtitle: role, detail: dates,
      };
    }
    case "projects": {
      const { repo, video } = projects[index];
      return {
        ...projectHighlights[repo] ?? { art: "folder" },
        links: [["GitHub", `https://github.com/${repo}`], ["Demo", `https://www.youtube.com/watch?v=${video}`]],
      };
    }
    case "education": {
      const { title, dates, institution } = education[index];
      return {
        badge: <Pass kind="education" title={institution} footer={dates} />,
        subtitle: title, detail: dates,
      };
    }
    case "awards": {
      const { event, place, date, story } = awards[index];
      return {
        badge: <EventBadge title={event} result={place} />,
        subtitle: place, when: date, description: story,
      };
    }
    case "contact": {
      const [name, url] = profiles[index];
      const art: Drawing[] = ["laptop", "plane", "books", "robot"];
      return { art: art[index], links: [[`Visit ${name}`, url]] };
    }
  }
}

type Props = { selection: BoardSelection; focus: number; next: () => void };

function EventBadge({ title, result }: { title: string; result: string }) {
  const [organizer, ...name] = title.split(" ");
  return (
    <span className="ag-event" data-winner={result === "Winner"} aria-hidden>
      <span className="ag-pass-clip" />
      <span className="ag-org">{organizer}</span>
      <span className="ag-event-name">{name.join(" ")}</span>
      <span className="ag-imprint">{result}</span>
      <span className="ag-entrant">Aayush Gautam</span>
    </span>
  );
}

// A pair of loose acetate sheets with an illustrated segmentation mask.
function Scan() {
  return (
    <svg viewBox="0 0 144 135" fill="none" aria-hidden="true" stroke="#302a27" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
      <g transform="rotate(10 75 63)">
        <rect x="28" y="13" width="99" height="104" rx="3" fill="#f2e5c4" />
        <path fill="#7f9da5" d="M35 20h85v90H35z" />
      </g>
      <g transform="rotate(-7 66 70)">
        <rect x="14" y="12" width="102" height="109" rx="3" fill="#3b535d" />
        <path fill="#172e3a" d="M21 20h88v83H21z" />
        <path stroke="#e3d7ba" d="M24 112h23m14 0h5m35 0h4" />
        <path fill="#92b1b3" stroke="#caded8" d="M28 61c1-18 14-27 36-27 23 0 38 12 38 28S85 90 66 90c-22 0-39-10-38-29Z" />
        <path fill="#e6633b" stroke="#973625" d="M33 58c2-14 21-23 42-16-3 15-13 15-20 22s-12 14-17 9q-6-5-5-15Z" />
        <path fill="#fce3a9" stroke="#c83e28" d="M42 52q2-7 11-4l3 5q-4 8-12 6Z" />
        <path fill="#516c74" strokeWidth="2.2" d="M78 59q10-11 18 0 3 8-6 14-8 5-12-4Zm-7 10q9 7 2 14H60q-6-10 0-14Z" />
        <path stroke="#fff5d9" strokeWidth="2" d="M38 49v-5h5m11 0h5v5m0 9v5h-5m-11 0h-5v-5" />
      </g>
    </svg>
  );
}

export default function AnswerBoard({ selection, focus, next }: Props) {
  const { topic } = selection;
  // These topics always open a full scene on the roll.
  if (topic === "hobbies" || topic === "lore" || topic === "skills") return null;
  const items = boardItems[topic];
  const title = items[focus];
  const upcoming = stepInStack(topic, items.length, focus, 1);
  const { art, badge, subtitle, detail, description, when, links } = tileFor(topic, focus);
  const dated = topic === "education" || topic === "work";
  const label = dated ? detail : topic === "awards" ? subtitle : topic === "projects" ? "Project" : "Profile";
  const split = topic === "awards" ? title.indexOf(" ") : title.lastIndexOf(" ");
  const name = split < 0 ? title : title.slice(0, split);
  const accent = split < 0 ? "" : title.slice(split + 1);
  return (
    <article className="ag-answer" aria-label={headings[topic]} data-topic={topic}>
      <div className="ag-insert">
        <div className="ag-piece">
          <button className="ag-leaves" type="button" onClick={next} aria-label={`Next page, ${items[upcoming]}`}>
            <span className="ag-paper-back" />
            <span className={badge ? "ag-badge" : "ag-print"} key={title}>
              {badge ?? <>
                <i className="ag-tape" />
                <span className="ag-illustration" data-art={art}>{art === "scan" ? <Scan /> : <i />}</span>
              </>}
              <span className="ag-again" aria-hidden="true">
                next page
                <svg width="31" height="15" viewBox="0 0 38 18" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
                  <path d="M2 12Q16 6 35 8M24 2l12 6-10 8" />
                </svg>
              </span>
            </span>
          </button>
        </div>
        <div className="ag-copy" key={title}>
          <div className="ag-overline">{label}{when && <span>{when}</span>}</div>
          <h2 data-length={title.length > 22 ? "long" : title.length > 12 ? "mid" : "short"}>
            {name}{accent && <> <em>{accent}</em></>}
          </h2>
          {dated && subtitle && <p>{subtitle}</p>}
          {(description || (!dated && detail)) && <p>{description || detail}</p>}
          {links && <div className="ag-references">
            {links.map(([name, href]) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer">{name} <span aria-hidden>↗</span></a>
            ))}
          </div>}
        </div>
      </div>
    </article>
  );
}

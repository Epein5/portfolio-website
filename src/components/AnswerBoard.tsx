import { useState } from "react";
import {
  awards, boardItems, education, experience, profiles, projects, skills,
  type BoardSelection, type BoardTopic,
} from "@/data/resume";
import "./answer-board.css";
import Hobbies from "./Hobbies";

type Drawing = "sketch" | "laptop" | "robot" | "server" | "books" | "folder" | "plane";
type Tile = {
  art: Drawing;
  shortName?: string;
  subtitle?: string;
  detail?: string;
  description?: string;
  links?: [string, string][];
};

const headings: Record<BoardTopic, string> = {
  hobbies: "Off the clock", work: "What I do", projects: "Things I’ve built", skills: "My toolkit",
  lore: "The Lore", education: "Where I studied", awards: "Highlights", contact: "Find me online",
};

// Key the short captions by company and repo so reordering the résumé is safe.
const workHighlights: Record<string, Tile> = {
  Oncefound: { art: "laptop", description: "Next.js and orchestration" },
  "Perceive Now": { art: "robot", description: "Patent research agents and Azure ML pipelines" },
  Tecnvirons: { art: "server", description: "Voice and WhatsApp booking agents" },
  "Self-employed": { art: "folder", description: "Document search, CT imaging and Python APIs" },
};
const projectHighlights: Record<string, Tile> = {
  "Nawap1/FlashNotes": { art: "folder", detail: "Turn PDFs and slides into quizzes and summaries." },
  "Epein5/FlightBuddy_AgenticRAG": { art: "plane", shortName: "FlightBuddy", detail: "Search for flights in plain English." },
  "Epein5/Liver-Tumor-Segmentation-with-LLM-Response": { art: "robot", shortName: "CT scan analysis", detail: "Identify liver tumors in CT scans." },
  "Epein5/MultiModal-Fashion-Search": { art: "sketch", shortName: "Fashion search", detail: "Find clothes with a photo or description." },
  "Epein5/Deep-Research-Agentic-AI": { art: "books", shortName: "Deep research", detail: "One agent searches the web. A second writes up the findings." },
  "Nawap1/Video_Summarizer": { art: "laptop", shortName: "YouTube summaries", detail: "Transcribe videos with Whisper and summarize them." },
};

function tileFor(topic: Exclude<BoardTopic, "hobbies">, index: number): Tile {
  switch (topic) {
    case "work": {
      const { company, role, dates } = experience[index];
      return { ...workHighlights[company] ?? { art: "laptop" }, subtitle: role, detail: dates };
    }
    case "projects": {
      const { repo, video } = projects[index];
      return {
        ...projectHighlights[repo] ?? { art: "folder" },
        links: [["GitHub", `https://github.com/${repo}`], ["Demo", `https://www.youtube.com/watch?v=${video}`]],
      };
    }
    case "skills": {
      const art: Drawing[] = ["laptop", "robot", "books", "sketch", "plane", "server", "folder"];
      return { art: art[index], detail: skills[index][1] };
    }
    case "lore": {
      const art: Drawing[] = ["laptop", "books", "plane", "robot", "server"];
      return { art: art[index], subtitle: ["Where I started", "After HTML & CSS", "During my bachelor’s", "Models and inference", "APIs and deployment"][index] };
    }
    case "education": {
      const { title, dates } = education[index];
      return { art: index === 0 ? "books" : "robot", subtitle: title, detail: dates };
    }
    case "awards":
      return { art: index === 0 ? "laptop" : index === 1 ? "server" : "robot", subtitle: awards[index][1] };
    case "contact": {
      const [name, url] = profiles[index];
      const art: Drawing[] = ["laptop", "plane", "books", "robot"];
      return { art: art[index], links: [[`Visit ${name}`, url]] };
    }
  }
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
      <path d={back ? "M20 12H4m7-7-7 7 7 7" : "M4 12h16m-7-7 7 7-7 7"} />
    </svg>
  );
}

type Props = { selection: BoardSelection; close: () => void };

export default function AnswerBoard({ selection, close }: Props) {
  const { topic } = selection;
  const items = boardItems[topic];
  // A new answer takes precedence over manual browsing, even within the same topic.
  const [picked, setPicked] = useState({ selection, focus: selection.focus });
  const focus = picked.selection === selection ? picked.focus : selection.focus;
  const sketchbook = topic === "hobbies" && items[focus] === "Sketching";
  const heading = sketchbook ? "Sketchbook" : headings[topic];
  function pick(index: number) {
    setPicked({ selection, focus: (index + items.length) % items.length });
  }

  return (
    <section className="answer-board" data-topic={topic} aria-label={heading}>
      <header>
        {sketchbook && <button type="button" className="board-close hobby-back" onClick={() => pick(0)}
          aria-label="Back to hobbies"><Arrow back /></button>}
        <h2>
          {heading}
          <svg className="board-stroke" viewBox="0 0 180 18" preserveAspectRatio="none" aria-hidden fill="none">
            <path d="M4 14Q69 1 176 6Q111 6 49 14" pathLength="1" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </h2>
        <button type="button" className="board-close" onClick={close} aria-label="Close board">
          <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>
      {topic === "hobbies" ? (
        <Hobbies sketchbook={sketchbook} openSketchbook={() => pick(1)} />
      ) : <div className="board-tiles">
        {Array.from({ length: Math.min(3, items.length) }, (_, slot) => {
          const index = (focus + slot) % items.length;
          const title = items[index];
          const { art, shortName, subtitle, detail, description, links } = tileFor(topic, index);
          return (
            <article key={title} className="board-tile" data-slot={slot} data-art={art}>
              <div className="board-drawing" aria-hidden><i /></div>
              <div className="board-copy">
                <h3>{slot === 0 ? title : shortName ?? title}</h3>
                {slot === 0 && <>
                  {subtitle && <p>{subtitle}</p>}
                  {detail && <p className="board-detail">{detail}</p>}
                  {description && <p className="board-description">{description}</p>}
                  {links && <div className="board-links">
                    {links.map(([name, href]) => (
                      <a key={href} href={href} target="_blank" rel="noopener noreferrer">{name} <Arrow /></a>
                    ))}
                  </div>}
                </>}
              </div>
              {slot !== 0 && (
                <button className="board-pick" type="button" onClick={() => pick(index)} aria-label={`Feature ${title}`}>
                  <Arrow />
                </button>
              )}
            </article>
          );
        })}
      </div>}
      <span className="sr-only" role="status">{headings[topic]} · {items[focus]}</span>
      {items.length > 3 && (
        <nav aria-label={`Browse ${headings[topic]}`}>
          <button type="button" onClick={() => pick(focus - 1)} aria-label="Previous tile"><Arrow back /></button>
          <span>{focus + 1} / {items.length}</span>
          <button type="button" onClick={() => pick(focus + 1)} aria-label="Next tile"><Arrow /></button>
        </nav>
      )}
    </section>
  );
}

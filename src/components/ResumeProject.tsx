import Image from "next/image";
import type { studies } from "@/data/case-studies";
import { DisclosureIcon } from "./ResumeSection";
import { ExternalLink } from "./ResumeLinks";

type Study = (typeof studies)[number];

const symbols: Record<string, string> = {
  "flash-notes": "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2Zm0 14a2 2 0 0 1 2-2h12M9 8h6m-6 4h3",
  flightbuddy: "M21 3 3 10.3l7 3.2L13.5 21 21 3ZM10 13.5 21 3",
  liver: "M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M3 12h5l2-4 4 8 2-4h5",
  fashion: "M8 4l-6 4 3 5 2-1v8h10v-8l2 1 3-5-6-4a4 4 0 0 1-8 0Z",
  research: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6",
  youtube: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM10 9l5 3-5 3Z",
};

function Preview({ study }: { study: Study }) {
  return (
    <span className="project-still">
      <Image src={`/work/${study.id}.webp`} alt="" fill unoptimized />
    </span>
  );
}

type Props = {
  study: Study;
  open: boolean;
  onToggle: () => void;
  match?: "yes" | "no";
};

export default function ResumeProject({ study, open, onToggle, match }: Props) {
  const { name, id, video, repo, skills, flow, problem, tradeoff, next } = study;
  const demo = `https://www.youtube.com/watch?v=${video}`;
  return (
    <section id={id} className="work-item" data-open={open} data-match={match} tabIndex={-1}>
      <div className="work-summary">
        <h3>
          <button type="button" className="project-trigger" aria-expanded={open} aria-controls={id + "-notes"}
            onClick={onToggle} aria-label={name}>
            <span className="project-symbol" aria-hidden>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d={symbols[id]} />
              </svg>
            </span>
            <span className="project-caption"><strong>{name}</strong><span>{study.summary}</span></span>
            <DisclosureIcon />
            {!open && <span className="project-peek" aria-hidden><Preview study={study} /></span>}
          </button>
        </h3>
        <div className="project-actions">
          <ExternalLink href={demo} label={`Watch demo of ${name}`}>Demo</ExternalLink>
          <ExternalLink href={`https://github.com/${repo}`} label={`GitHub for ${name}`}>GitHub</ExternalLink>
        </div>
      </div>
      <div className="resume-panel" id={id + "-notes"} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <div className="resume-entries project-notes">
            <div className="project-overview">
              <div><p>{problem}</p><p className="project-stack">{skills.join(" · ")}</p></div>
              <a href={demo} aria-label={`Open ${name} video on YouTube`} target="_blank" rel="noopener noreferrer">
                <Preview study={study} />
                <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
                  <circle cx="16" cy="16" r="15" fill="#101725ed" stroke="#ffffff50" />
                  <path d="M13 10v12l9-6Z" fill="white" />
                </svg>
              </a>
            </div>
            <ol aria-label="Architecture" className="project-flow">
              {flow.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <p><strong>Trade-off</strong> {tradeoff}</p>
            <p><strong>What I’d test next</strong> {next}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

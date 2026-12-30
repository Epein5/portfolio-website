import Image from "next/image";
import type { studies } from "@/data/case-studies";
import { DisclosureIcon } from "./ResumeSection";
import { ExternalLink } from "./ResumeLinks";

type Study = (typeof studies)[number];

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
    <section id={id} className="work-item" data-open={open} data-match={match}>
      <div className="work-summary">
        <div className="project-caption">
          <h3>
            <button type="button" className="project-trigger" aria-expanded={open} aria-controls={id + "-notes"}
              onClick={onToggle} aria-describedby={id + "-summary"}>
              <strong>{name}</strong>
              <DisclosureIcon />
              {!open && <span className="project-peek" aria-hidden><Preview study={study} /></span>}
            </button>
          </h3>
          <span id={id + "-summary"}>{study.summary}</span>
        </div>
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

"use client";

import Link from "next/link";
import { useState } from "react";
import { flushSync } from "react-dom";
import { awards, education, profiles, skills } from "@/data/resume";
import { experiments, roles, studies } from "@/data/case-studies";
import { CopyButton, email, ExternalLink } from "./ResumeLinks";
import ResumeProject from "./ResumeProject";
import Section from "./ResumeSection";
import { ResumeLabel } from "./ResumeText";
import "./resume.css";

const featured = 3;
const currentRole = roles[0];
const evidence = [
  ...roles.map(({ id, company, skills }) => ({ id, name: company, skills, section: "experience" })),
  ...studies.map(({ id, name, skills }, i) => ({ id, name, skills, section: i >= featured ? "all" : "selected" })),
  ...experiments.map(({ id, name, skills }) => ({ id, name, skills, section: "experiments" })),
];
const linkedSkills = new Set(evidence.flatMap((item) => item.skills.map((name) => name.toLowerCase())));

function Intro() {
  return (
    <header className="resume-intro">
      <div className="resume-title">
        <h1 id="resume-name">Aayush Gautam</h1>
        <p>AI Engineer <span aria-hidden>·</span> Kathmandu, Nepal</p>
      </div>
      <nav aria-label="Résumé PDF" className="resume-pdf">
        <ExternalLink href="/Resume.pdf">View résumé</ExternalLink>
        <a href="/Resume.pdf" download="Aayush-Gautam-Resume.pdf" aria-label="Download résumé (PDF)" title="Download résumé (PDF)">
          <svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden>
            <path d="M10 2v11m-4-4 4 4 4-4M3 13v4h14v-4" />
          </svg>
        </a>
      </nav>
      <p className="resume-summary">I build AI systems that search documents, research patents and book appointments by voice.</p>
      <nav className="resume-quick-links" aria-label="Get in touch">
        <span className="resume-mail"><a href={`mailto:${email}`}>{email}</a><CopyButton /></span>
        {profiles.slice(0, 2).map(([name, href]) => <ExternalLink key={name} href={href}>{name}</ExternalLink>)}
      </nav>
    </header>
  );
}

export default function Resume({ standalone = false }: { standalone?: boolean }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [skill, setSkill] = useState("");
  const [jumping, setJumping] = useState(false);
  const related = skill ? evidence.filter((item) => item.skills.some((name) => name.toLowerCase() === skill.toLowerCase())) : [];
  const matches = (id: string) => related.some((item) => item.id === id);
  const highlight = (id: string) => !skill ? undefined : matches(id) ? "yes" : "no";
  const matchingNames = (group: string) => related.filter((item) => item.section === group).map((item) => item.name).join(", ");

  function disclosure(id: string) {
    const open = expanded.has(id);
    return {
      open,
      onToggle() {
        const next = new Set(expanded);
        if (open) next.delete(id);
        else next.add(id);
        setExpanded(next);
        if (id === "skills" && open) setSkill("");
      },
    };
  }

  function jumpTo({ id, section }: (typeof evidence)[number]) {
    // Open both the list and the target before measuring its scroll position.
    flushSync(() => {
      setJumping(true);
      setExpanded(new Set([...expanded, section, id]));
    });
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    setJumping(false);
  }

  const all = disclosure("all");
  const moreMatches = matchingNames("all");

  return (
    <article className="resume-sheet" aria-labelledby="resume-name" data-jumping={jumping}
      onKeyDown={(event) => { if (event.key === "Escape") setSkill(""); }}>
      <Intro />
      <div className="resume-rows">
        <section className="resume-row">
          <h2><ResumeLabel>Currently</ResumeLabel></h2>
          <div className="resume-current resume-reveal">
            <p>
              <span aria-hidden />{currentRole.role} at{" "}
              <strong>
                {currentRole.links
                  ? <ExternalLink href={currentRole.links.website}>{currentRole.company}</ExternalLink>
                  : currentRole.company}
              </strong>
            </p>
            <p>Building a voice-interactive portfolio and exploring how AI agents work together.</p>
          </div>
        </section>

        <Section title="Experience" preview="Oncefound, Perceive Now, Tecnvirons and freelance work"
          {...disclosure("experience")} match={matchingNames("experience")}>
          {roles.map(({ id, role, company, dates, description, links }) => (
            <section className="resume-position" key={id} id={id} data-match={highlight(id)} tabIndex={-1}>
              <header className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3>{role} · {company}</h3>
                <span className="resume-date">{dates}</span>
              </header>
              <p>{description}</p>
              {links && (
                <div className="mt-1 flex gap-4 text-sm">
                  <ExternalLink href={links.website} label={`${company} website`}>Website</ExternalLink>
                  <ExternalLink href={links.linkedin} label={`${company} on LinkedIn`}>LinkedIn</ExternalLink>
                </div>
              )}
            </section>
          ))}
        </Section>

        <section className="resume-row resume-work">
          <h2><ResumeLabel>Selected work</ResumeLabel></h2>
          <div className="work-list">
            {studies.map((study, i) => (
              <div key={study.id} className="resume-reveal" hidden={i >= featured && !all.open}>
                <ResumeProject study={study} match={highlight(study.id)} {...disclosure(study.id)} />
              </div>
            ))}
            <button type="button" className="resume-more resume-reveal" onClick={all.onToggle} aria-expanded={all.open}>
              {all.open ? "Show selected projects" : `View all ${studies.length} projects`}
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m4 6 4 4 4-4" />
              </svg>
              {!all.open && moreMatches && <span>Including {moreMatches}</span>}
            </button>
          </div>
        </section>

        <Section title="Research & experiments" preview="UniVoice and conversational interfaces"
          {...disclosure("experiments")} match={matchingNames("experiments")}>
          {experiments.map(({ id, name, question, detail }) => (
            <section key={id} id={id} tabIndex={-1} data-match={highlight(id)}>
              <h3>{name}</h3>
              <p className="experiment-question">{question}</p>
              <p>{detail}</p>
            </section>
          ))}
        </Section>

        <Section title="Skills" preview="Python, FastAPI, Next.js, LangGraph, Vercel" {...disclosure("skills")}>
          <div className="skill-browser">
            <p>Select an underlined skill to see where I’ve used it.</p>
            <dl>
              {skills.map(([category, tools]) => {
                const items = tools.split(", ");
                return (
                  <div className="skill-group" key={category}>
                    <dt>{category}</dt>
                    <dd>
                      {items.map((tool) => linkedSkills.has(tool.toLowerCase()) ? (
                        <button key={tool} type="button" aria-pressed={skill === tool} onClick={() => setSkill(skill === tool ? "" : tool)}>
                          {tool}
                        </button>
                      ) : <span key={tool}>{tool}</span>)}
                    </dd>
                    {items.includes(skill) && (
                      <dd className="skill-results">
                        <span role="status">{related.length} {related.length === 1 ? "match" : "matches"} for {skill}</span>
                        <button type="button" onClick={() => setSkill("")}>Clear ×</button>
                        <div>
                          {related.map((item) => (
                            <button key={item.id} type="button" aria-label={`Show ${item.name}`} onClick={() => jumpTo(item)}>
                              {item.name} <span aria-hidden>↖</span>
                            </button>
                          ))}
                        </div>
                      </dd>
                    )}
                  </div>
                );
              })}
            </dl>
          </div>
        </Section>

        <Section title="Education" preview="Kathmandu University · B.Tech in AI" {...disclosure("education")}>
          {education.map(({ title, institution, dates }) => (
            <section key={title}>
              <h3>{title}</h3>
              <p>{institution} · {dates}</p>
            </section>
          ))}
        </Section>
        <Section title="Awards" preview="KEC, KUAIC and Khalisisi" {...disclosure("awards")}>
          <ul className="space-y-2">
            {awards.map(([event, place]) => (
              <li key={event}><strong>{event}</strong> · {place}</li>
            ))}
          </ul>
        </Section>
        <section className="resume-row">
          <h2><ResumeLabel>Contact</ResumeLabel></h2>
          <div className="resume-contacts resume-reveal">
            <a href={`mailto:${email}`}>Email</a>
            {profiles.map(([name, href]) => <ExternalLink key={name} href={href}>{name}</ExternalLink>)}
          </div>
        </section>
      </div>
      <footer className="resume-footer">
        <Link href={standalone ? "/" : "/resume"} prefetch={false}>
          {standalone ? "Interactive portfolio" : "Open standalone résumé"} <span aria-hidden>↗</span>
        </Link>
        <CopyButton link />
      </footer>
    </article>
  );
}

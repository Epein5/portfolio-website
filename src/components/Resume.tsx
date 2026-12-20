import type { ReactNode } from "react";
import { awards, education, experience, profiles, projects, skills } from "@/data/resume";
import Section from "./ResumeSection";
import { ResumeLabel, ResumeWords } from "./ResumeText";
import "./resume.css";

const row = "grid gap-y-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-x-3 sm:py-4";
const label = "text-sm leading-5 text-[#98a9c0] sm:leading-6";
const link = "group/link inline-flex items-center gap-1 text-[#dce5f0] underline-offset-4 motion-safe:transition-colors hover:text-white hover:underline focus-visible:outline-offset-4";

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={link} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="text-[#93a5be] motion-safe:transition-transform motion-safe:group-hover/link:translate-x-0.5 motion-safe:group-hover/link:-translate-y-0.5" aria-hidden>
        <path d="M3.5 12.5l9-9m-8 0h8v8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}

export default function Resume() {
  return (
    <article className="resume-sheet mx-auto w-full max-w-[700px] text-[15px] leading-6 text-[#d4dce8]" aria-labelledby="resume-name">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-4 sm:mb-9">
        <div className="resume-title min-w-0 pl-5">
          <h1 id="resume-name" className="relative w-fit text-[clamp(1.875rem,9.8vw,2.125rem)] leading-[1.09] font-semibold tracking-[-0.055em] text-[#f1f1ed] text-shadow-[0_0_32px_#bdcdef20] sm:text-[clamp(2.125rem,5.1vw,3.25rem)]">
            Aayush Gautam
            <canvas width={0} height={0} aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-[.61]" />
          </h1>
          <p className="mt-2 w-fit text-[clamp(0.875rem,1.8vw,1.125rem)] tracking-[-.02em] text-[#aab7ca]">
            AI Engineer <span aria-hidden className="mx-1.5">·</span> Kathmandu, Nepal
          </p>
        </div>
        <nav aria-label="Résumé PDF" className="flex items-center gap-4 text-sm max-sm:pl-5">
          <ExternalLink href="/Resume.pdf">View résumé</ExternalLink>
          <span className="h-4 w-px bg-white/15" aria-hidden />
          <a className={`${link} -m-3 p-3`} href="/Resume.pdf" download="Aayush-Gautam-Resume.pdf" aria-label="Download résumé (PDF)" title="Download résumé (PDF)">
            <svg className="motion-safe:transition-transform motion-safe:group-hover/link:translate-y-0.5" width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden>
              <path d="M10 2v11m-4-4 4 4 4-4M3 13v4h14v-4" />
            </svg>
          </a>
        </nav>
      </header>

      <div className="resume-rows">
        <section className={row}>
          <h2 className={label}><ResumeLabel>About</ResumeLabel></h2>
          <p className="text-pretty">
            <ResumeWords>I’ve spent over three years building AI systems that help people search documents, research patents, and book appointments by voice.</ResumeWords>
          </p>
        </section>

        <Section title="Experience" preview={`${experience[0].role} at ${experience[0].company}`}>
          {experience.map(({ role, company, dates, description }) => (
            <section className="resume-position" key={company}>
              <header className="flex flex-col items-baseline justify-between gap-x-3 sm:flex-row sm:flex-wrap">
                <h3 className="font-medium text-[#e4e8ed]">{role} · {company}</h3>
                <span className="text-xs text-[#98a9c0]">{dates}</span>
              </header>
              <p className="mt-1">{description}</p>
            </section>
          ))}
        </Section>

        <Section title="Projects" preview={`Flash Notes, FlightBuddy, and ${projects.length - 2} more`}>
          {projects.map(({ title, description, stack, repo, video }) => (
            <section key={repo}>
              <h3 className="font-medium text-[#e4e8ed]">{title}</h3>
              <p className="mt-1">{description}</p>
              <p className="mt-1 text-[13px] text-[#98a9c0]">{stack}</p>
              <div className="mt-1 flex gap-5 text-[13px]">
                <ExternalLink href={`https://github.com/${repo}`}>GitHub<span className="sr-only"> for {title}</span></ExternalLink>
                <ExternalLink href={`https://www.youtube.com/watch?v=${video}`}>Watch demo<span className="sr-only"> of {title}</span></ExternalLink>
              </div>
            </section>
          ))}
        </Section>

        <Section title="Education" preview="Kathmandu University · B.Tech in AI">
          {education.map(({ title, institution, dates }) => (
            <section key={title}>
              <h3 className="font-medium text-[#e4e8ed]">{title}</h3>
              <p>{institution} · {dates}</p>
            </section>
          ))}
        </Section>

        <Section title="Skills" preview="Python, FastAPI, Next.js, LangGraph, Vercel">
          <dl className="space-y-3">
            {skills.map(([category, tools]) => (
              <div key={category} className="grid gap-x-4 md:grid-cols-[12rem_1fr]">
                <dt className="font-medium text-[#e4e8ed]">{category}</dt>
                <dd>{tools}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Awards" preview="KEC, KUAIC, and Khalisisi">
          <ul className="space-y-2">
            {awards.map(([event, place]) => (
              <li key={event}><span className="font-medium text-[#e4e8ed]">{event}</span> · {place}</li>
            ))}
          </ul>
        </Section>

        <section className={row}>
          <h2 className={label}><ResumeLabel>Contact</ResumeLabel></h2>
          <div className="resume-contacts flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
            <a className={link} href="mailto:aayushgtm5@gmail.com">aayushgtm5@gmail.com</a>
            <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Social profiles">
              {profiles.map(([name, href]) => <ExternalLink key={name} href={href}>{name}</ExternalLink>)}
            </nav>
          </div>
        </section>
      </div>
    </article>
  );
}

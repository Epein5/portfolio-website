"use client";

import { useId, type ReactNode } from "react";
import { ResumeLabel, ResumeWords } from "./ResumeText";

type Props = {
  open: boolean;
  onToggle: () => void;
  title: string;
  preview: string;
  match?: string;
  children: ReactNode;
};

export function DisclosureIcon() {
  return (
    <span className="resume-icon" aria-hidden>
      <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeLinecap="round">
        <path d="M2 8h12" />
        <path d="M8 2v12" />
      </svg>
    </span>
  );
}

export default function ResumeSection({ title, preview, children, open, onToggle, match }: Props) {
  const id = useId();

  return (
    <section className="resume-section" data-open={open} data-match={match ? "yes" : undefined}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-labelledby={`${id}-title`}
          aria-describedby={open ? undefined : `${id}-preview`}
          onClick={onToggle}
          className="resume-trigger"
        >
          <span id={`${id}-title`}><ResumeLabel>{title}</ResumeLabel></span>
          <span id={`${id}-preview`} className="resume-preview">
            <span className="min-h-0 overflow-hidden text-pretty"><ResumeWords>{match || preview}</ResumeWords></span>
          </span>
          <DisclosureIcon />
        </button>
      </h2>
      <div id={id} inert={!open} className="resume-panel">
        <div className="min-h-0 overflow-hidden">
          <div className="resume-entries space-y-6 pb-6">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

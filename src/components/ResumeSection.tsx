"use client";

import { useId, useState, type ReactNode } from "react";
import { ResumeLabel, ResumeWords } from "./ResumeText";

type Props = {
  title: string;
  preview: string;
  children: ReactNode;
};

export default function ResumeSection({ title, preview, children }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <section className="resume-section" data-open={open}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-labelledby={`${id}-title`}
          aria-describedby={open ? undefined : `${id}-preview`}
          onClick={() => setOpen(!open)}
          className="resume-trigger relative grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-3 py-3 text-left outline-offset-4 sm:grid-cols-[8rem_1fr_auto] sm:py-4"
        >
          <span id={`${id}-title`} className="text-sm leading-5 sm:leading-6"><ResumeLabel>{title}</ResumeLabel></span>
          <span id={`${id}-preview`} className="resume-preview col-start-1 sm:col-start-2">
            <span className="min-h-0 overflow-hidden text-pretty"><ResumeWords>{preview}</ResumeWords></span>
          </span>
          <span className="resume-icon col-start-2 row-start-1 sm:col-start-3" aria-hidden>
            <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeLinecap="round">
              <path d="M2 8h12" />
              <path d="M8 2v12" />
            </svg>
          </span>
        </button>
      </h2>
      <div id={id} inert={!open} className="resume-panel">
        <div className="min-h-0 overflow-hidden">
          <div className="resume-entries space-y-6 pb-6 text-sm leading-6 text-[#b4c0d1] sm:pl-35">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

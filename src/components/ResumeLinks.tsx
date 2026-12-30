"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export const email = "aayushgtm5@gmail.com";

export function ExternalLink({ href, children, label }: { href: string; children: ReactNode; label?: string }) {
  return (
    <a className="resume-link" href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {children}
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M3.5 12.5l9-9m-8 0h8v8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}

export function CopyButton({ link = false }: { link?: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<"copied" | "manual" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [value, setValue] = useState("");
  const label = link ? "Copy résumé link" : "Copy email address";
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    const text = link ? new URL("/resume", window.location.origin).href : email;
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      timer.current = window.setTimeout(() => setStatus(null), 1800);
    } catch {
      setValue(text);
      setStatus("manual");
    }
  }

  return (
    <span className="resume-copy">
      <button ref={button} type="button" onClick={copy} aria-label={label} title={label}>
        <svg width="15" height="15" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" aria-hidden>
          {status === "copied" ? <path d="m3 10 4 4 10-10" /> : link ? (
            <path d="M7 13l6-6m-5-1 2.5-2.5a4.25 4.25 0 0 1 6 6L14 12M6 8l-2.5 2.5a4.25 4.25 0 0 0 6 6L12 14" />
          ) : (
            <>
              <rect x="7" y="7" width="10" height="10" rx="2" />
              <path d="M4 13a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2" />
            </>
          )}
        </svg>
        {link && label}
      </button>
      <span role="status">{status === "copied" && "Copied"}</span>
      {status === "manual" && (
        <input readOnly autoFocus aria-label={link ? "Résumé link" : "Email address"} value={value}
          onFocus={(e) => e.currentTarget.select()} onBlur={() => setStatus(null)}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            button.current?.focus({ preventScroll: true });
          }} />
      )}
    </span>
  );
}

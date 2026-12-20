import { Fragment } from "react";

// Let assistive technology read the intact label instead of spelling it out.
export function ResumeLabel({ children }: { children: string }) {
  return (
    <>
      <span className="sr-only select-none">{children}</span>
      <span className="resume-label" aria-hidden>
        {Array.from(children, (letter, i) => (
          <span className="inline-block" key={i}>{letter}</span>
        ))}
      </span>
    </>
  );
}

export function ResumeWords({ children }: { children: string }) {
  return children.split(/\s+/).map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="resume-word inline-block">{word}</span>
    </Fragment>
  ));
}

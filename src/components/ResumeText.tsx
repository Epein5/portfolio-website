import { Fragment } from "react";

// Let assistive technology read the intact label instead of spelling it out.
export function ResumeLabel({ children }: { children: string }) {
  return (
    <>
      <span className="sr-only select-none">{children}</span>
      <span className="resume-label" aria-hidden>
        {children.split(" ").map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span className="inline-block">
              {Array.from(word, (letter, j) => <span className="inline-block" key={j}>{letter}</span>)}
            </span>
          </Fragment>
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

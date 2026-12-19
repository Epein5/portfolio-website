"use client";

import { useEffect, useRef } from "react";
import { introductionLayout } from "@/lib/introduction";

type Props = {
  layout: ReturnType<typeof introductionLayout>;
  progress: number;
  started: boolean;
  onMeasure: (height: number) => void;
};

export default function PortfolioIntroduction({ layout, progress, started, onMeasure }: Props) {
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = panel.current!;
    const measure = () => onMeasure(element.offsetHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, [onMeasure]);

  return (
    <>
      <div aria-hidden style={{ height: started ? layout.sceneHeight : 0 }} />
      <section
        ref={panel}
        id="introduction"
        className="portfolio-introduction"
        aria-labelledby="introduction-name"
        aria-hidden={!started}
        inert={!started}
        data-state={!started ? "hidden" : progress === 1 ? "visible" : "pulling"}
        style={{
          width: layout.width,
          left: layout.left,
          top: layout.top,
          transform: `translate3d(0, ${-(1 - progress) * layout.drop}px, 0) rotate(${-1.1 * Math.sin(progress * Math.PI)}deg)`,
        }}
      >
        <div className="introduction-topline">
          <span className="introduction-label"><span aria-hidden />AI ENGINEER</span>
          <span>Kathmandu, Nepal</span>
        </div>
        <h1 id="introduction-name">Aayush<br />Gautam<span>.</span></h1>
        <p className="introduction-lead">I turn ideas into working AI.</p>
        <p className="introduction-description">
          I build RAG systems, AI agents, and voice interfaces—and take them into production.
          My work spans language, vision, and the systems connecting them.
        </p>
        <p className="introduction-current"><span aria-hidden>↳</span> Currently building at <strong>Oncefound</strong></p>
        <ul className="introduction-skills" aria-label="Core skills">
          {['Python', 'LangChain', 'LangGraph', 'PyTorch', 'Azure'].map(skill => <li key={skill}>{skill}</li>)}
        </ul>
        <nav className="introduction-links" aria-label="Contact Aayush">
          <a className="introduction-contact" href="mailto:aayushgtm5@gmail.com">Let’s talk <span aria-hidden>↗</span></a>
          <a href="https://github.com/Epein5" target="_blank" rel="noreferrer">GitHub <span aria-hidden>↗</span></a>
          <a href="https://www.linkedin.com/in/aayush-gautam-25b9a5247/" target="_blank" rel="noreferrer">LinkedIn <span aria-hidden>↗</span></a>
        </nav>
      </section>
    </>
  );
}

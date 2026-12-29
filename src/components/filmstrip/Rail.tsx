import { scenes, chapters, type SceneId } from "./scenes";

function Thumbnail({ id }: { id: SceneId }) {
  switch (id) {
    case "lore":
      return (
        <span className="ag-thumb ag-t-home">
          <svg viewBox="0 0 400 254" aria-hidden="true" fill="none" preserveAspectRatio="xMidYMid slice">
            <use href="#ag-live-sky" />
          </svg>
        </span>
      );
    case "rewind":
      return <span className="ag-thumb ag-t-old"></span>;
    case "learning":
      return (
        <span className="ag-thumb ag-t-py">
          <span>&gt;&gt;&gt;_</span>
        </span>
      );
    case "devops":
      return (
        <span className="ag-thumb ag-t-ship">
          <span className="ag-t-box">
            <i></i>
          </span>
        </span>
      );
    case "work":
      return (
        <span className="ag-thumb ag-t-pass">
          <svg viewBox="0 0 96 96" fill="none" aria-hidden="true"><use href="#ag-once" /></svg>
        </span>
      );
    case "singapore":
      return (
        <span className="ag-thumb ag-t-sg">
          <svg viewBox="0 0 240 196" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <use href="#ag-sin" />
          </svg>
        </span>
      );
    case "tool":
      return (
        <span className="ag-thumb ag-t-kit">
          <span className="ag-illo ag-folder"></span>
        </span>
      );
    case "hobby":
      return (
        <span className="ag-thumb ag-t-hobby">
          <span className="ag-drawing"></span>
          <span className="ag-hex"></span>
        </span>
      );
    case "instrument":
      return (
        <span className="ag-thumb ag-t-guitar">
          <span className="ag-hex"></span>
        </span>
      );
    case "gallery":
      return <span className="ag-thumb ag-t-sketch"></span>;
    case "bulk":
      return (
        <span className="ag-thumb ag-t-bulk">
          <span>80</span>
        </span>
      );
    case "contact":
      return (
        <span className="ag-thumb ag-t-contact">
          <span className="ag-illo ag-airplane"></span>
        </span>
      );
  }
}

type Props = {
  active: number;
  visit: (id: SceneId) => void;
};
export default function Rail({ active, visit }: Props) {
  return (
    <>
      <nav className="ag-rail" aria-label="Browse the filmstrip">
        <div className="ag-gate">
          <div className="ag-film">
            {scenes.map((scene, i) => (
              <button
                type="button"
                key={scene.id}
                className="ag-frame"
                aria-label={scene.label + " frame"}
                aria-pressed={i === active}
                aria-controls="ag-showcase"
                data-stop={chapters.includes(scene) ? "" : undefined}
                onClick={(event) => {
                  if (!event.detail) visit(scene.id);
                }}
              >
                <Thumbnail id={scene.id} />
              </button>
            ))}
          </div>
        </div>
        <svg className="ag-thread" fill="none" aria-hidden="true">
          <defs>
            <path id="ag-fibre" d="M0 0" />
          </defs>
          <g className="ag-yarn">
            <use
              href="#ag-fibre"
              transform="translate(.4 2.7)"
              stroke="#63381d"
              strokeWidth="5"
              opacity=".11"
            />
            <use
              href="#ag-fibre"
              transform="translate(.3 1.3)"
              stroke="#58301a"
              strokeWidth="3.6"
              opacity=".19"
            />
            <use href="#ag-fibre" stroke="#7c1f18" strokeWidth="3.3" opacity=".86" />
            <use href="#ag-fibre" stroke="currentColor" strokeWidth="2.94" />
            <use
              href="#ag-fibre"
              stroke="#ffc298"
              strokeWidth="2.05"
              strokeDasharray=".18 2.9"
              opacity=".44"
              transform="translate(-.3 -.35)"
            />
            <use
              href="#ag-fibre"
              stroke="#ffdfbc"
              strokeWidth=".63"
              opacity=".49"
              transform="translate(0 -.78)"
            />
            <use
              href="#ag-fibre"
              stroke="#712111"
              strokeWidth=".55"
              opacity=".33"
              strokeDasharray="1 2.4"
              transform="translate(.2 .8)"
            />
          </g>
          <path className="ag-grab-line" stroke="transparent" strokeWidth="25" />
        </svg>
        <div className="ag-scrub" aria-hidden="true">
          <div className="ag-ring"></div>
          <div className="ag-knot"></div>
        </div>
        <span className="ag-tip" aria-hidden="true">
          <svg viewBox="0 0 54 37" fill="none">
            <path
              d="M52 2Q19 3 6 29M3 17L5 32L20 27"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          drag me
        </span>
      </nav>
      <nav className="ag-chapter-links" aria-label="Jump to a chapter">
        {chapters.map(({ chapter, id }) => (
          <button
            type="button"
            key={id}
            aria-current={chapter === scenes[active].chapter || undefined}
            onClick={() => visit(id)}
          >
            {chapter}
          </button>
        ))}
      </nav>
    </>
  );
}

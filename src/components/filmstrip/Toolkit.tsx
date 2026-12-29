import { useState } from "react";
import { skills, type BoardSelection } from "@/data/resume";
import { dividers, fileForSkill, files, type Divider } from "@/data/toolkit";
import "./toolkit.css";

export default function Toolkit({ selection }: { selection: BoardSelection | null }) {
  const [picked, setPicked] = useState<{ selection: BoardSelection | null; divider: Divider }>();
  const category = selection?.topic === "skills" ? skills[selection.focus]?.[0] : "";
  const { divider, page } = picked && picked.selection === selection
    ? { divider: picked.divider, page: files[picked.divider] }
    : fileForSkill(category);

  return (
    <>
      <div className="ag-piece">
        <div className="ag-files">
          <div className="ag-dividers" aria-label="Toolkit categories" role="group">
            {dividers.map(label => (
              <button
                type="button"
                key={label}
                aria-controls="ag-file-page"
                aria-pressed={label === divider}
                onClick={() => setPicked({ selection, divider: label })}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="ag-illo ag-folder" aria-hidden="true" />
          <span className="ag-stamp" aria-hidden="true" key={page.title}>{page.stamp}</span>
        </div>
      </div>
      <div className="ag-copy" id="ag-file-page" aria-live="polite" aria-atomic="true">
        <div key={page.title}>
          <div className="ag-overline">{page.context}</div>
          <h2>{page.title} <em>{page.accent}</em></h2>
          <p>{page.story}</p>
          <p className="ag-file-tools">{page.tools}</p>
        </div>
      </div>
    </>
  );
}

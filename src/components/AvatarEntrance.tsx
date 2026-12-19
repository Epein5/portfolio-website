"use client";

import { useEffect, useRef, useState } from "react";
import { hold } from "@/lib/hold";
import type { AvatarScene } from "@/lib/avatar-scene";
import type { AvatarResponse } from "@/lib/avatar-reactions";

type Phase = "hidden" | "loading" | "running" | "idle" | "error";

function announceEntrance() {
  hold.avatarArrived = false;
  window.dispatchEvent(new Event("avatar-enter"));
}

export default function AvatarEntrance() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<AvatarScene | null>(null);
  const [phase, setPhase] = useState<Phase>("hidden");
  const [attempt, setAttempt] = useState(0);
  const [reaction, setReaction] = useState<AvatarResponse | null>(null);

  useEffect(() => {
    const container = host.current!;
    let disposed = false;
    let ready = false;
    let started = false;
    let requested = hold.portalJumped;
    let failed = false;

    const start = () => {
      requested = true;
      if (started || disposed || failed) return;
      if (!ready) { setPhase("loading"); return; }
      started = true;
      announceEntrance();
      setPhase("running");
      scene.current?.play();
    };
    const opening = () => { if (!ready && !failed) setPhase("loading"); };
    const error = (cause: unknown) => {
      if (disposed) return;
      failed = true;
      console.error("Avatar could not be displayed:", cause);
      if (hold.portalOpened || requested) setPhase("error");
    };
    const jump = () => { if (failed) setPhase("error"); else start(); };
    window.addEventListener("portal-open", opening);
    window.addEventListener("portal-jump", jump);

    // Load Three.js separately; the signature and bulb do not wait for it.
    void import("@/lib/avatar-scene").then(({ createAvatarScene }) => {
      if (disposed) return;
      scene.current = createAvatarScene(container, {
        onReady: () => {
          if (disposed) return;
          ready = true;
          if (requested || hold.portalJumped) start();
          else setPhase("hidden");
        },
        onArrive: () => {
          if (disposed) return;
          hold.avatarArrived = true;
          window.dispatchEvent(new Event("avatar-arrived"));
          setPhase("idle");
        },
        onError: error,
        onReaction: value => { if (!disposed) setReaction(value); },
      });
    }).catch(error);

    return () => {
      disposed = true;
      window.removeEventListener("portal-open", opening);
      window.removeEventListener("portal-jump", jump);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [attempt]);

  return (
    <div ref={host} className="avatar-stage pointer-events-none absolute inset-0 z-[1]" data-avatar-state={phase}>
      <div className={`avatar-speech ${reaction ? "avatar-speech-visible" : ""}`} role="status" aria-live="polite" aria-atomic="true">
        {reaction === "wave" ? "Hey there! 👋" : reaction === "box" ? "Your move! 🥊" : reaction === "rage" ? "Alright, enough poking. 😤" : reaction === "flip" ? "You asked for it. 🖕" : ""}
      </div>
      <div className={`avatar-caption ${phase === "idle" ? "avatar-caption-visible" : ""}`} aria-hidden={phase !== "idle"}>
        <p className="avatar-greeting">Hey, I’m Aayush.</p>
      </div>
      <div className="avatar-status" role="status" aria-live="polite">
        {phase === "loading" && <p>Coming through…</p>}
        {phase === "error" && (
          <div>
            <p>The avatar couldn’t load.</p>
            <button type="button" className="avatar-retry pointer-events-auto" onClick={() => { setPhase("loading"); setAttempt(value => value + 1); }}>
              Try again <span aria-hidden>↗</span>
            </button>
          </div>
        )}
      </div>
      {phase === "hidden" && (
        <button type="button" className="avatar-keyboard-summon pointer-events-auto" onClick={() => { hold.triggered = true; }}>
          Summon Aayush
        </button>
      )}
    </div>
  );
}

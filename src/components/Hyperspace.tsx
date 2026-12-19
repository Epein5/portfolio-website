"use client";

import { useEffect, useRef } from "react";
import { hold } from "@/lib/hold";
import { playWhoosh, setHum } from "@/lib/sound";

/* ---------- Tuning ----------
   One continuous sequence, played once when the bulb is pulled far enough:
   open -> spin-up -> jump -> settle while the avatar enters -> fade away on arrival. */
const T_OPEN = 0.8; // s
const T_SPIN = 1.6; // s
const T_JUMP = 0.45; // s
const T_SETTLE = 1.4; // s
const T_FADE = 0.65; // s
const T_END = T_OPEN + T_SPIN + T_JUMP + T_SETTLE;
const STREAKS = 420;
const WISPS = 80;
const RAYS = 70; // soft light rays spraying out of the core
const SPIN = 0.9;

type Star = { a: number; r: number; z: number; wisp: boolean; hue: number };
const makeStar = (wisp: boolean, z = Math.random()): Star => ({
  a: Math.random() * Math.PI * 2,
  r: wisp ? 0.25 + Math.random() * 0.6 : 0.05 + Math.random() * 1.2,
  z: Math.max(0.02, z),
  wisp,
  hue: Math.random(),
});
function colour(h: number, alpha: number) {
  const c = h < 0.55 ? [120, 170, 255] : h < 0.8 ? [170, 220, 255] : [160, 120, 255];
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOutBack = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const smooth = (x: number) => x * x * (3 - 2 * x);

// Portal state at time t (seconds since it was triggered)
function timeline(t: number) {
  const tSpin = T_OPEN, tJump = T_OPEN + T_SPIN, tSettle = tJump + T_JUMP, tEnd = tSettle + T_SETTLE;
  if (t < tSpin) {
    const k = t / T_OPEN;
    return { open: easeOutBack(clamp01(k)), speed: 0.15, bright: 0.5 * smooth(k), spin: 0.4, flash: 0, hum: 0.4 * k, pitch: 0.1 };
  }
  if (t < tJump) {
    const k = (t - tSpin) / T_SPIN;
    return { open: 1, speed: 0.15 + 1.6 * k * k, bright: 0.5 + 0.4 * k, spin: 0.4 + 1.6 * k, flash: 0, hum: 0.4 + 0.6 * k, pitch: 0.1 + 0.9 * k };
  }
  if (t < tSettle) {
    const k = (t - tJump) / T_JUMP;
    return { open: 1 + 0.15 * Math.sin(k * Math.PI), speed: 3.2, bright: 1, spin: 2.2, flash: 1 - k, hum: 1 - k * 0.6, pitch: 1 };
  }
  const k = smooth(clamp01((t - tSettle) / T_SETTLE));
  return { open: 1, speed: 3.2 + (0.22 - 3.2) * k, bright: 1 + (0.6 - 1) * k, spin: 2.2 + (0.5 - 2.2) * k, flash: 0, hum: 0.4 * (1 - k), pitch: 1 - 0.8 * k, done: t >= tEnd };
}

export default function Hyperspace() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const g = canvas.getContext("2d")!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stars: Star[] = [
      ...Array.from({ length: STREAKS }, () => makeStar(false)),
      ...Array.from({ length: WISPS }, () => makeStar(true)),
    ];
    const rayAng = Array.from({ length: RAYS }, () => Math.random() * Math.PI * 2);
    const rayLen = Array.from({ length: RAYS }, () => Math.random());
    const rayAlpha = Array.from({ length: RAYS }, () => 0.3 + Math.random() * 0.7);
    let t = hold.portalOpened ? T_END : -1; // seconds since triggered (-1 = not yet)
    let jumpedSound = hold.portalJumped;
    let spinT = 0, last = 0, raf = 0;
    let closing = hold.avatarArrived;
    let opacity = closing ? 0 : 1;
    canvas.style.opacity = String(opacity);
    canvas.dataset.portalState = closing ? "closed" : hold.portalOpened ? "open" : "waiting";

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      opacity = closing
        ? motion.matches ? 0 : Math.max(0, opacity - dt / T_FADE)
        : Math.min(1, opacity + dt / T_FADE);
      canvas.style.opacity = String(smooth(opacity));
      if (closing && opacity === 0) {
        // Stop drawing as well as hiding the portal once the avatar is here.
        raf = 0;
        g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
        canvas.dataset.portalState = "closed";
        setHum(0, 0);
        return;
      }
      raf = requestAnimationFrame(tick);
      if (t < 0) {
        if (!hold.triggered) return;
        t = 0;
        canvas.dataset.portalState = "open";
        hold.portalOpened = true;
        window.dispatchEvent(new Event("portal-open"));
      }
      t += dt;
      const s = timeline(t);
      if (!jumpedSound && t >= T_OPEN + T_SPIN) {
        jumpedSound = true;
        playWhoosh();
        hold.portalJumped = true;
        window.dispatchEvent(new Event("portal-jump"));
      }
      setHum(s.hum * opacity, s.pitch);
      spinT += dt * SPIN * s.spin;

      const W = canvas.clientWidth, H = canvas.clientHeight;
      const cx = W * 0.62, cy = H * 0.5;
      const scale = Math.min(W, H) * 0.32;
      const maxR = Math.min(W - cx, cy) * 0.85; // keep the whole portal on screen
      const openR = maxR * s.open; // streaks only live inside the opening portal

      g.clearRect(0, 0, W, H);

      // core glow
      const glowR = Math.max(1, scale * (0.4 + 1.6 * s.open) * (0.8 + s.bright * 0.6));
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      grad.addColorStop(0, `rgba(200,222,255,${0.6 * s.bright})`);
      grad.addColorStop(0.25, `rgba(110,140,255,${0.3 * s.bright})`);
      grad.addColorStop(0.6, `rgba(120,80,230,${0.12 * s.bright})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);

      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      for (const st of stars) {
        st.z -= s.speed * dt * (st.wisp ? 0.6 : 1);
        if (st.z <= 0.02) Object.assign(st, makeStar(st.wisp, 1));
        const trail = 0.04 + s.speed * (st.wisp ? 0.4 : 0.12);
        const samples = st.wisp ? 14 : 3;
        g.beginPath();
        let drawn = 0, outer = 0;
        for (let k = samples; k >= 0; k--) {
          const z = st.z + (trail * k) / samples;
          const ang = st.a + spinT + (1 - z) * SPIN * 2.2;
          const rr = (st.r / z) * scale * 0.18;
          if (rr > openR * 1.15) break;
          outer = Math.max(outer, rr);
          const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * 0.92;
          if (drawn === 0) g.moveTo(x, y); else g.lineTo(x, y);
          drawn++;
        }
        if (drawn < 2) continue;
        // no hard edge: streaks fade out softly toward the outside
        const fall = Math.pow(clamp01(1 - outer / (openR * 1.15)), 0.6);
        const near = Math.min(1, (1 - st.z) * 1.3);
        if (st.wisp) {
          g.strokeStyle = colour(st.hue, 0.06 * s.bright * near * (0.4 + fall));
          g.lineWidth = 8 + 26 * near;
        } else {
          g.strokeStyle = colour(st.hue, 0.9 * s.bright * near * fall);
          g.lineWidth = 0.6 + 1.6 * near;
        }
        g.stroke();
      }

      // soft light rays spraying out of the core, slowly rotating
      for (let i = 0; i < RAYS; i++) {
        const a = rayAng[i] + spinT * 0.15;
        const len = openR * (0.9 + rayLen[i] * 1.4);
        const x2 = cx + Math.cos(a) * len, y2 = cy + Math.sin(a) * len * 0.92;
        const rg = g.createLinearGradient(cx, cy, x2, y2);
        rg.addColorStop(0, `rgba(170,200,255,${0.09 * s.bright * rayAlpha[i]})`);
        rg.addColorStop(1, "rgba(120,100,255,0)");
        g.strokeStyle = rg;
        g.lineWidth = 2 + rayLen[i] * 10;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(x2, y2);
        g.stroke();
      }
      g.globalCompositeOperation = "source-over";

      if (s.flash > 0) {
        g.fillStyle = `rgba(225,238,255,${s.flash * 0.55})`;
        g.fillRect(0, 0, W, H);
      }
    };
    const onArrive = () => {
      closing = true;
      canvas.dataset.portalState = "closing";
    };
    const onEnter = () => {
      if (!closing) return;
      closing = false;
      // Replays use the calm portal without repeating the opening flash or sound.
      t = T_END;
      jumpedSound = true;
      last = 0;
      canvas.dataset.portalState = "open";
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("avatar-arrived", onArrive);
    window.addEventListener("avatar-enter", onEnter);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("avatar-arrived", onArrive);
      window.removeEventListener("avatar-enter", onEnter);
      setHum(0, 0);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-portal-state="waiting"
      aria-hidden
      className="pointer-events-none fixed inset-y-0 right-0 z-0 h-full w-[60%]"
      style={{
        WebkitMaskImage: "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 30%, #000 60%)",
        maskImage: "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 30%, #000 60%)",
      }}
    />
  );
}

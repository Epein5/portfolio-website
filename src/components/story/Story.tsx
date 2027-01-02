"use client";

import { useEffect, useRef, type RefObject } from "react";
import Image from "next/image";
import { roles } from "@/data/case-studies";
import { performanceProfile, sketchProfile } from "@/data/performances";
import { greetingClip } from "@/lib/voice/cached-greeting";
import type { SignaturePlayer } from "../SignatureIntro";
import { mountStory } from "./playback";
import "./story.css";
import "./cover.css";
import "./overture.css";
import "./takes.css";
import "./sketch.css";

// Restore the Marina Bay chapter and its navigation together.
const showPlaces = false;
const galleryName = "Side Quest";
const galleryProfiles = [
  { tab: "Guitar", href: performanceProfile },
  { tab: "Sketches", href: sketchProfile },
];

type Props = {
  active: boolean;
  painting: boolean;
  signature: RefObject<SignaturePlayer | null>;
};

export default function Story({ active, painting, signature }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const story = useRef<ReturnType<typeof mountStory> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    story.current = mountStory(host.current!, signature.current!, controller.signal);
    return () => {
      controller.abort();
      story.current = null;
    };
  }, [signature]);

  useEffect(() => {
    story.current?.setTheme(!active, painting);
  }, [active, painting]);

  return (
    <div className="story" ref={host}>
      <div id="cinema" data-shot="0" data-opening="" inert>
        <div className="surface story-pages">
          <div className="surface terrain" aria-hidden="true">
            <div id="hill" className="surface">
              <Image
                unoptimized
                loading="eager"
                width={1672}
                height={941}
                src="/story/day.webp"
                id="himalaya"
                className="panorama"
                alt=""
              />
              <Image
                unoptimized
                width={2172}
                height={724}
                src="/story/ledge.webp"
                id="takeoff"
                alt=""
                hidden
              />
              <Image unoptimized width={2172} height={724} src="/story/ledge.webp" id="cliff" alt="" />
              <div className="surface shade" />
            </div>
            {showPlaces && <canvas id="water" className="surface" />}
            <div id="skybridge">
              <Image
                unoptimized
                width={2172}
                height={724}
                className="veil high"
                src="/story/cloud.webp"
                alt=""
              />
              <Image
                unoptimized
                width={2172}
                height={724}
                className="veil low"
                src="/story/cloud.webp"
                alt=""
              />
            </div>
            <Image unoptimized width={900} height={1080} src="/story/roof.svg" id="work-roof" alt="" />
            <div className="surface" id="terrace">
              <Image
                unoptimized
                width={1672}
                height={941}
                src="/story/dusk.webp"
                className="panorama"
                alt=""
              />
              <Image unoptimized width={2172} height={724} src="/story/roof.webp" id="roof" alt="" />
              <div className="surface shade" />
            </div>
            <canvas className="surface" id="wind"></canvas>
          </div>
          <section id="lore" className="copy" aria-label="The lore" inert>
            <div className="kicker">
              <i />
              Seven years ago
            </div>
            <h2>
              Hello,
              <br />
              <em>world.</em>
            </h2>
            <p>This was the first line of code. That’s when it all started.</p>
          </section>
          <section className="copy" id="work" aria-label="Work" inert>
            <div className="kicker">
              <i />I currently work at
            </div>
            <h2>{roles[0].company}</h2>
          </section>
          {showPlaces && (
            <section className="copy" id="places" aria-label="Places" inert>
              <div className="kicker">
                <i />
                Marina Bay
              </div>
              <h2>Singapore</h2>
              <div className="where">
                <i />
                SGT &nbsp;
                <time aria-label="Time in Singapore" />
              </div>
              <button className="lightning" id="pulse">
                <svg aria-hidden="true" viewBox="0 0 22 26">
                  <path fill="currentColor" d="M13 1 2 15h8l-2 10 12-15h-8z" />
                </svg>
                <span>Light up the bay</span>
              </button>
            </section>
          )}
          <section id="contact" className="copy" aria-label="Contact" inert>
            <div className="kicker">
              <i />
              Kathmandu, Nepal
            </div>
            <h2>
              Say <em>hey.</em>
            </h2>
            <a className="email" href="mailto:aayushgtm5@gmail.com">
              aayushgtm5@gmail.com ↗
            </a>
            <div className="links">
              <a target="_blank" rel="noopener" href="https://www.linkedin.com/in/aayush-gautam-25b9a5247/">
                LinkedIn ↗
              </a>
              <a target="_blank" rel="noopener" href="https://github.com/Epein5">
                GitHub ↗
              </a>
              <a target="_blank" rel="noopener" href="https://www.instagram.com/epein5/">
                Instagram ↗
              </a>
            </div>
            <button id="dare" aria-label="Do not press. Rude gesture.">
              Do not press
            </button>
          </section>
          <div id="traveller" aria-hidden="true">
            <Image
              unoptimized
              width={960}
              height={960}
              id="hero"
              src="/story/poses/stand.webp"
              draggable="false"
              alt=""
            />
          </div>
          <canvas id="arrival" className="surface" aria-hidden="true"></canvas>
          <button id="laptop-mark" aria-label="Send up a pixel heart" hidden>
            <svg className="prompt" aria-hidden="true" viewBox="0 0 24 16">
              <path d="m2 2 7 6-7 6" />
              <path d="M12 14h10" />
            </svg>
            <svg className="pixel-heart" aria-hidden="true" viewBox="0 0 13 12">
              <path d="M2 1h3v1h1v1h1V2h1V1h3v1h1v1h1v3h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5v-1H4V9H3V8H2V7H1V6H0V3h1V2h1Z" />
              <path fill="#fff9e9" d="M2 3h2v1H3v1H2Z" />
            </svg>
          </button>
          <div id="person" aria-hidden="true">
            <canvas id="rest" width="887" height="1774"></canvas>
            <span className="sleeping">
              Z <small>z</small>
            </span>
          </div>
          <button
            className="light-watch"
            aria-label="Check Aayush’s watch"
            aria-expanded="false"
            aria-controls="watch-note"
          >
            ✦
          </button>
          <span className="watch-note" role="status" id="watch-note" hidden>
            <time></time> in Kathmandu
          </span>
          <canvas id="effects" className="surface" aria-hidden="true"></canvas>
          <div id="extras" role="tablist" aria-label={galleryName} hidden>
            <button id="strings" role="tab" aria-selected="true" aria-controls="takes">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M9 17V6l12-3v12M9 10l12-3" />
                <ellipse cx="5.5" cy="18" rx="3.5" ry="2.7" />
                <ellipse cx="17.5" cy="16" rx="3.5" ry="2.7" />
              </svg>
              Guitar
            </button>
            <button id="art" role="tab" aria-selected="false" aria-controls="sketches" tabIndex={-1}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="m3 21 1.3-5.7L17 2.6a2 2 0 0 1 2.8 0l1.6 1.6a2 2 0 0 1 0 2.8L8.7 19.7 3 21ZM15 5l4 4M5 15l4 4" />
              </svg>
              Sketches
            </button>
          </div>
          <section className="surface" id="takes" role="tabpanel" aria-labelledby="strings" inert></section>
          <section id="sketches" className="surface" inert role="tabpanel" aria-labelledby="art"></section>
          <section id="showtime" className="surface" inert aria-label="Guitar performance">
            <div className="stage-title" aria-hidden="true">{galleryName}</div>
            <div className="stage-floor" />
            <canvas className="surface" id="performance"></canvas>
            <button id="back-to-set">← Back to guitar</button>
            <span id="loading-performance" role="status"></span>
          </section>
          <section className="surface" id="ink" aria-label="Cover">
            <div className="cover-panel">
              <div className="cover-sun" />
              <div className="cover-dots" />
              <div className="cover-city" />
              <div className="cover-rays" />
              <div className="cover-rooftop" />
              <div className="cover-court" aria-hidden="true">
                <div className="court-sun" />
                <div className="court-skyline" />
                <div className="court-fence" />
                <div className="court-floor" />
              </div>
              <div className="cover-title">
                <h1 aria-label="Aayush Gautam" />
                <div className="cover-lines">
                  <p>
                    <span className="cover-edit">
                      <span aria-hidden="true">Jack</span>
                      <svg viewBox="0 0 104 42" aria-hidden="true">
                        <path pathLength="1" d="M4 30 99 7 9 15 98 25" />
                      </svg>
                      <strong>Ass</strong>
                    </span>{" "}
                    of all trades, master of none
                  </p>
                  <p>Full stack. Still working on my jump shot.</p>
                  <p>I used to draw. Now I’m a drawing.</p>
                </div>
              </div>
            </div>
            <canvas id="cover-rest" width="887" height="1774" aria-hidden="true" hidden />
            <canvas className="surface" id="cover-actor" aria-hidden="true" />
            <div className="cover-welcome" role="status" hidden>
              <strong>{greetingClip.opener}</strong>
              <span>{greetingClip.welcome}</span>
            </div>
          </section>
        </div>
        <canvas className="surface" id="cut" aria-hidden="true"></canvas>
        <header id="mast">
          <nav aria-label="Chapters">
            <button data-to="0" aria-current="location">
              Cover
            </button>
            <button data-to="1">The lore</button>
            <button data-to="2">Work</button>
            {showPlaces && <button data-to="3">Places</button>}
            <button data-to="4">{galleryName}</button>
            <button data-to="5">Contact</button>
          </nav>
        </header>
        <footer id="transport">
          {galleryProfiles.map(({ tab, href }) => {
            const handle = "@" + new URL(href).pathname.split("/")[1];
            return (
              <a key={tab} className="gallery-profile" data-gallery={tab}
                href={href} target="_blank" rel="noopener noreferrer"
                aria-label={`${tab} on Instagram, ${handle}`}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                  <circle cx="12" cy="12" r="4.5" />
                  <circle cx="17.6" cy="6.4" r="1.25" fill="currentColor" stroke="none" />
                </svg>
                {handle}
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13" /></svg>
              </a>
            );
          })}
          <button id="forward">
            <span>Scroll</span>
            <svg viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 2v25M4 16l11 11 11-11" />
            </svg>
          </button>
        </footer>
        <div id="announce" aria-live="polite" className="visually-hidden" />
      </div>
      <div id="opening" className="surface">
        <canvas id="splash" className="surface"></canvas>
        <button id="fx-audio" aria-label="Kick the A with sound">
          <svg
            className="aim"
            viewBox="0 0 52 52"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <circle cx="26" cy="26" r="22" opacity=".22" />
            <circle
              id="countdown"
              cx="26"
              cy="26"
              r="22"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              transform="rotate(-90 26 26)"
            />
            <circle cx="26" cy="26" r="7" stroke="#f7f4ed" fill="currentColor" />
          </svg>
          <svg
            className="hint-arrow"
            viewBox="0 0 124 146"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path pathLength="1" d="M119 134C58 151 33 118 53 109C70 103 81 141 41 120Q-1 103 9 6" />
            <path d="M2 21Q6 11 9 5L21 18" />
          </svg>
          <span className="hint-label">
            <strong>Click for sound</strong>
            <small>
              Starts quietly in <span id="seconds">3</span>s
            </small>
          </span>
        </button>
        <span id="sound-on" role="status" hidden>
          Sound on
        </span>
        <button id="skip">Skip intro ↗</button>
      </div>
    </div>
  );
}

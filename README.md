Portfolio for Aayush Gautam, built with Next.js 16, React 19, Tailwind CSS 4, and Three.js.

## Getting started

```bash
npm install
npm run dev
```

Open [the portfolio](http://localhost:3000). Tap during the countdown for sound or let the opening play silently. Aayush walks in from the right, kicks the handwritten A and lands on the rooftop as the cover prints. The signature becomes the theme switch. **Skip intro**, Escape or [the cover link](http://localhost:3000/#skip) bypass the opening. Reduced motion and data saver open on the cover.

## Illustrated story

Select a chapter or advance one chapter at a time with the bottom button, a swipe, a scroll or the arrow keys. **The Lore** goes from “Seven years ago” and “Hello, world.” straight to Work on the next scroll. **Side Quest** shows seven guitar prints. Hover to play a recording inside its print. Click or tap to bring it to the center with a timeline, play/pause button and Instagram link. Each print remembers its place until the page reloads. Escape returns to the gallery. The star repeats the spread. **Sketches** shows eight drawings. Open one and use the arrows or swipe to browse all 17. Each gallery links to its Instagram profile in the lower left, and each enlarged print links to the original post. The top-right switch paints the résumé and returns to the same chapter.

Leave the cover open after the greeting to see the sunset basketball court. Escape skips the play and returns to the rooftop.

The rooftop wave brings up a speech balloon once. Enabling sound during the signature preloads [Aayush’s 2.5-second Fish Audio greeting](public/story/greetings/welcome-34719c3b69.mp3) for that moment. Leaving the cover stops the greeting. The homepage never requests microphone access or live speech generation. The recording is cached for one year, so give any replacement a new filename and update [the matching caption](src/lib/voice/cached-greeting.ts).

Set `showPlaces` in [Story](src/components/story/Story.tsx) to restore the Singapore chapter. With it off, Work goes straight to Side Quest. Keep matching MP4 and JPG files under each [Reel ID](src/data/performances.ts) in `public/board/takes/`. The player requests only the selected recording, then moves the same video element into the dialog.

The [story player](src/components/story/Story.tsx) uses the [entrance timing and source notes](assets/avatar/motion/STORY.md). Run `npm run test:story` to check the walk, contact points and guitar recordings.

## Earlier filmstrip version

The following notes describe the previous [light hero](src/components/LightHero.tsx), retained as a reference. The current homepage uses the illustrated story above.

### Filmstrip

After the signature, the [filmstrip](src/components/filmstrip/Filmstrip.tsx) opens on “Hello, world.” Select a chapter or drag the red thread to scrub through the full story. Tab enters the strip at the selected frame. Use the arrow keys, Home and End to move, then Tab to leave the strip. On narrow screens, tap the selected frame again to advance through that chapter. At high zoom, scroll down to the character and voice controls.

The thread draws out from the landing and bends under the shoes. On wide displays, the film stays put while Aayush changes sides with a [hand sign and teleport](assets/avatar/motion/TELEPORT.md). A drag commits the move on release. Phones keep the film above the character and place the subtitles beside him. Reduced motion keeps the character at his original mark.

Pull the red pin to guide Aayush’s gaze. Tap the standing character, or focus **Check Aayush’s watch** and press Enter, to see the time in Kathmandu. The watch uses the browser’s clock with the `Asia/Kathmandu` time zone.

Select the little browser to change the sky over Kathmandu. Its film frame and CSS swatch track the same color. The browser remembers the palette name under `portfolio:sky`. Run `npm run test:filmstrip` for the geometry, topic and navigation checks.

On the notebook page, select any handwritten line or follow the arrow through Python, Flutter, AI and ML, and backend work. Spoken answers circle the same lines. The last arrow opens Deployment. The tabs tucked under the notebook open Studies and Awards. The film arrows always move one frame at a time.

In Toolkit, use the four tabs on the folder to browse examples. A spoken question opens the matching tab and can show a more specific example, such as document search under AI or monitoring under Ship.

On the Oncefound page, select the pass for previous roles. The Singapore link opens a postcard from the work trip. A stack opens over the film and keeps the frame underneath. Select a pass or use the arrows to browse. Close it with the × or Escape to return to the same button and lesson.

The Singapore postcard and its film frame follow the local hour. Turn the card over to compare the clocks in Singapore and Kathmandu. Both use the same instant from the device clock, with no location request.

In Contact, the signed letter opens an email draft. The Résumé link opens the standalone web version.

Select the drawing stack to scatter seven original sketches. Select a sheet to enlarge it, then use the arrows to browse or Escape to return. On the guitar, pluck a string, drag across several or use keys 1–6. The strings use Web Audio locally.

Tap the yellow 80 kg note to try the red thread as a scale. The goal is the only weight shown. At high zoom or during a phone conversation, the reply appears beside the note.

On the black HEX page, press Play on the record sleeve to start Aayush’s performance. The sleeve also cancels loading or stops playback. This plays just the guitar take, at the character’s current position. Plucking a string, switching chapters, changing themes or pressing Escape stops it. Starting the record turns Speak off and releases the microphone. Starting Speak stops the record. On reduced motion or Save-Data, pressing Play requests just the local audio.

Voice replies can select matching scenes. Voice and taps use the same passes for earlier jobs, education and awards. Projects are available through voice and the résumé. The filmstrip works without voice credentials. The Speak switch is shown when voice is configured and available on the current host.

### Greeting

The [greeting](src/lib/voice/greeting.ts) uses the browser’s language preferences. For a default English browser, the welcome route can suggest a language from Vercel’s country header. If that hint is inconclusive, the next supported browser language wins. The route returns only a language code. After the first hello appears, the browser stores a `portfolio:visited` flag for “welcome back.” No account or database is required. If storage is blocked, the first-visit greeting still works.

With voice configured, the browser sends the greeting language and return flag to the voice route. Gemini receives the opening word and an instruction to introduce Aayush or welcome someone back, even for a silent entrance. It writes a brief introduction and picks a word to emphasize. The [comic caption](src/components/voice-caption.css) appears during the wave. Tapping the A enables audio. The spoken greeting waits until the avatar faces forward and expires if audio has not started within 3.2 seconds of settling. Skipped intros, slow responses and unconfigured sites use a local caption.

### Speak

Configure `GOOGLE_API_KEY`, `FISH_API_KEY` and `FISH_VOICE_ID` in the server’s untracked `.env.local` and restart Next.js. The homepage uses the same-origin [voice route](src/app/api/voice/route.ts) on localhost. Outside loopback the route requires `PORTFOLIO_VOICE_ENABLED=1`. Keep provider credentials server-side. Check project quotas and add appropriate traffic limits before opening the endpoint to the public.

The **Speak** switch requests microphone access and pauses the idle performance. When permission is pending or blocked, Aayush [points up](assets/avatar/motion/voice-point.md) and Gemini writes the hint. Select **Retry mic** after changing site permissions. The camera stays off.

The [audio processor](public/voice-capture.js) detects pauses locally and sends one utterance at a time, up to 20 seconds. Gemini transcribes the audio and answers from the portfolio. Captions arrive first. Only the plain reply goes to Fish Audio with the configured voice.

The screen reader gets the whole reply once. Long spoken answers appear in short phrases on the page. Since there are no word timestamps, the player estimates the breaks from the text and adjusts them to pauses in the mouth animation. Silent replies, reduced motion and readers already scrolling the preview keep the full text. The red thread pulls flat under the character when the last line needs room.

Gemini can swear naturally and improvise a dry comeback. A direct personal insult can trigger a brief middle-finger gesture. The server checks the model's classification and its supporting quote against the current transcript. The [voice animation](assets/avatar/motion/voice-acting.md) follows the decoded Fish Audio clip with four mouth poses. Both decisions use the existing requests. Reduced motion keeps the captions still and shows the reaction as a single pose.

Set `FISH_TTS_MODEL=s3-pro` in `.env.local` to use paid, low-latency speech for replies, spoken greetings and microphone hints. This spends Fish Audio API credit. Omit the setting or use `s3-pro-free` for free development. The server rejects other model names and never retries with another voice. Synthesis times out after 30 seconds on the paid model or three minutes on the free model.

The microphone stays muted during processing and playback, then resumes automatically. After eight seconds, **Skip audio** cancels the wait for this reply and lets you continue the conversation. The browser keeps up to three previous turns in memory for follow-ups. Switch off, press Escape, hide the tab or switch themes to release the microphone and end the session.

Escape releases the microphone even when it also closes a drawing. If a question fails before a reply arrives, capture ends. Choose **Speak** to try again. You can keep talking if the mic picked up only silence or if the reply arrived as text without audio. If the microphone is blocked, the settings hint stays available even when the voice service is offline.

Use [the avatar skill](.agents/skills/aayush-avatar/SKILL.md) for Aayush 02. The light hero uses the saved drawings in `public/avatar/02`. Its entrance, landing, one-time greeting and idle turns are in [src/lib/entrance](src/lib/entrance). The light player samples the [reviewed 60 fps sequence](assets/avatar/motion/WORKFLOW.md) from the kick through basketball. Run `node assets/avatar/motion/pack.mjs --check` to validate the frame packs. The dark résumé remains accessible from the theme switch.

Run `node .agents/skills/aayush-avatar/scripts/avatar.cjs verify` to check the approved turn and its exposure list.

If left undisturbed through a full right and left turn, Aayush faces forward. Once the page stays quiet for 5.5 seconds, he summons the guitar, fits the capo and plays the Basanta instrumental while watching the fretboard. After the guitar disappears, Aayush makes the hand sign and vanishes in smoke. He sprints in from screen left, catches the pass from the right and plays on open ground. After the spin, he teleports back to his mark with the ball, takes a three-pointer and returns to his idle turns. Browsing the film takes priority over idle performances. A late tap joins the guitar audio in progress. Escape, changing themes or hiding the tab stops the sequence.

Run `node assets/avatar/basanta/web.cjs --check` to verify both sets of drawings, their shared standing pose and the approved mix. The [performance guide](assets/avatar/basanta/performance/WORKFLOW.md) covers the current takes. The [Take 06 player](assets/avatar/basanta/WORKFLOW.md) remains a separate study of the guitar technique.

The guitar artwork waits for a full idle turn and a quiet visitor. Basketball loads during the last 22 seconds of the guitar take. Browsing, keyboard focus on the strip, reduced motion and the browser’s data saver setting all take priority over automatic playback. The thread straightens into a court during the shot, and the film returns to its normal position afterward.

### Answer board

Gemini picks a [portfolio item](src/data/resume.ts) in the same response as the caption. When the answer goes beyond the roll, a [stack of illustrated prints](src/components/AnswerBoard.tsx) opens in the current frame. Tap the print or use the arrow keys to browse the stack. Close the stack to return to your spot, or drag the film to move on. The prints stay open when you turn the mic off. Escape closes them and ends the conversation.

During development, visit [hobbies](http://localhost:3000/?board=hobbies) or [work](http://localhost:3000/?board=work) to preview the layout without using the microphone or either provider. The same query accepts `projects`, `skills`, `lore`, `education`, `awards` and `contact`. The [illustration notes](assets/board/illustrations.md) include the source prompt.

## Avatar assets from the previous homepage

`public/models/avatar.glb` is the original textured Meshy model. `public/models/avatar-run.glb` is a 1.8 m, Y-up character facing +Z, with a 17-joint skeleton and **Running** (jog), **Sprint**, **Walking**, and **Idle** clips. Textures are embedded.

Rebuild that asset with:

```bash
npm run avatar:prepare
```

The preparation script is specific to the original Meshy mesh and its measured joint positions. It separates the fingers and forearms from the clothes, places the elbow and wrist joints inside the actual arms, removes the handheld hat fused into the thigh, and reconstructs the damaged trouser leg from the intact side. The cap and backpack remain. The original `avatar.glb` stays untouched. This is a custom performance rig, not a general-purpose auto-rigger; do not run it against a replacement model.

The jog, sprint, and walk come from [Quaternius Universal Animation Library, Standard v3](https://quaternius.itch.io/universal-animation-library), by Quaternius and Gonzalo Furnier, under CC0. `assets/avatar/motion/locomotion.json` contains only the required joint motion data, sampled at 60 fps. The preparation script adapts the library's T-pose to this model's arms-down pose and corrects foot contact. To regenerate the motion data from the free library download, run `node scripts/import-avatar-motions.mjs /path/to/UAL1_Standard.glb`. The license is included in `assets/avatar/motion/LICENSE.txt`. Idle preserves the original relaxed standing pose with a subtle custom breathing loop.

## Tripo replacement

The original Tripo model ended near the knees. A replacement was generated on 2026-10-21 from `assets/avatar/full-body-reference.png`, with complete legs and shoes, separated arms, empty hands, and no backpack or hat. The reference was created with the built-in image generation tool using the original character as the visual reference: preserve the face, beige shirt and black trousers; show the whole body in a neutral A-pose against a plain light background.

[Open the complete Tripo model](https://studio.tripo3d.ai/workspace/animate/adult-male-model-wearing-beige-short-sleeve-shirt-and-black-pants-a84d982c-0b25-48f6-9c17-12fcea5f1cd3). It has 77,628 triangles, a completed Mixamo-preset humanoid rig, and the **run** animation selected and visually checked. Generation used 55 existing credits and rigging used 20; 70 remained afterward.

The export was prepared as **avatar-run**, **GLB**, **4k**, with **Export Current Frame off**. The run preset moves the character forward: after downloading, remove horizontal root translation for an in-place clip, normalize the model to 1.8 m with feet at Y=0, and align its animation names with the loader. Preserve its textures and add an idle clip before replacing the local asset. Use the normalization steps above for the Tripo model.

## Checks

```bash
npm run lint
npm run test:story
npm run test:filmstrip
npm run test:voice
npm run avatar:check
npx tsc --noEmit
npm run build
```

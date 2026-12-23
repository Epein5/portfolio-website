# Aayush 02 on the light portfolio

The source timelines are [Guitar 08](guitar.tsv) for 1,712 frames at 24 fps and [Basketball Entrance 01](basketball.tsv) for 470 frames at 48 fps. Both timelines start at zero. The [60 fps web player](../../motion/WORKFLOW.md) maps those source frames to 4,280 and 588 exposures respectively, for 81.133 seconds in total. All frame numbers below refer to the original source timelines.

## Artwork and music

- Use the five views and the original standing pose from the avatar skill. For Guitar 08, the built-in image generator drew 25 three-panel sheets using the previous playing poses and the capo fitting as references. Keep the 50 selected whole drawings for the lowered gaze, small nods, blinks and recovery. The previous summon and exit drawings complete the 124-picture guitar sequence. The [score](score.tsv) identifies each of the 109 cues, including seven hammer-ons. See the [earlier technique study](../WORKFLOW.md) for the chord interpretation. Fingertips can hide some string contacts.
- The capo seats on fret two at frame 177. Allow 84 frames for the hand to release the clamp and settle. The first attack is at frame 261. The music stops at 1,581. Keep the palm still for 60 frames before lowering the arm. The vortex starts at 1,664. The approved 71.33-second MP3 includes the effects and the 55-second instrumental. Keep the full recording, photographs and working movies private.
- The basketball pack is silent. It uses 195 transparent cels, with 57 from Basketball Entrance 01, 123 from Basketball Speed 02 and 15 from Basketball Podium Flash 01. The review movie opens with 120 exposures of the guitar exit. Omit those when packing the website take because the full song sequence already includes the exit. Follow the file column relative to Basketball-Entrance-01.
- Keep the original drawings, prompts, corrections and preview films in the local take folders. Keep Drawn-Guitar-08 and Drawn-Basketball-01 under Kick. Store the entrance, speed and podium flash takes beside Take-01-Kick. For a new pose, draw a complete replacement and check it privately before changing the published takes.

## Basketball timing

| Source frames at 48 fps | What to check |
| --- | --- |
| 0–26 | The right hand rises edge-on under the chin. Keep the index behind the middle finger and the last two fingers curled. Hold S4 from frame 9. |
| 27–48 | The puff rises from the shoes. The figure disappears at 32. The platform stays visible. |
| 49–72 | Aayush runs in at the left edge. The last wisps remain on the podium through 51. The pass enters from the right. |
| 73–91 | Show departure, lines and arrival on 73–75. The reach starts at 76. Both hands close on the ball at 79. |
| 92–127 | Turn into the dribble. Source frame 108 joins Speed 02 at its frame 38, drawing A3. Skip the earlier ball toss. |
| 128–215 | Keep all four hand trails and both crossover flickers at 140–142 and 205–207. |
| 216–350 | Lift the ball, spin it at 246 and gather it in both hands at 328. |
| 351–356 | Start the streaks. Show the violet silhouette on the ground at 354, only speed lines at 355 and the cyan silhouette on the podium at 356. |
| 357–365 | Fade the trails while he bends his knees on the podium. Keep the ball in both hands. |
| 366–431 | Shoot straight up from the podium. Release the ball toward the right at 382 and land on the same spot at 396. |
| 432–469 | Hold the shared standing pose. Let the regular idle player resume. |

## Effects and interpolation

Follow the file column of the basketball table. Every row is 1/48 second, and a held character drawing can have a different trail on every frame. The 56 hand overlays and the four full-body flickers are baked into the transparent cels. Keep the original face and hands together. The earlier private tests compared original drawings, added drawings, RIFE alone and drawings plus RIFE. The source speed take contains the complete drawings with their effects. The published 60 fps take uses reviewed RIFE estimates between them. Keep the original contact frames where estimates doubled the ball or blurred finger contact. All four flickers retain their sharp departure, lines and arrival drawings.

## Playback

[The entrance](../../../../src/lib/entrance/index.ts) keeps the kick, greeting, five-second rests during turns and 5.5-second quiet period after returning from the left. It fetches the guitar during the turns and preloads basketball during the song. A tap enables audio at the current playback position. The guitar and basketball play once with no extra idle cycle between them. Escape, switching to the résumé, hiding the page or enabling reduced motion cancels both parts.

[The player](../../../../src/lib/entrance/clip.ts) holds a 15-frame decoding window. Use the standing origin (1200, 50) for the 2400 × 1056 guitar sheet and (1060, 408) for the 2400 × 1350 basketball sheet. The [framing](../../../../src/lib/entrance/draw.ts) positions the whole player on the open floor below the platform. Keep the left side empty. Pause the idle float during basketball and keep the platform at the original size and coordinates. Choose the character scale once per viewport to fit both the widest lunge and the highest release. Keep it the same across idle, guitar, the run and the shot. Only the speed lines cross the gap to the podium at frame 355. From 356 onward the player stays aligned to the podium. The jump comes from the drawings.

The packer checks for transparent gaps at source x=320 on frames 49–51, x=1360 on 53–76 and x=1420 on 384–389. These let the browser align the last smoke, incoming pass and released shot independently on different screens. From the reach at 77 through the start of the release, the hands and ball always use the same placement. Never separate any part of the player.

## Verify and rebuild

Run from the repository root with Node and the project dependencies installed. The first command works from a clean checkout. It verifies the approved audio hash, every score cue, all frames and the shared front drawing including its floor alignment.

```sh
node assets/avatar/basanta/web.cjs --check
```

To rebuild from the local take folders, point TAKES at the original Kick directory. Keep Basketball-Entrance-01, Basketball-Speed-02 and Basketball-Podium-Flash-01 at the root of the same avatar library, two levels above Kick. The flash take replaces just frames 351–365 of the original web timeline. Its local prepare.cjs reuses the full H4, H5, H6 and F1 drawings and the saved crossover effects. The script reads the transparent PNGs in each cels folder, checks the timelines against this directory and writes only the two compressed drawing packs and the approved instrumental mix to public. Never substitute the full song.

```sh
TAKES="$HOME/Documents/Aayush-Avatar/Take-01-Kick/Kick"
node assets/avatar/basanta/web.cjs --from "$TAKES"
node assets/avatar/basanta/web.cjs --check
```

Run the production build and start the server. Use the [entrance](http://127.0.0.1:3000/?intro=1) to check the kick with sound. Leave the light page still through both turns and listen for the first picked notes after the capo. Check the hand sign immediately after the guitar exit. Watch the sprint from the left, the catch, both crossovers with flickers, four hand sweeps, spin, teleport, shot and recovery. The podium should keep its dimensions while the shoes land on the lower ground. Only the released shot should leave the right edge. Repeat at phone width. Switch themes during the performance and verify the résumé is usable immediately with no sound or lingering basketball. Reduced motion should hold the standing drawing.

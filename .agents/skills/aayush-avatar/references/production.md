# Drawing and playback guide

## Set up a take

With Node.js installed, run these commands from the skill directory. Choose a fresh directory for each action.

```sh
node scripts/avatar.cjs verify
node scripts/avatar.cjs start "$HOME/Documents/Aayush-Avatar/New-Take"
```

Both commands check every checksum in the bundled turn, its 70 drawing IDs and its 150 holds. The second copies the drawings and exposure table. It refuses to replace an existing folder.

## Hold the character design steady

1. Compare with `assets/Avatar-v10-Run/art/angles.png` and the approved front drawing at `assets/Drawn-Turn-02/cels/01.png`. Use adjacent intact poses to guide the pose and camera. The five views govern identity. Keep the longer jaw, thin moustache, short goatee, heavy brows and warm shading. The relaxed mouth is closed with level or slightly lowered corners. Save a smile for an intentional expression.
2. Use full-body drawings for every in-between. On white paper, separate the figures with clear gutters and keep the scale, camera, shoe contact and top of the curls consistent. Keep the watch on his left wrist. Preserve the outline from shoulder to fingertips. Size the hands against his face. Reject frames with extra digits or swollen knuckles.
3. Save the lossless sheets, prompt and ordered input names. Identify any personal photo as a private reference. Keep photos, original recordings, computer-specific paths and previous experiments outside the public source tree.
4. Use the exposure list to arrange numbered poses and holds. At 24 fps, three exposures are 125 ms. Register entire drawings against the planted foot and check the neck, wrist and face in neighboring drawings. For a missing position, request another complete drawing. Preserve the last approved sequence.

## Check a performance

For a guitar, check the physical capo first. Mark the destination string, relative fret, physical fret, finger, and cue time. A hammer-on has one pluck, a lifted finger, an approach and a landing. Validate both hands separately. Audio can support a pitch and an attack time. Use a tutorial to check likely fingering. Document any uncertain releases or hidden fingertips.

The light hero plays Guitar 08, then Basketball Entrance 01. The catch leads into Basketball Speed 02 at its frame 38. See `assets/avatar/basanta/performance/WORKFLOW.md` for the current timing. Keep the eyes on the fretting hand during the song. Use the approved `guitar.bin`, `guitar.mp3` and silent `basketball.bin` in `public/avatar/02`. The basketball sheet has its own origin at (1060, 408). Match the shared front pose and preserve all 1,712 guitar exposures at 24 fps and 470 basketball exposures at 48 fps. Use the 195 finished transparent cels, including the edge-on sign, smoke, hand trails and four flickers. Keep the running figure intact. Line the sprint up with the left screen edge, bring the loose ball in from the right and keep the podium fixed during the moves on the ground. At frames 354–356, use the Podium Flash 01 drawings to teleport from the ground onto the podium with the ball. Keep the feet aligned with the deck as he sets up the shot. Start the three-pointer at frame 366. Choose one scale for each screen size and keep it through the whole sequence. Use the selected interpolation from Portfolio-60fps-01 for the light player. Keep preview movies and rejected estimates private. The original frame numbers above refer to the source sheets. The web clock samples the selected take at 60 fps. Follow `assets/avatar/motion/WORKFLOW.md` and run `node assets/avatar/motion/pack.mjs --check`. Take 06 remains a separate technique study. Keep the full original recording private. Run `node assets/avatar/basanta/web.cjs --check` after repacking.

The light player in `src/lib/entrance` uses the first point of the A for both the optional sound cue and the kick. A three-second timer starts after the first half second of handwriting. Preserve the automatic silent path and keep replay tools off the hero. The settled turn poses rest five seconds each. Only the return from the left to drawing 01 starts the 5.5-second quiet interval for the one-off performance. Verify small and wide layouts, reduced motion, switching away mid-action and audio timing before any new site integration.

Keep a Markdown record for each take. Include sources, selected and rejected sheets, frame numbers, checks and remaining uncertainties. Preview the action with the user before promoting it to the gallery or website.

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

Use the Basanta take in `assets/avatar/basanta` at the repository root as an example. Its player and source are separate from the light hero. The website's light-side source is in `src/lib/entrance` and its saved artwork is in `public/avatar/02`. The idle player adds five-second rests at the settled views. Verify small and wide layouts, reduced motion, switching away mid-action and audio timing before any new site integration.

Keep a Markdown record for each take. Include sources, selected and rejected sheets, frame numbers, checks and remaining uncertainties. Preview the action with the user before promoting it to the gallery or website.

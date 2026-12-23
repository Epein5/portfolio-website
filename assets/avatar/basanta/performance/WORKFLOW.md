# Aayush 02 on the light portfolio

The light hero plays [Guitar 08](guitar.tsv) for 1,712 frames at 24 fps and [Basketball Speed 02](basketball.tsv) for 400 frames at 48 fps. Both timelines start at zero. The combined performance lasts 79.67 seconds.

## Artwork and music

- Use the five views and the original standing pose from the avatar skill. For Guitar 08, the built-in image generator drew 25 three-panel sheets using the previous playing poses and the capo fitting as references. Keep the 50 selected whole drawings for the lowered gaze, small nods, blinks and recovery. The previous summon and exit drawings complete the 124-picture guitar sequence. The [score](score.tsv) identifies each of the 109 cues, including seven hammer-ons. See the [earlier technique study](../WORKFLOW.md) for the chord interpretation. Fingertips can hide some string contacts.
- The capo seats on fret two at frame 177. Allow 84 frames for the hand to release the clamp and settle. The first attack is at frame 261. The music stops at 1,581. Keep the palm still for 60 frames before lowering the arm. The vortex starts at 1,664. The approved 71.33-second MP3 includes the effects and the 55-second instrumental. Keep the full recording, photographs and working movies private.
- Basketball Speed 02 uses 71 intact drawings and 131 finished transparent cels over 8.33 seconds. The ball enters on frame 18. Hand trails follow all four crossovers. At 70–72 and 135–137 the figure becomes a tinted silhouette, then lines alone, then the arriving silhouette. Keep the middle two passes visible. The lift skips the wide stance in D4, the spin begins at 176, the gather at 258 and the jump shot at 296. The shared idle drawing returns at 362. This take is silent.
- Keep the source PNGs, exact prompts, rejected panels and placement notes in the local Drawn-Guitar-08 and Drawn-Basketball-01 folders. Keep the revised basketball timeline, whole drawings, transparent cels, separate effects and trial comparisons with the local Basketball-Speed-02 workflow. The original takes contain PROMPTS.md and WORKFLOW.md. Preserve the proportions of each intact drawing. For a change of pose, draw a complete replacement and check it privately before changing the published takes.

## Effects and interpolation

Follow the file column of the basketball table. Every row is 1/48 second, and a held character drawing can have a different trail on every frame. The 56 hand overlays and the two full-body flickers are baked into the transparent cels. Keep the original face and hands together. The earlier private tests compared original drawings, added drawings, RIFE alone and drawings plus RIFE. The speed take uses only the complete drawings with their effects. Interpolation sometimes doubled the ball or blurred finger contact.

## Playback

[The entrance](../../../../src/lib/entrance/index.ts) keeps the kick, greeting, five-second rests during turns and 5.5-second quiet period after returning from the left. It fetches the guitar during the turns and preloads basketball during the song. A tap enables audio at the current playback position. The guitar and basketball play once with no extra idle cycle between them. Escape, switching to the résumé, hiding the page or enabling reduced motion cancels both parts.

[The player](../../../../src/lib/entrance/clip.ts) holds a 13-frame decoding window. Use the standing origin (1200, 50) for the 2400 × 1056 guitar sheet and (1060, 408) for the 2400 × 1350 basketball sheet. The [framing](../../../../src/lib/entrance/draw.ts) widens the podium for the 800-pixel side step, keeps the camera still through both flickers and leaves space for the ball above and to the right. The figure always scales uniformly. The platform and its shadow return to the original size and position.

## Verify and rebuild

Run from the repository root with Node and the project dependencies installed. The first command works from a clean checkout. It verifies the approved audio hash, every score cue, all frames and the shared front drawing including its floor alignment.

```sh
node assets/avatar/basanta/web.cjs --check
```

To rebuild from the local take folders, point TAKES at the original Kick directory. Keep Basketball-Speed-02 at the root of the same avatar library, two levels above Kick. The script reads the transparent PNGs in each cels folder, checks the timelines against this directory and writes only the two compressed drawing packs and the approved instrumental mix to public. Never substitute the full song.

```sh
TAKES="$HOME/Documents/Aayush-Avatar/Take-01-Kick/Kick"
node assets/avatar/basanta/web.cjs --from "$TAKES"
node assets/avatar/basanta/web.cjs --check
```

Run the production build and start the server. Use the [entrance](http://127.0.0.1:3000/?intro=1) to check the kick with sound. Leave the light page still through both turns and listen for the first picked notes after the capo. Check that the standing pose stays fixed across the guitar cut. Watch both dashes, the four hand sweeps, spin, shot and idle recovery. The ball and both shoes should stay visible and clear of the contact links. Repeat at phone width. Switch themes during the performance and verify the résumé is usable immediately with no sound or lingering basketball. Reduced motion should hold the standing drawing.

# Aayush 02 on the light portfolio

The sequence uses the approved Guitar 08 and Basketball 01 drawings at 24 fps. [Guitar](guitar.tsv) runs for 1,712 frames and [basketball](basketball.tsv) runs for 200 more. Count frames from zero in each list. The combined performance lasts 79.67 seconds.

## Artwork and music

- Use the five views and the original standing pose from the avatar skill. For Guitar 08, the built-in image generator drew 25 three-panel sheets using the previous playing poses and the capo fitting as references. Keep the 50 selected whole drawings for the lowered gaze, small nods, blinks and recovery. The previous summon and exit drawings complete the 124-picture guitar sequence. The [score](score.tsv) identifies each of the 109 cues, including seven hammer-ons. See the [earlier technique study](../WORKFLOW.md) for the chord interpretation. Fingertips can hide some string contacts.
- The capo seats on fret two at frame 177. Allow 84 frames for the hand to release the clamp and settle. The first attack is at frame 261. The music stops at 1,581. Keep the palm still for 60 frames before lowering the arm. The vortex starts at 1,664. The approved 71.33-second MP3 includes the effects and the 55-second instrumental. Keep the full recording, photographs and working movies private.
- Basketball 01 uses 62 complete drawings from the standing pose and 12 original sheets. The guitar disappears before the ball comes in from the left at basketball frame 9. Crossovers start at 29, the fingertip spin at 88, the gather at 129 and the shot at 148. He lands and returns to the original front pose. The basketball sequence is silent.
- Keep the source PNGs, exact prompts, rejected panels and placement notes in the local Drawn-Guitar-08 and Drawn-Basketball-01 folders. Each contains PROMPTS.md and WORKFLOW.md. Preserve the proportions of each intact drawing. For a change of pose, draw a complete replacement and check it privately before changing the published takes.

## Playback

[The entrance](../../../../src/lib/entrance/index.ts) keeps the kick, greeting, five-second rests during turns and 5.5-second quiet period after returning from the left. It fetches the guitar during the turns and preloads basketball during the song. A tap enables audio at the current playback position. The guitar and basketball play once with no extra idle cycle between them. Escape, switching to the résumé, hiding the page or enabling reduced motion cancels both parts.

[The player](../../../../src/lib/entrance/clip.ts) decodes the next half second of transparent WebPs on demand. The original 2,400-pixel-wide sheets have different heights. The basketball sheet adds 364 pixels above the same drawing, so its front tile starts at y 414 instead of 50. Register the feet on the same podium. During the spin, [the framing](../../../../src/lib/entrance/draw.ts) pulls back just enough to clear the contact row or theme switch. The platform and entire figure scale together, then return to the original size after landing.

## Verify and rebuild

Run from the repository root with Node and the project dependencies installed. The first command works from a clean checkout. It verifies the approved audio hash, every score cue, all frames and the shared front drawing including its floor alignment.

```sh
node assets/avatar/basanta/web.cjs --check
```

To rebuild from the local take folders, point TAKES at the directory that contains both original takes. The script reads the transparent PNGs in each cels folder, checks the timelines against this directory and writes only the two compressed drawing packs and the approved instrumental mix to public. Never substitute the full song.

```sh
TAKES="$HOME/Documents/Aayush-Avatar/Take-01-Kick/Kick"
node assets/avatar/basanta/web.cjs --from "$TAKES"
node assets/avatar/basanta/web.cjs --check
```

Run the production build and start the server. Use the [entrance](http://127.0.0.1:3000/?intro=1) to check the kick with sound. Leave the light page still through both turns and listen for the first picked notes after the capo. Check the return to the front drawing, arrival of the ball, dribbles, spin, shot and idle recovery. Repeat at phone width. Switch themes during the performance and verify the résumé is usable immediately with no sound or lingering basketball. Reduced motion should hold the standing drawing.

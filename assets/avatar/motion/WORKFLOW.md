# Light avatar at 60 fps

The light portfolio uses the reviewed Portfolio-60fps-01 take. Its five transparent packs live in [motion60](../../../public/avatar/02/motion60/). Aayush approved automatic interpolation for this sequence. Continue to use the five original drawings for new artwork. Keep the gallery, personal photos, original song and comparison movies separate.

## Timing

The review runs for 6,976 ticks at 60 Hz. The page retains the interactive handwriting prompt, signature animation, five-second rests and the 5.5-second quiet interval. Input, loading and display refresh can change wall-clock timing. The web player follows the elapsed time within each action.

| Pack | Review ticks, inclusive | Web slots | What to check |
| --- | --- | ---: | --- |
| kick | 0–46 | 47 | The extended shoe meets the A at 20. Leave the signature alone on 47–79. |
| arrival | 80–337 | 258 | Run, leap, contact at 135, rise at 180 and one wave at 218. |
| turn | 338–1777 | 1,440 | Front, right, front, left and back. The last 330 quiet ticks use the shared front portrait. |
| guitar | 2108–6387 | 4,280 | Summon, capo, instrumental, hold, exit. First note at local tick 653. |
| basketball | 6388–6975 | 588 | Hand sign, pass, crossovers, spin, teleport, shot and recovery. |

### Story landings

The Lore uses the same shoe offsets as the cover on arrival slots 55–125. The impact stays on the ledge. For the guitar entrance and the fallback landing, use the complete `public/story/poses/land*.webp` drawings with the existing holds in `actor.js`. Align the first row below the front shoe to the floor, even when the fingers extend farther down. The story tests measure the sole in both sets of drawings.

### Story cover camera

The cover plays the original 588 basketball exposures at 60 Hz after the greeting. The first drawing starts on the rooftop without an extra freeze. The camera pulls back between local ticks 6 and 61, passing through the smoke at 25–60. The roof edge, daylight, sun, skyline and lettering use the same camera progress. Hold the wide view through tick 540 and return during the final 48 standing exposures. No drawings or packed timings changed.

Run `npm run test:story` to check the framing. On phone and desktop, check the hand sign at roof height, the first puff at the shoes, the run in from the left and the return to the cover. Check that leaving the cover dismisses the court.

### Rooftop eclipse

The [cover](../../../src/components/story/cover.js) waits three seconds after basketball, then starts the silent [eclipse](../../../src/components/story/eclipse.js) on the next front-facing hold. It runs once per cover visit. The scene uses the existing actor canvas for the sky and [spider lilies](../../../src/components/story/lilies.js), leaving the whole character drawing on the standing canvas.

The approved Eclipse 01 study uses the planted glance from Drawn-Turn-02. The turn pack already contains these complete drawings. Slot 1016 holds the front portrait. At 1.48 seconds expose slots 1020, 1020, 1025, 1028 and 1030 at 24 Hz, then hold 1030. These are drawings 48 through 51. Stop before the step on 52. The return retraces the same drawings. No new sheets, prompts, interpolation or asset packing are needed.

The actor fades out by 4.05 seconds. The moon covers the sun at 4.11. A petal drifts to the first bloom, seven lilies open, then a petal returns to the far edge of the ring. Full daylight returns before the turn cycle resumes at 18 seconds. On portrait screens the ring rises as the roof fades to give the first petal room to fall.

Open [the cover](http://localhost:3000/#skip) and let basketball finish. Check the shoes and watch during the glance, the ring against the empty sky, the flower spacing on tall phones and the return to the original roof. Try Escape, a chapter change, and the résumé switch during the bloom. The roller should cover the flowers without a daylight flash. Reduced motion and data saver skip both idle scenes.

### Original exposure packs

The 3,223 interpolated positions use 1,980 distinct RIFE estimates. Other ticks intentionally hold a drawing or display an original, including all 109 guitar cues and all four three-drawing flickers. The [performance guide](../basanta/performance/WORKFLOW.md) gives the source frame numbers. Convert a source cue to its local web tick with `Math.round(frame * 60 / sourceFps)`. The 24 Hz units in the entrance geometry still position the airborne body, ink and effects.

## How to reproduce the take

1. Use the light art from commit `384767b` as the source. Keep the private Portfolio-60fps-01 folder intact. Its WORKFLOW.md records the original registration, MLX environment, render commands and comparisons.
2. In a copy, stage whole transparent drawings at 1600 × 1000. Align the kick at the shoe and remove the travel of the torso in flight. Register the other poses to the standing portrait at (1056, 313) with width 264. The basketball staging includes the moving camera.
3. Schedule each exposure on the 60 Hz clock, keeping the rests and score events. Infer fractional positions with RIFE 4.25 offline. Use the same motion for the color and alpha. Check the early shoe retraction, finger contacts, crossover, spin and shot at quarter speed. Select complete alternates or the original on bad contacts. The private selected.tsv and work/plan.json specify every image, crop and registration.
4. Run the packer below with the reviewed source directory. It uses only the selected PNGs and registration data, removes transparent padding, and writes WebP images in order of first use. The two profile holds come from the native turn sheets. Negative IDs refer to the kick sheet, front portrait or the [original performance packs](../basanta/web.cjs). These originals stay available for the score and the responsive pass.
5. Run the checks before publishing. The regular build uses the checked-in binaries and requires no model, local source folder or extra service.

```sh
# Repack only when the approved selection changes
node assets/avatar/motion/pack.mjs --from "$HOME/Documents/Aayush-Avatar/Portfolio-60fps-01"

# Verify from a clean checkout
node assets/avatar/motion/pack.mjs --check
node assets/avatar/basanta/web.cjs --check
node .agents/skills/aayush-avatar/scripts/avatar.cjs verify
npm run lint
npm run build
```

## Browser checks

[The clip reader](../../../src/lib/entrance/clip.ts) reads a little-endian header length, JSON and the indexed WebP bytes. It decodes up to 15 upcoming slots and keeps the last visible drawing until the next is ready. The website loads the entrance first, then turns, the guitar during idle, and basketball during the song. The largest file is the guitar interpolation pack at about 43 MB. It streams in playback order. When a drawing has yet to arrive, the previous score key holds until the intermediate image becomes available. A very early tap can use the original kick sheet. On slower hardware the browser may skip ticks.

Start the production server and visit [the intro](http://localhost:3000/?intro=1) on desktop and phone widths. Check tap with sound and automatic silent start. Let both turns complete. Keep the original music and cue times. Check the cable to the left edge and the pass from the right. Verify the player runs on the ground at a single scale, teleports to the fixed podium, shoots and returns to idle. Switch themes during guitar and basketball to verify cancellation and silence. With reduced motion enabled, verify no animation packs load. Keep replay controls off the website.

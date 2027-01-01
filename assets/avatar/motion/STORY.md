# Aayush 02 on the illustrated cover

The homepage uses the [story player](../../../src/components/story/Story.tsx). **Skip intro** or Escape goes straight to the cover. The sound prompt enables local effects and a single recorded greeting timed to the rooftop wave. Silent visits show the same greeting in a speech balloon.

## Drawings

The [walking sheet exporter](walk.mjs) reads the original `stride.png` and `steps.png` from the [02 artwork](../../../.agents/skills/aayush-avatar/assets/Avatar-v10-Run/art). The first three rows use the Walk-study selection and foot marks from `Take-01-Kick/Avatar-v10-Run/work/edits.json` in the private avatar library. Row four holds the four weight shifts from [push-off.png](push-off.png). Row five holds all four airborne poses from [tuck.png](tuck.png). Both sheets were generated as complete drawings using [these prompts and references](story-prompts.md). The private Walk-to-Kick-01 folder contains the reference crops and review sheets.

Each cell is a 480 px square. Planted poses share a sole mark at (240, 424). The front of the shoe stays at x ≈ 274 until it leaves the floor. The last four cells use the top of the hair at (240, 24) to continue into the rising kick. The old two-pose windup went from standing to a deep crouch and back in ten ticks. That windup and the alternative Skip-study hop were left out of the story because the jumps in body height or knee position were visible.

The walk and kick face left on screen by reflecting each whole right-facing drawing. This also reflects the watch during those profile poses. The landing and turns retain their original orientation. The [reviewed motion packs](WORKFLOW.md) are unchanged.

The [descent sheet exporter](descent.mjs) takes eight complete drawings from [descent.png](descent.png), generated with the [tucked knee and reaching pose as references](story-prompts.md#rooftop-descent). They replace the old seated hold. The next cell is the original airborne drawing at arrival slot 50. All nine register at the crown at (240, 24). The remaining seven cells are the original keys at 55, 58, 90, 100, 105, 110 and 120 for connections where the wave pack arrives late. These register at (240, 456) on the roof, with a correction for the front shoe in the crouch. The private Rooftop-Landing-01 folder contains the references and review strip.

The private `Portfolio-Directions-01/story` mock supplied the cover artwork and chapter layouts. The registered poses come from its sibling `poses` folder and the landscapes from `field`. The Singapore illustration remains a placeholder. The [B-Side photographs](../../board/illustrations.md) open their corresponding reels on Instagram.

## Timing

| Cue | Registration and timing |
| --- | --- |
| Signature | The original paths write over 1,540 ms. The optional three-second sound countdown starts at 500 ms. |
| Walk | Each 420 ms step covers 171 pixels per 400 pixels of body height. The holds are 2, 3, 1, 2, 3, 1 ticks per foot. Count back from the planted shoe to start beyond the right edge. |
| Push-off | Walking tile 10 leads into tiles 12–15 for 3, 4, 2 and 2 ticks at 60 Hz. The longest hold bears the weight of the dip. |
| Knee drive | Tiles 16–19 each hold for two ticks. The windup now takes 19 ticks, adding 150 ms. |
| Kick | The sound and kick start together 20 ticks before contact. At slot 20, the shoe at (390, 26) meets the first SVG stroke. Hold the tucked leg of slot 28 for two ticks. |
| Descent | At tick 10 after the hit, start the turn. Hold each drawing for two ticks. The crown drops faster as the forward foot extends. |
| Ink | The kick launches the signature morph. The roof settles 85 ms before touchdown. The burst clears at 765 ms and the cover controls settle by 980 ms. |
| Landing | At tick 28 after the hit (467 ms), arrival slots 55–257 carry the landing through the wave. At the bottom of the crouch the hand reaches 13 reference pixels below the front sole. Register on the shoe through the rise. The 1,440-slot idle sequence follows. |

## Guitar entrance

[Play guitar](../../../src/components/story/guitar-entrance.js) reuses the complete sign, fall and land sequences from [the registered story poses](../../../src/components/story/actor.js). The prints pull in until the pulse at 290 ms. The fall starts at 455 ms and the front shoe reaches the stage at 745 ms. Allow 620 ms for the crouch and rise. The restored standing pose holds until the first guitar frame and audio are ready. The original Guitar 08 take and its 60 Hz timing are unchanged. Reduced motion bypasses the pulse and fall.

## Reproduction and checks

Run these commands from the project root to rebuild and verify the sheets. The regular build uses the checked-in WebP files.

```sh
node assets/avatar/motion/walk.mjs
node assets/avatar/motion/descent.mjs
node assets/avatar/motion/pack.mjs --check
node .agents/skills/aayush-avatar/scripts/avatar.cjs verify
npm run test:story
```

Check the toe against the A at phone and desktop sizes. Test skipping, moving to The Lore during the wave, and switching to the dark résumé mid-walk. Check that returning to the cover stays quiet. Check the seven photo links and the keyboard tabs in B-Side.

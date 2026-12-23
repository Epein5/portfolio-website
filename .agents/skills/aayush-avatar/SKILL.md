---
name: aayush-avatar
description: Continue Aayush Gautam’s drawings-only 02 anime-style portfolio avatar. Use for its character sheets, drawn in-betweens, whole-frame timing, transparent sprite exports, or local entrance and gesture previews.
---

# Aayush’s 02 avatar

Start from the approved no-bag 2D character. Use the existing drawings for playback and timing work. Keep changes in a new local version unless the user requests a specific integration.

## Standing rule for Aayush 02

- Use complete 2D drawings for every pose, including every in-between. Match the approved five views for the face, proportions, clothes, shading and watch placement. For missing poses, draw or generate new whole figures using the adjacent drawings as references. Save every original.
- Never use Blender, Tripo, Meshy, 3D or 2.5D rendering, skeletal rigs, cutout limbs, procedural shadows, mesh warps, morphing, optical flow, frame blending or code-generated poses. This applies even if the result is exported to a PNG. Keep the entire figure, including hands and clothing, in each drawing.
- Software may organize files, slice sheets, align intact drawings, set holds, display saved frames in sequence and export them. Never use code to redraw, deform or invent motion between drawings. Keep a record of the sources, selection and timing in the take’s Markdown.
- Keep Current 2D artwork limited to approved original illustrations, their source sheets and approved sequences of full drawings. Use the five views and Drawn-Turn-02 as the standard. Keep older playback assets and 3D studies in their separate archives. Never import a website asset automatically.
- Preview each new action privately and wait for Aayush’s approval before adding it to the current gallery. Website integration is a separate step and requires an explicit request. These rules stay in effect until Aayush changes them.

## Approved light-side playback exception

Aayush authorized the reviewed Portfolio-60fps-01 interpolation for the light website, from the opening kick through the basketball shot. Preserve the selected 60 Hz exposures in `public/avatar/02/motion60/` and the original key drawings. The RIFE estimates are specific to this take. Keep the gallery, new artwork and pose references drawings-only. Check `assets/avatar/motion/WORKFLOW.md` and run `node assets/avatar/motion/pack.mjs --check` before changing playback.

## Portfolio scope

The light side is Aayush’s interactive portfolio. Keep the character, entrance, speed lines, sounds and playful interactions there. Keep the left side clear for now and retain the signature intro. Aayush rests on the right on wide screens. Keep the podium in place at its usual size. The basketball run starts at the left edge and uses the open ground in front of the podium. After the spin, he teleports onto the podium with the ball and takes a three-pointer from there. Keep one character scale through the turns, guitar and basketball.

Leave the dark résumé and existing theme switch unchanged. Visitors should be able to switch directly to the résumé without waiting for the character. If they switch mid-entrance, stop the light-side animation and audio, and keep its overlays and pointer handlers out of the dark view. The dark swatch in the standalone preview is for checking transparent edges only.

## Find the right starting point

- **Current library** — Open `~/Documents/Aayush-Avatar/index.html` on Aayush’s Mac. Choose **Play full turn** to see the approved front → right → front → left movement. Use the slider to inspect individual PNGs or **Full sheet** to review all of them.
- **Identity and color** — Inspect [02 without the bag](assets/Avatar-v10-Run/preview/02-original.png) and [Five views](assets/Avatar-v10-Run/art/angles.png). Keep Aayush’s wavy black hair, longer jaw, narrow moustache, short goatee, warm matte skin, taupe shirt, loose dark trousers, grey trainers and black watch on his own left wrist. Check the watch independently on profile poses.
- **Approved movement** — Use [the turn drawings](assets/Drawn-Turn-02/cels/), [the contact sheet](assets/Drawn-Turn-02/cels-sheet.png) and [the exposure list](assets/Drawn-Turn-02/exposure.ffconcat). The 70 saved images occupy 150 exposures at 24 fps. Frame 47 reuses the front pose. Preserve the exact holds. The source sheets, prompts and working notes are in `~/Documents/Aayush-Avatar/Take-01-Kick/Kick/Drawn-Turn-02/`.
- **History** — The earlier web player, scripts, effects, video and 3D studies are historical material. Do not run the old production pipeline or use its generated frames as pose references. The private library keeps old web sheets in `archive.html` and model studies in `3d.html`.

## Expression and hands

Use the [drawing and playback guide](references/production.md). The five views set the resting expression. Match the long jaw, eyebrows, curls, slim moustache and goatee. Use the original photograph privately for likeness checks when available. Keep lips closed and relaxed, eyes gently focused and hands proportional. Reserve a smile for a deliberate beat. Check consecutive drawings at full size for a smile flickering on a strum. The Basanta example holds the ring finger on B3 and uses the index to hammer open A to fret 2 relative to the capo on physical fret 2.

## Work on a copy

Keep the source drawings intact. Make a new private take in `~/Documents/Aayush-Avatar/` with the relevant sheets, exact prompts, chosen frames, timing and preview. Use the five views at `Images/01-Character/01-Five-views.png` or the bundled equivalent. The archived production scripts, Blender files and old web effects are outside the current workflow.

## Extend the motion

1. For a drawing change, inspect the closest existing sheet and read just its section in [the original prompts](assets/Avatar-v10-Run/PROMPTS.md). Follow the listed reference order. Use the local no-bag drawing for the prompt name `Aayush-02-No-Bag.png`. Generate new sheets only when new artwork is needed. Keep the sleeve, elbow, palm and fingers in one drawing and the trousers continuous. Check the silhouette, number of fingers, watch side, face and shoe contact between consecutive poses.
2. For retiming, adjust the exposure table in the working copy. Use longer holds for pauses and clear weight changes. If a movement needs an extra pose, create a complete drawing. Match foot contact to the sound and leave speech to Aayush.
3. For a new action, plan the weight transfer, contact points and timing before generating the poses. Check the start and end against the approved drawings. Step through the chosen frames to catch drift. Replace any defective poses with new complete drawings.
4. Verify the requested outputs on the relevant backgrounds and at phone width. Update the working copy’s workflow Markdown with changed drawings, prompt inputs, timing, commands, checks and remaining issues. Link the resulting preview and state what was tested.

## Earlier entrance

The one-time greeting follows the light-side landing. Keep the archived entrance as a reference. The current portfolio has no click-to-wave interaction. Preserve that choice in future work unless Aayush requests a change.

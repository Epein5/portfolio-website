Portfolio for Aayush Gautam, built with Next.js 16, React 19, Tailwind CSS 4, and Three.js.

## Getting started

```bash
npm install
npm run dev
```

Open [the portfolio](http://localhost:3000). On the first visit, tap the glowing A for a kick with sound. After three seconds the kick starts quietly on its own. Skip or Escape goes straight to the hero. The theme switch works throughout. Repeat visits in the same tab and reduced motion skip the entrance. Use [the intro link](http://localhost:3000/?intro=1) to test the opening again.

## Illustrated light hero

During the wave, Aayush says “Hey, my name is Aayush.” The [1.7-second voice clip](public/avatar/02/greeting.mp3) was generated once with Aayush’s Fish Audio voice. A caption accompanies the wave even on a quiet start. The homepage plays the saved audio locally without microphone access or API calls.

Use [the avatar skill](.agents/skills/aayush-avatar/SKILL.md) for Aayush 02. The light hero uses the saved drawings in `public/avatar/02`. Its entrance, landing, one-time greeting and idle turns are in [src/lib/entrance](src/lib/entrance). The light player samples the [reviewed 60 fps sequence](assets/avatar/motion/WORKFLOW.md) from the kick through basketball. Run `node assets/avatar/motion/pack.mjs --check` to validate the frame packs. The dark résumé remains accessible from the theme switch.

Run `node .agents/skills/aayush-avatar/scripts/avatar.cjs verify` to check the approved turn and its exposure list.

After a full right and left turn, Aayush faces forward. Once the page stays quiet for 5.5 seconds, he summons the guitar, fits the capo and plays the Basanta instrumental while watching the fretboard. After the guitar disappears, Aayush makes the hand sign and vanishes in smoke. He sprints in from screen left, catches the pass from the right and plays on open ground. After the spin, he teleports onto the podium with the ball, takes a three-pointer and returns to his idle turns. The left side stays clear of placeholder text and links. A late tap joins the guitar audio in progress. Escape, changing themes or hiding the tab stops the sequence.

Run `node assets/avatar/basanta/web.cjs --check` to verify both sets of drawings, their shared standing pose and the approved mix. The [performance guide](assets/avatar/basanta/performance/WORKFLOW.md) covers the current takes. The [Take 06 player](assets/avatar/basanta/WORKFLOW.md) remains a separate study of the guitar technique.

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
npm run avatar:check
npx tsc --noEmit
npm run build
```

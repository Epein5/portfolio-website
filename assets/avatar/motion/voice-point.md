# Voice Point 01

The built-in image generation tool made a single complete transparent drawing for microphone access. The private take in Aayush-Avatar/Voice-Point-01 preserves the original point.png, the character references and turn. The live [lossless WebP](../../../public/avatar/02/point.webp) is an intact export via Sharp. This take is separate from the approved turn sequence and gallery.

## Inputs in order

1. Drawn-Turn-02/cels/01.png
2. Avatar-v10-Run/preview/02-original.png

## Prompt

One transparent portrait production cel, a complete full body drawing. Edit target #1, the existing complete Aayush drawing. #2 is for identity and color only. Preserve exact front view camera, young adult face, thin moustache and goatee, dark wavy hair, relaxed mouth, same slender proportions, taupe short sleeve button shirt untucked with subtle beige pinstripes, charcoal loose trousers, cream sneakers, black watch on his own left wrist. Match target #1 precisely especially both legs, shoes and shoulder width. Single change: raise his bare right arm on viewer LEFT, elbow bent at chest height, index finger extended unmistakably pointing UP and very slightly toward the upper left, fingertip just above hair height. Thumb naturally relaxed, other three fingers folded. His eyes glance up at the fingertip with a subtle encouraging expression. Opposite arm stays down with watch. Keep anatomy and hand size natural. Both shoes fully visible and feet planted just like reference, keep the entire figure including fingertip in frame with breathing room. Preserve the 2D hand inked clean anime cel shading and line weights. No background, props, UI, shadows on ground, arrows, borders, grid, lettering, glow, podium or crop.

## Timing

Start and end on the existing front pose. Cut to the held pointing drawing while microphone permission is pending or blocked. Return to front on grant, dismissal or cancellation. The raised hand is on screen left. The watch stays on Aayush’s left wrist. Register the whole 971 × 1620 drawing by the shoes, centered at x 454, baseline y 1550. Keep the 60 fps arrival, idle turns, guitar and basketball frame packs unchanged.

## Preview and checks

In the [local preview](http://127.0.0.1:3001/?intro=1), activate Speak with microphone access blocked. The pointing pose appears immediately on denial or after 700 ms of waiting for a browser decision. A separate test copy with simulated permissions verified the pose at desktop and 390 × 844 phone widths, the retry into listening and returning to the original standing pose. Hardware permission dialogs depend on the browser.

Run `node .agents/skills/aayush-avatar/scripts/avatar.cjs verify` and `node assets/avatar/motion/pack.mjs --check` to validate the source turn and the reviewed web sequence.

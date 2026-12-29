# Voice Acting 01

[Speech sheet](../../../public/avatar/02/speech.webp) · [Reaction sheet](../../../public/avatar/02/reaction.webp) · [Playback](../../../src/lib/voice/acting.ts) · [Dialogue and intent](../../../src/lib/portfolio-voice.ts)

The built-in image generation tool created four transparent sheets of four complete drawings each. The private take in `Aayush-Avatar/Voice-Acting-01` keeps the originals, input references, prompt records, export scripts and recorded reply. All 16 drawings were selected. The existing entrance, turn, guitar and basketball packs and private gallery remain unchanged.

## Drawings and timing

The four columns of each speech row are rest, narrow, open and rounded. Every cell is 384 × 887 with the shoes aligned near y 881. The watch stays on Aayush’s left wrist. His right hand makes the gesture on screen left. Draw just one complete figure at a time.

Voice Acting 02 keeps the original standing or pointing drawing visible during speech. On a held gesture, the base always comes from reaction cell 0. Only the small area under the moustache repaints from the speaking drawings. At rest that area clears back to the original drawing. The podium pauses its idle float while the avatar speaks. The hand uses the same drawings and timings as before, with no interpolation.

| File | Row | Source drawings in display order, numbered from 1 |
| --- | --- | --- |
| speech.webp | 1 | dialogue 1–4 |
| reaction.webp | 1 | retort 1–4 |
| reaction.webp | 2 | inbetween 1, comeback 1, inbetween 2, comeback 2 |
| reaction.webp | 3 | inbetween 3, comeback 3, comeback 4, inbetween 4 |

Start the lift when the voice response finishes loading, so a slow response cannot use up the gesture during synthesis. The caption still appears early. At 24 fps, play zero-based reaction sheet cells 4, 5, 6, 7, 8 and 9. Start the sound four ticks after decoding, then use the raised-hand speech row. Begin lowering on two quiet ticks between ticks 20 and 40 of speech, defaulting to tick 30. Move the release up for short clips. Play cells 9, 8, 7, 10, 5 and 11 before returning to the normal speech row. A caption-only reaction uses a fixed hold with the release at tick 38.

Web Audio supplies the playback clock. The player measures energy and brightness in short windows of the decoded Fish Audio clip. The louder of two adjacent voiced frames supplies the pose for both. Pauses close the lips immediately. If the device reports a stale output timestamp, use the audio context clock adjusted for output latency. This approximates articulation without phoneme time codes. Reduced motion keeps a single reaction pose and skips lip animation.

## Checks

A recorded direct insult about programming and guitar cued the gesture. A profane compliment, an insult quoted by someone else and a blunt mobile layout complaint left it off. The first attempt misread the complaint. The current prompt asks Gemini to identify the target before replying and provide the exact clause for personal attacks. The server checks the words in that clause against the latest transcript, allowing differences in punctuation. Ambiguous speech or sarcasm can still be misclassified.

Desktop and 390 × 844 browser checks used a recorded Gemini response and its Fish Audio clip with simulated microphone input. Turning Speak off during the lift and pressing Escape during speech restored the idle pose. A follow-up playback check in a local Next.js copy added a 2.55 second delay before a recorded Fish Audio reply. All four mouth poses appeared with and without the hobby board. The hand finished lowering about 1.44 seconds into playback. Both tests used simulated visitor input.

Run `npm run test:voice` for the intent, transport, gesture and audio tests. Use `node .agents/skills/aayush-avatar/scripts/avatar.cjs verify` and `node assets/avatar/motion/pack.mjs --check` to verify the preserved motion.

## Generation prompts

The input paths below are relative to the private take. `raw/held.png` is the third whole drawing from `raw/comeback.png` cropped at x 892, y 0, width 384 and height 887.

### dialogue.png

1. `Drawn-Turn-02/cels/01.png`
2. `Avatar-v10-Run/art/angles.png`

```text
Create one transparent high-resolution animation production sprite strip in landscape format sized to fit FOUR whole, nearly identical complete standing drawings side by side, in one horizontal row. Edit #1 (the exact target cel); use #2 only for likeness and palette. Use four identical copies of the FIRST reference figure looking directly into camera. Every drawing MUST be the same front view, exact original pose from #1, direct calm eyes, both relaxed arms hanging at sides, full length from top curl to the bottom of both soles. Only lips change. It is a mouth chart for animating a quiet conversational young adult male, not an angle study. Preserve identical linework across all four copies, faces perfectly aligned, including his hair volume and curl shapes, long tapered chin, dark thin moustache, short goatee, eyelids, eyebrows, nose, original matte brown skin, warm taupe pinstripe short sleeve untucked camp shirt, exact same buttons and cast shadows, creases in the same wide dark trousers, relaxed fingers at both sides, black watch on the viewer's right, grey cream sneakers. Original lean adult proportions. His face is engaged but understated, relaxed and deadpan with level chin.
Mouth variants from left to right, make each difference absolutely unambiguous. 1. Lips together and level, mouth fully CLOSED like source. 2. Jaw slightly lowered, lips separated in a horizontal speaking shape with just a small glimpse of white upper teeth and narrow dark gap for "eh". 3. Clearly OPEN, relaxed vertical "ah" speaking mouth with dark interior, slim upper tooth ridge and slight warm tongue, jaw slightly dropped. 4. Lips rounded in a small but clearly open dark round "oh" shape. Keep the moustache, chin beard, and expression identical on every drawing; no smile, no tilted head, no caricature, no shouting.
The four silhouettes are evenly spaced with equal centers, eye lines and shoe baseline, same scale, no overlap, clear empty transparent gutters between and a small clear margin above the hair and below the shoes. Use maximum height. Match every detail of the original Japanese anime 2D cel rendering with crisp tiny dark brown lines, layered hair, no tonal or pose drift between adjacent drawings. Transparent background alpha throughout, no floor or shadows, no text, no labels, no symbols or borders. Only four complete front view drawings.
```

### comeback.png

1. `Drawn-Turn-02/cels/01.png`
2. `Avatar-v10-Run/art/angles.png`

```text
Create ONE transparent animation production sprite sheet. Landscape layout, exactly four successive whole-body drawings of THIS character from head to toe, four equal columns in one row. Drawings for a single short sarcastic reaction to being insulted. Target #1 is the standing pose. Reference #2 for identity and color. He always looks straight at the camera, level chin, lips closed, unbothered, very dry, one slightly raised eyebrow. Only his own RIGHT arm (viewer LEFT, bare wrist) moves. The other arm just hangs relaxed on viewer RIGHT with the black watch, fixed in all 4 frames.
From left to right: 1) Just beginning to raise his right forearm, elbow bending, loosely closed hand in front of his belt on viewer left. 2) Raising the closed fist to his upper chest, near the collarbone, elbow down bent close to the torso. Show back of knuckles to the viewer. 3) Full payoff, he FLIPS THE BIRD, flipping off the viewer. Raise the bare right fist next to his shoulder with knuckles facing outward toward us and only the MIDDLE FINGER extended vertically, plainly visible, held at collarbone height. The two knuckles of the folded ring and pinky fingers on one side, index curled down on the other, thumb tucked. It must read as a clear middle finger, NEVER a pointing index finger. Keep the hand a natural size. 4) Same gesture ending, bent arm dropping toward the ribs, the raised middle finger curling down into a loose fist. Never cross the face. Accurate anatomy in every panel, full arm attached including elbow, fist and all fingers.
All four drawings are otherwise identical copies of the first reference. All face forward with the same camera and lighting, body, feet, left arm, hair and eyes strictly registered, head and shoes all at same height. Keep the exact face, warm skin, compact thin moustache, short goatee, wavy black hair, brown eyes, angular jaw, lean adult body proportions, taupe fine striped short sleeve camp collar untucked shirt with small light buttons, loose black trousers, grey cream trainers, soft cel shadows and clean hand inked Japanese anime linework. Small margins above hair and below shoes, transparent gutters. No ground shadow, motion lines, labels, text, background, emojis, symbols, additional figures or props. No cropping, no additional hands. Real alpha.
```

### retort.png

1. `raw/held.png`
2. `raw/dialogue.png`

```text
Draw one wide, transparent production animation strip for a talking pose. Match the exact layout and 4 different mouth shapes of image #2. ALL FOUR drawings MUST be precisely the COMPLETE SAME gesture, clothing and identical body of image #1, each with the same hand shape and exact raised middle finger flipping off the viewer at the same location (his bare right arm on the viewer left, other arm hanging straight down with black watch, same elbow and hand size). Image #1 is the master cel, simply repeat #1 FOUR times with meticulous continuity. Change ONLY the mouth. Frame one full length body like image 1 with closed mouth, frame two same full body with a slightly open narrow "eh" mouth and hint of teeth, frame three same full body with open, dark "ah" speaking mouth partially showing an upper white ridge and slight tongue. Frame four same full body with a rounded, smaller but obvious dark open “oh”. The exact same serious amused deadpan gaze straight at us in each. Preserve his thin moustache, goatee, tan complexion, sharp facial structure, silhouette and every hair curl, collar fold, button, taupe and brown tones, dark loose trousers, beige shoes, pose, identical height, scale, feet, lighting and precise fine angular Japanese anime linework from image #1. No smile, no exaggeration. Each lifting arm is fully continuous from elbow to the folded knuckles with one clear central raised middle finger, same size and position in all 4 frames as in image #1. Four equal-sized evenly spaced complete whole figures side by side from hair to sneakers, soles perfectly registered on the same line, each occupying 97% of the image height. Transparent background. Leave clear margins and gutters around each, no cast shadow, no words, no letters or framing.
```

### inbetween.png

1. `raw/comeback.png`
2. `Drawn-Turn-02/cels/01.png`
3. `Avatar-v10-Run/art/angles.png`

```text
Create an animation in-between sheet for these complete adult male character references in the precise style, scale and layout of sheet #1. Transparent wide canvas. Four evenly spaced head-to-toe full-length illustrations of Aayush in a single row. All drawings have identical eyes, expression, closed mouth, head facing exactly forward and body from sheet #1, aligned, just novel in-between poses of HIS RIGHT ARM (the bare arm, viewer LEFT). The other arm with black watch hangs DOWN at his side always. Follow the camera, matte skin, fine tapered hand-inked dark Japanese anime linework, gentle shadows, dark curls, thin moustache, short goatee, jaw, pinstriped untucked short-sleeve camp shirt, buttons, all folds in the dark loose trousers, grey-cream sneakers. No change to his height, still face, level gaze or standing position.
All four hand positions are different. Draw ONLY these new in-between poses:
1. Between the straight resting arm (#2) and the FIRST panel of #1. His bare hand hangs by his thigh, the elbow just starting to bend, fingers loosely curling at hip level just below his shirt bottom edge.
2. Halfway up toward the chest. The forearm arcs diagonally over his upper abdomen, hand moving up, knuckles facing us in a loose fist at the THIRD shirt button down from the top. Keep his bare elbow down close to his side.
3. Between the SECOND and THIRD panel of #1. Like the third panel, knuckles facing us by his clavicle, but with ONE HALF UNFURLED crooked middle finger and other fingers stay closed. The middle finger is only half way up.
4. A loose relaxed hand releasing from a fist while lowering his forearm past the waist, fingertips hanging near the trouser pocket.
Preserve all 5 fingers on each hand and natural proportions. Every pose is a single intact drawing, uninterrupted shoulder to fingers, same hair height and shoe bottoms, noses spaced evenly from left to right, all in frame. Clearly visible transparent gutters and small margins above heads and below soles. No floor, no shadows on ground, no letters, text, labels, outlines around panels, or speed lines.
```

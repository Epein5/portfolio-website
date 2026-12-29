# Teleport hand sign and streaks

The [opening hand sign](../basanta/performance/basketball.tsv#L2-L28) uses four intact drawings, all before the smoke or ball appears. The standalone files in [public/avatar/02](../../../public/avatar/02/) let navigation play the gesture without fetching the full performance.

| File | 48 Hz pose | Sheet top left | Size | 60 Hz start tick |
| --- | ---: | --- | --- | ---: |
| sign-0.webp | 0 | 909, 420 | 297 × 873 | 0 |
| sign-1.webp | 3 | 912, 420 | 294 × 873 | 4 |
| sign-2.webp | 6 | 925, 420 | 280 × 873 | 8 |
| sign-3.webp | 9 | 934, 420 | 272 × 873 | 11 |

For navigation, hold each drawing until the next cue. Keep the final sign through tick 24, then show the streaks. On the 887 × 1774 portrait canvas, use scale `s = 1800 / 887`. Place each drawing at `(431 + (x - 1060) * s, -20 + (y - 408) * s)` with both image dimensions multiplied by `s`. This keeps the shoes still as the drawing changes width.

[teleport.webp](../../../public/avatar/02/teleport.webp) is the original transparent WebP from [basketball pose 355](../basanta/performance/basketball.tsv#L357). This is the lines-only frame between the departure and arrival drawings. The 48 Hz pack stores it at entry 166. The [60 Hz take](WORKFLOW.md) reuses it at local tick 444.

The 1139 × 783 image starts at (396, 512) on the 2400 × 1350 source sheet. Relative to the sheet origin (1060, 408), its top left is (−664, +104). For a standalone flash, align the bottom edge to the shoe line, center the image horizontally on the jump, and preserve its aspect ratio. The original basketball scene uses the moving camera in [draw.ts](../../../src/lib/entrance/draw.ts).

For chapter changes, expose the same speed lines at departure, halfway and arrival for 3, 3 and 4 ticks respectively. The filmstrip uses graphite with a red accent on this lines-only cel. The original file, the hand sign artwork and the basketball playback retain their original colors. A voice reply can use the short lines-only transfer to avoid interrupting the mouth drawings. Reduced motion keeps the avatar at the original anchor.

For a glance toward the moving red pin, use the first 16 exposures after the front hold in `public/avatar/02/motion60/turn.bin`. At 60 Hz, ticks 297–312 face screen right and 1017–1032 face screen left. Hold the last exposure while the marker stays on that side. Trace the exposures back to front when the visitor releases the film or changes direction. Within 0.48 portrait widths of center the pose stays forward. The idle loop itself retains the full 1,440 ticks. No pose is mirrored or altered.

On the first idle turn the player draws the front portrait immediately, then waits 2.8 seconds before requesting the turn pack. Pulling the pin can request it sooner. The first moving drawing remains at slot 297. A late download extends only the opening hold. With data saver enabled the portrait stays on its original mark and no turn or hand sign is fetched.

The small glint beside the watch is a page annotation. Tapping the character holds the original front portrait while the Kathmandu time is visible. The idle player then resumes. This uses the same shoe registration as the full turn.

The HEX sleeve replays the approved guitar take from the first of its 4,280 exposures at 60 Hz, with the existing guitar.mp3. It uses the same motion60/guitar.bin and guitar.bin as idle playback. The standing mark and the performance read the same snapped left edge, even on a resize. In Hobbies the mark reserves 0.91 portrait widths to the right for the neck, including the widest drawing at 0.8992. The take ends on its own without starting the basketball sequence. No source images, timing or audio changed.

Run from the repository root. Extraction copies the indexed bytes directly. The default check verifies the approved source digests and compares the files byte for byte.

```sh
node assets/avatar/motion/teleport.mjs --extract
node assets/avatar/motion/teleport.mjs --check
```

## 80 kg note

The goal frame reuses the currently displayed whole drawing from the approved
turn or standing hold. No new cel, cut or change of scale is involved. At rest
the pencil tick sits 8 CSS pixels below the shoe line. A tap on the note, or
arrival at this frame after the jump, can tension the thread under both shoes.

The thread and actor layer share one vertical offset. It reaches −6 px at
180 ms and +4.5 px at 390 ms. After an 80 ms hold, the line springs back to
its original registration by 1020 ms. The fixed film and pencil tick stay
put. Leaving the frame clears the offset. Reduced motion shows the written
result on request without the movement. This cue has no soundtrack.

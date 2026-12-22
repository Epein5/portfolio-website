# Aayush 02 · Basanta · Take 06

Use **Hands** to inspect both wrists. Pick one of the seven hammer-ons to watch at half speed and **See contact** to pause on the landing. **Fingers** shows the shape relative to the capo. **Frets** shows the physical fret numbers. **Slap & return** starts before the first muted beat. The external lesson link follows the passage and opens on request.

## References and decisions

The reference for technique is [bibekac’s Basanta guitar lesson](https://www.youtube.com/watch?v=im9nsQ4gKeg). The lesson and [a second chord chart](https://www.mye-guitar.com/song/basanta) put the capo across all six strings at **physical fret 2**. In tab, 0 means open against the capo, 2 means physical fret 4, 3 means 5, and 4 means 6. The diagram’s dashed M shows a resting middle finger on the low E when only the inner strings sound. The artist’s metallic grey HEX W300 remains the instrument throughout.

| Passage in the lesson | What to follow in the drawings |
| --- | --- |
| [1:21 to 1:40](https://www.youtube.com/watch?v=im9nsQ4gKeg&t=81s) | Anchor the ring finger on B3 and the middle finger on A3. Move the little finger from D4 off the neck as the index takes D2 for Cadd9. |
| [3:00](https://www.youtube.com/watch?v=im9nsQ4gKeg&t=180s) | Pluck open D, then tap D2 with the index. Keep the other fingers in place. |
| [3:06](https://www.youtube.com/watch?v=im9nsQ4gKeg&t=186s) | Let open A sound. The index taps A2 while the middle reaches toward the low E. |
| [3:31](https://www.youtube.com/watch?v=im9nsQ4gKeg&t=211s) | Keep A2 down until the middle finger lands on A3. |
| [4:57](https://www.youtube.com/watch?v=im9nsQ4gKeg&t=297s) | Down, up, slap, up. Keep the pinky extended into the return, release as the pick clears G, then land D2 on Cadd9. |
| [5:19](https://www.youtube.com/watch?v=im9nsQ4gKeg&t=319s) | Repeat the open A tap with the index during strumming. |

The lesson supplies finger choices. The 109 attack markers and 236 pitched notes follow the supplied performance. A single MP3 cannot establish which finger was used or exactly when it left the string. The open D on each return is an interpretation of the recording. The four release drawings follow the return contacts by one frame. The fret guide gives the intended positions. The full-body artwork has a small fingerboard with overlapping fingertips and some variation in fret spacing between drawings.

## How to reproduce the sequence

1. Match the [approved five views](keys/five.png) and check the original photo privately for the long jaw, brows, nose, relaxed closed lips and short goatee. Keep the black watch on his left wrist. Trace adjacent poses at full length, with each hand and sleeve drawn together. Keep the fingers slim and the palms smaller than the face. Draw the capo two fret spaces from the nut.
2. Keep the source sheets unchanged. See [prompts and selection](PROMPTS.md). The built-in image generator supplied full-body drawings. No model, body rig, interpolated limbs or frame blending enters the sequence. The BC through BG studies explored hand shapes. Reject the overextended finger, nearly static tap and low pick. Use the successful grip and lift studies to guide the finished drawings.
3. Use [contacts.cjs](contacts.cjs) for whole-figure reference sheets. BH and BJ cover the Cadd9 stroke and follow-through. BI, BK and BM cover the bass grip and reversals. BL shows the lifted, approaching and landed index. BN and BO keep the pinky reach through the stroke. BP changes the bass note. BQ releases the pinky, damps the strings and lifts the chin. All 30 drawings across BH through BQ are in the cut.
4. Use [measure.cjs](measure.cjs) to locate the silhouettes and [pack.cjs](pack.cjs) to cut and register each intact figure uniformly. Check the planted feet, face, watch, pickups and neck. [cable.cjs](cable.cjs) places a saved cable drawing behind the guitar. Verify the plug and left edge. The amp stays out of view.
5. Preserve [the previous cue sheet](take05.json). [time.cjs](time.cjs) substitutes the whole drawings, records which fingers stay down, and sets the return at frames 807, 897, 1154 and 1241. The player counts from 1. This document and the [score](score.tsv) count from 0. Keep the seven landings below. Never add a second pick during a hammer-on.
6. Play the 137 distinct drawings over 1,580 exposures at 24 fps. The performance has 613 consecutive drawing holds. The lift, vortex and return to the original front pose retain their timing. Review the [hands](checks/hammers.png), [slap returns](checks/returns.png), [expressions](checks/playing-faces.png) and [drawing order](exposure.tsv) before accepting a take.

| Tap | Source seconds | Frame | String and tab | Landing finger | Physical fret |
| --- | ---: | ---: | --- | --- | ---: |
| 1 | 11.216 | 388 | A 2h3 | Middle | 5 |
| 2 | 20.357 | 607 | D 0h2 | Index | 4 |
| 3 | 23.164 | 675 | A 0h2 | Index | 4 |
| 4 | 35.136 | 962 | A 0h2 | Index | 4 |
| 5 | 38.672 | 1047 | A 0h2 | Index | 4 |
| 6 | 49.468 | 1306 | A 0h2 | Index | 4 |
| 7 | 53.012 | 1391 | A 0h2 | Index | 4 |

## Sound and ending

Match the first attack at 0.434 seconds in the local MP3 to film time 5.375. Apply the 4.941-second offset and fade to zero at source time 55.434, before the vocals. The last upstroke is frame 1446. Hold BQ2 for 60 frames from 1449. At 1509 the picking hand drops. At 1521 the watch hand alone supports the neck for 11 frames. Begin the vortex and release sound at 1532. Return to the approved front at 1563.

The [sync check](checks/sync.tsv) compares every marker against its nearest 24 fps frame. The maximum error is 20.33 ms. The [hand check](checks/hammer.tsv) measures motion in the picking-hand area and checks that the fretting area changes. The largest measured shift of the picking hand during a tap is 0.52 px. These checks test registration and timing. Finger anatomy still needs visual review. The [pitch check](checks/tones.tsv) compares the recorded bass notes around each tap. [Audio verification](checks/audio-report.txt) checks the private mix against the source, the silence after the final chord and the release effects.

## Light portfolio

The website uses the approved Take 06 drawings. The three entrance studies were reviewed separately. Only **Kick the A** is on the light portfolio. The handwritten cue points to the same SVG point as the shoe. The first 500 ms of writing lead into a three-second countdown. A tap, Enter or Space starts the kick with sound. Without input, the entrance advances silently. A later light-side tap joins the sound at the current offset. The site has no replay controls.

1. Preserve the five-second rests and all drawings in the right → front → left → front cycle. At the final front drawing, wait 5.5 seconds from the later of that return and the last activity. Pointer, keyboard and wheel activity reset the quiet interval.
2. During the turns, fetch the compressed guitar drawings. The first play uses the idle front at the same scale. The cable, seal, guitar and vortex are already in the full drawings. On wider screens the leftmost column of the straight cable continues to the edge. The canvas and podium float together. Preserve the 1,580 exposures and the original hand timing.
3. The one-time performance returns to idle. Escape, leaving the light theme, hiding the document or enabling reduced motion cancels playback. Release the decoded images and sound. Keep the contact links and theme switch available.
4. To rebuild the web drawings after the source steps below, run `node web.cjs` from this directory. Each transparent PNG is trimmed to its nonempty bounds and compressed at its original pixel scale. The file starts with a four-byte little-endian header length, a JSON exposure list and placement table, then 137 WebPs. The browser decodes half a second ahead. Run `node web.cjs --check` on a clean checkout to decode every image and compare all frames with `exposure.tsv`.
5. The public web mix contains the **55-second instrumental edit** with the summon and exit sounds. Keep the original source, vocals, working PCM and private movies outside Git. The public file runs 65.83 seconds including the effects and pause. To reproduce it from the matching local source, run the following from this directory.

```sh
node audio/mix.cjs
ffmpeg -f f32le -ar 48000 -ac 2 -i audio/mix.f32 -map_metadata -1 \
  -c:a libmp3lame -b:a 192k -metadata title="Basanta (instrumental intro) — Aayush 02" \
  -metadata artist="JPT Rockerz" ../../../public/avatar/02/guitar.mp3
```

Check [the entrance](http://127.0.0.1:3000/?intro=1) with and without a tap. Check that the cable clears the contact links in landscape and the avatar keeps both shoes on the podium on a phone. For the integrated take, the recorded pause was silent from 60.405 s to 63.8 s. The browser started the summon 5.56 seconds after a test pointer movement at center. Browser scheduling and network speed can add a small delay.

## Play or export the review film

Run `node assets/avatar/basanta/preview.cjs` from the repository root. Open [the local player](http://127.0.0.1:4192/). Set `PORT` if that port is already occupied. The [review film](Preview.mp4) has the two effects with silence during the music. Select **Add audio** to audition a local copy of the recording. The full MP3 and personal photo stay outside Git. A file named `basantaa.mp3` uses the marked 0.434-second offset. Other files use an estimated first note that you can adjust. The player never fetches the lesson as audio.

For an art rebuild, install the root dependencies with `npm ci` and have FFmpeg with libx264 and AAC available. The scripts accept an explicit FFmpeg executable in `FF`. Run the following in a working copy.

```sh
cd assets/avatar/basanta
bash review.sh
node preview.cjs
```

The [review check](checks/review.txt) verifies that the encoded frames match the selected drawings and that no song audio is present. For a private mix, place the matching recording at `audio/basantaa.mp3` and run `bash rebuild.sh --art` with zip installed. This writes the private full film, half-speed study, ending and offline ZIP, then checks sync and the audio. Run `bash review.sh` again before committing. Only the effects film belongs in the public tree.

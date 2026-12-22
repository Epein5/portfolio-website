#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node verify.cjs | tee checks/verify.txt
node audio/verify.cjs | tee checks/audio-report.txt
zip -q -X -FS Basanta-player.zip index.html timeline.js cards/BN1.png Aayush-Basanta.mp4 Basanta-guitar.m4a preview.cjs
shasum -a 256 props/*.png props/*.txt props/locations.json cable.cjs index.html preview.cjs timeline.js Guitar-vortex.mp4 Ink-summon.mp4 Aayush-Basanta.mp4 Basanta-guitar.m4a Basanta-player.zip raw/*.png raw/*.txt keys/*.png cels/*.png timeline.json audio/events.json audio/mix.cjs audio/verify.cjs audio/attacks.tsv audio/basantaa.mp3 audio/*-effects.wav take05.json review.cjs pack.cjs catalog.cjs measure.cjs passages.cjs Hammer-ons.mp4 time.cjs verify.cjs package.sh rebuild.sh > SHA256SUMS

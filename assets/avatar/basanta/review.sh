#!/usr/bin/env bash
# Export full drawings with the summon and release effects only.
set -euo pipefail
cd "$(dirname "$0")"
export FF="${FF:-ffmpeg}"
mkdir -p checks
node measure.cjs >checks/bounds.log
node pack.cjs
node contacts.cjs
node time.cjs
node cable.cjs
node catalog.cjs
node face-compare.cjs
node registration.cjs >checks/registration.txt
node review.cjs hammers 'AQ1 AQ2 AQ3 BA1 BA2 BA3 BL1 BL2 BL3' 3 hands .90
node review.cjs returns 'BN2 BN3 BO2 AY1 AY2 AY3 BO3 BO2 BN3 BN2 BQ1 BO1 AI2 BJ1 BH1 BH2' 4 hands .78
# Append silence to the first effect until the exact frame of the second.
samples=$(node -p "const t=require('./timeline.json');t.smoke*48000/t.fps")
node pipe.cjs | "$FF" -v error -y -f image2pipe -framerate 24 -c:v png -i pipe:0 \
  -i audio/summon-effects.wav -i audio/exit-effects.wav \
  -filter_complex "[1:a]apad=whole_len=${samples}[head];[head][2:a]concat=n=2:v=0:a=1[sound]" \
  -map 0:v:0 -map '[sound]' -c:v libx264 -crf 13 -preset fast -pix_fmt yuv420p \
  -vf "scale=out_color_matrix=bt709:out_range=tv,setsar=1" -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
  -g 24 -c:a aac -b:a 224k -movflags +faststart -shortest checks/review.mp4
node verify.cjs --review | tee checks/review.txt
mv checks/review.mp4 Preview.mp4

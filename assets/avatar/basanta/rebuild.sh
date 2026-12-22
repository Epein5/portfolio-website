#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${FF:=ffmpeg}"
export FF
mkdir -p checks
if [[ ! -f audio/basantaa.mp3 ]]; then
  echo "Full mix needs the local audio/basantaa.mp3. For a drawing review run bash review.sh." >&2
  exit 1
fi
if [[ "${1:-}" == "--art" ]]; then
  node measure.cjs > checks/bounds.log
  node pack.cjs
  node contacts.cjs
fi
node time.cjs --mix
if [[ "${1:-}" == "--art" ]]; then
  node cable.cjs
  node grid.cjs '' 9 214 sheet
  node grid.cjs 'palm AB1 AG1 AB2 AG2 AB3 AG3 AB4 G1 AG4 G2 G3' 4 263 ink
  node review.cjs ending 'BK2 BK1 AY1 BQ2 AX1 AU2 AN1 AU3 AN2 AN3 AX2 AO1 AX3 AS1 AS2 AS3 AO2 AT1 AZ1 AZ2 AZ3 AT2 AT3 AO3 AD1 AM1 AM2 AL1 AF2 AD2 AM3 AF3 AD3 AL2 AL3 idle' 6 exit .22
  node review.cjs plug6 'K2 AQ1 AQ3 AR3 BL3 AV1 AW2 AY1 BQ2 AX1 AN2 AN3 AO1 AX3 AS1 AS2' 4 jack
  node review.cjs hammers 'AQ1 AQ2 AQ3 BA1 BA2 BA3 BL1 BL2 BL3' 3 hands .90
  node review.cjs picked 'AV1 AV2 AV3 AW1 AW2 AW3 AY1 AY2 AY3 BQ2 AU2 AU3' 3 hands .83
  node review.cjs plugsAdj 'BQ2 AX1 AU2 AN1 AU3 AN2 AN3 AX2 AO1 AX3 AS1 AS2' 4 jack
  node review.cjs fingerCheck 'AQ1 AQ2 AQ3 BA1 BA2 BA3 BL1 BL2 BL3' 3 fret 1.8
  node review.cjs returns 'BN2 BN3 BO2 AY1 AY2 AY3 BO3 BO2 BN3 BN2 BQ1 BO1 AI2 BJ1 BH1 BH2' 4 hands .78
  node face-compare.cjs
  node registration.cjs >checks/registration.txt
fi
node audio/mix.cjs
"$FF" -v error -y -f f32le -ar 48000 -ac 2 -i audio/mix.f32 -c:a pcm_s24le audio/summon.wav
"$FF" -v error -y -f f32le -ar 48000 -ac 2 -i audio/intro.f32 -c:a aac -b:a 224k -metadata title="Basanta · Instrumental intro" -metadata artist="JPT Rockerz" -movflags +faststart Basanta-guitar.m4a
node pipe.cjs | "$FF" -hide_banner -v warning -y -f image2pipe -framerate 24 -c:v png -i pipe:0 -i audio/summon.wav -c:v libx264 -crf 13 -preset fast -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv,setsar=1" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -g 24 -c:a aac -b:a 224k -movflags +faststart -shortest Aayush-Basanta.mp4 2>checks/encode.log
"$FF" -hide_banner -i Aayush-Basanta.mp4 -f null - 2>checks/decode.log
last_chord=$(node -p "const t=require('./timeline.json');(t.musicEnd-72)/t.fps")
"$FF" -v error -y -ss "$last_chord" -i Aayush-Basanta.mp4 -c:v libx264 -crf 13 -pix_fmt yuv420p -c:a aac -b:a 224k -movflags +faststart Guitar-vortex.mp4
"$FF" -v error -y -i Aayush-Basanta.mp4 -t 6.8 -af 'afade=t=out:st=6.42:d=0.38' -c:v copy -c:a aac -b:a 224k -movflags +faststart Ink-summon.mp4
node passages.cjs
"$FF" -v error -y -i Aayush-Basanta.mp4 -i audio/summon.wav -filter_complex "$(cat checks/hammer.ffgraph)" -map '[v]' -map '[a]' -r 12 -c:v libx264 -crf 11 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart Hammer-ons.mp4
node catalog.cjs
bash package.sh

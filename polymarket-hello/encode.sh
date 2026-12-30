#!/bin/sh
# ./encode.sh <film> <framesDir> <audio.wav>
mkdir -p out
ffmpeg -y -v error -framerate 60 -i "$2/%05d.jpg" -i "$3" -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 15 -profile:v high -g 60 -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 256k -movflags +faststart "out/polymarket-$1.mp4"

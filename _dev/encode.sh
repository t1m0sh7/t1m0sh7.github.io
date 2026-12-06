#!/bin/bash
FF=/c/projects/job/visual/demo/node_modules/ffmpeg-static/ffmpeg.exe
J=/c/projects/job/assets/demo
O=/c/projects/portfolio-site/assets/video
enc() { # src dst crf
  "$FF" -y -v error -i "$1" -map 0:v:0 -an -map_metadata -1 -map_chapters -1 -vf "scale=-2:720:flags=lanczos,fps=30" -c:v libx264 -preset slow -crf $3 -pix_fmt yuv420p -profile:v high -tune stillimage -movflags +faststart -metadata title= -metadata encoder= -fflags +bitexact -flags:v +bitexact "$2"
  echo "$2 $(stat -c %s "$2")"
}
enc $J/clinic_system.mp4 $O/clinic-system-ru.mp4 ${CRF:-28} &
enc $J/en/clinic_system_en.mp4 $O/clinic-system-en.mp4 ${CRF:-28} &
enc $J/clinic_bot/clinic_bot_horizontal.mp4 $O/clinic-bot-ru.mp4 ${CRF:-28} &
wait
enc $J/en/clinic_bot_en_horizontal.mp4 $O/clinic-bot-en.mp4 ${CRF:-28} &
enc $J/finance_tracker_v3/finance_tracker_v3_h.mp4 $O/finance-ru.mp4 ${CRF:-28} &
enc $J/en/finance_tracker_v3_en_h.mp4 $O/finance-en.mp4 ${CRF:-28} &
wait
echo DONE

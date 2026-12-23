#!/usr/bin/env bash
# Monta la película de la portada a partir de los clips originales.
#
#   tools/build-film.sh <carpeta-de-clips> <carpeta-de-salida>
#
# La carpeta de clips debe tener un video por toma, con el número de Vecteezy en el nombre
# (sirve tal como se descarga), y kaax.jpg, la foto del robot en el agua.
# Los clips NO se suben al repositorio: la licencia prohíbe redistribuirlos sueltos.
# Los textos no van en el video: están en index.html, sincronizados por assets/js/film.js.
set -euo pipefail
IN=${1:?carpeta de clips}; OUT=${2:?carpeta de salida}
mkdir -p "$OUT"

FADE=0.6
#      id        inicio dur   encuadre horizontal en celular (0 izquierda, 1 derecha)
SHOTS=(
  "5144571   1.0  4.2  0.5"   # mar limpio, Playa del Carmen
  "36370674  0.5  4.2  0.45"  # línea de sargazo en la playa
  "25176491  0.5  6.2  0.35"  # olas cargadas de sargazo
  "25666517  0.2  4.4  0.35"  # sargazo con basura
  "2021647   0.5  4.8  0.5"   # lirio acuático
)
KAAX_DUR=5.0

build() { # ancho alto crf salida
  local w=$1 h=$2 crf=$3 out=$4 inputs=() graph="" i=0 last="" t=0
  local grade="eq=contrast=1.05:saturation=.86:brightness=-.03"
  for s in "${SHOTS[@]}"; do
    read -r id ss dur x <<<"$s"
    local f; f=$(find "$IN" -maxdepth 1 -type f \( -iname "*$id*.mp4" -o -iname "*$id*.mov" \) | head -1)
    [ -n "$f" ] || { echo "Falta el clip $id en $IN" >&2; exit 1; }
    inputs+=(-ss "$ss" -t "$dur" -i "$f")
    graph+="[$i:v]fps=30,scale=$w:$h:force_original_aspect_ratio=increase:flags=lanczos,crop=$w:$h:(iw-ow)*$x:(ih-oh)/2,$grade,setsar=1,format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS[v$i];"
    if [ $i -eq 0 ]; then last="v0"; t=$dur
    else
      graph+="[$last][v$i]xfade=transition=fade:duration=$FADE:offset=$(awk "BEGIN{print $t-$FADE}")[x$i];"
      last="x$i"; t=$(awk "BEGIN{print $t+$dur-$FADE}")
    fi
    i=$((i+1))
  done
  # Kaax: acercamiento lento sobre la foto, encuadrada en el agua y el robot.
  # En vertical el robot sube y la parte baja se funde a negro, donde va el titular.
  local still="$OUT/.kaax-$w.png" crop
  if [ "$h" -gt "$w" ]; then
    crop="crop=iw*.44:iw*.44*1.42:iw*.465:ih-oh,scale=$((w*2)):-2:flags=lanczos,format=gbrp,geq=r='r(X,Y)*clip((H-Y)/(H*.3),0,1)':g='g(X,Y)*clip((H-Y)/(H*.3),0,1)':b='b(X,Y)*clip((H-Y)/(H*.3),0,1)',pad=$((w*2)):$((h*2)):0:0:0x0a0b0b"
  else
    crop="crop=iw*.98:iw*.98*$h/$w:iw*.02:ih-oh,scale=$((w*2)):$((h*2)):flags=lanczos"
  fi
  ffmpeg -v error -y -i "$IN/kaax.jpg" -vf "$crop" -frames:v 1 -update 1 "$still"
  inputs+=(-loop 1 -framerate 30 -t "$KAAX_DUR" -i "$still")
  graph+="[$i:v]zoompan=z='1+.05*on/150':x='(iw-iw/zoom)*.6':y='(ih-ih/zoom)*.4':d=1:s=${w}x$h:fps=30,$grade,setsar=1,format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS[v$i];"
  graph+="[$last][v$i]xfade=transition=fade:duration=$FADE:offset=$(awk "BEGIN{print $t-$FADE}")[out]"
  ffmpeg -v error -y "${inputs[@]}" -filter_complex "$graph" -map "[out]" -an \
    -c:v libx264 -preset slow -crf "$crf" -profile:v high -pix_fmt yuv420p -movflags +faststart "$out"
  rm -f "$still"
  echo "$out  $(du -h "$out" | cut -f1)  $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out") s"
}

build 1600 900 31 "$OUT/intro-desktop.mp4" &
build 720 1280 31 "$OUT/intro-mobile.mp4" &
wait

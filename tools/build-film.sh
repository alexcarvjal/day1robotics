#!/usr/bin/env bash
# Monta la película de la portada a partir de los clips originales.
#
#   tools/build-film.sh <carpeta-de-clips> <carpeta-de-salida>
#
# La carpeta debe tener los cinco clips de Vecteezy y IMG_0194.MOV; se buscan por su número.
# Los clips NO se suben al repositorio: la licencia prohíbe redistribuirlos sueltos y los
# videos propios llevan la ubicación GPS. Aquí se borran todos los metadatos.
# Los textos no van en el video: están en index.html, sincronizados por assets/js/film.js.
# Si cambias duraciones, ajusta data-from, data-to y data-title-at.
set -euo pipefail
IN=${1:?carpeta de clips}; OUT=${2:?carpeta de salida}
mkdir -p "$OUT"
FADE=0.6

# versión: d escritorio, m celular, * ambas · dur: segundos en pantalla · lento: 2 = mitad de velocidad
# x: encuadre horizontal al recortar para celular (0 izquierda, 1 derecha)
#  versión id       inicio dur  lento x
SHOTS=(
  "* 5144571   1.0  4.2  1  0.5"    # mar limpio, Playa del Carmen
  "* 36370674  0.5  4.2  1  0.45"   # línea de sargazo en la playa
  "* 25176491  0.5  5.2  1  0.35"   # olas cargadas de sargazo
  "* 25666517  0.2  4.4  1  0.35"   # sargazo con basura
  "* 2021647   0.5  4.0  1  0.5"    # lirio acuático
  "d 0194     16.2  4.2  1  0"      # Kaax se acerca entre alga flotante
  "m 0194     14.9  4.2  2  0.29"
  "* 0194      3.2  5.4  2  0.6"    # Kaax avanza; encima va el titular
)

build() { # versión ancho alto crf salida
  local v=$1 w=$2 h=$3 crf=$4 out=$5 inputs=() graph="" i=0 last="" t=0
  for s in "${SHOTS[@]}"; do
    read -r only id ss dur slow x <<<"$s"
    [ "$only" = "*" ] || [ "$only" = "$v" ] || continue
    local f; f=$(find "$IN" -maxdepth 1 -type f \( -iname "*$id.mp4" -o -iname "*$id.mov" \) | head -1)
    [ -n "$f" ] || { echo "Falta el clip $id en $IN" >&2; exit 1; }
    inputs+=(-ss "$ss" -t "$(awk "BEGIN{print $dur/$slow+.1}")" -i "$f")
    graph+="[$i:v]setpts=(PTS-STARTPTS)*$slow,fps=30,trim=duration=$dur,scale=$w:$h:force_original_aspect_ratio=increase:flags=lanczos,crop=$w:$h:(iw-ow)*$x:(ih-oh)/2,hqdn3d=3:2:4:4,eq=contrast=1.05:saturation=.88:brightness=-.02,setsar=1,format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS[v$i];"
    if [ $i -eq 0 ]; then last="v0"; t=$dur
    else
      graph+="[$last][v$i]xfade=transition=fade:duration=$FADE:offset=$(awk "BEGIN{print $t-$FADE}")[x$i];"
      last="x$i"; t=$(awk "BEGIN{print $t+$dur-$FADE}")
    fi
    i=$((i+1))
  done
  ffmpeg -v error -y "${inputs[@]}" -filter_complex "${graph%;}" -map "[$last]" -an -map_metadata -1 -fflags +bitexact \
    -c:v libx264 -preset medium -crf "$crf" -profile:v high -pix_fmt yuv420p -movflags +faststart "$out"
  echo "$out  $(du -h "$out" | cut -f1)  $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out") s"
}

build d 1600 900 34 "$OUT/intro-desktop.mp4" &
build m 720 1280 34 "$OUT/intro-mobile.mp4" &
wait

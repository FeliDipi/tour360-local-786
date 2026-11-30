#!/bin/bash
# Compila el recorrido en Docker y lo sube por rsync.
#
#   ./build_provision.sh <nombre> [destino]
#
#   nombre   nombre de la imagen/contenedor y de la carpeta remota (ej: hotel-manizales)
#   destino  destino de rsync (por defecto: tuxdir:/var/www/<nombre>)

set -u

NAME="${1:?Uso: ./build_provision.sh <nombre> [destino]}"
DEST="${2:-tuxdir:/var/www/$NAME}"

docker build -t "$NAME" . --target build && \
docker run --rm -itd --name "$NAME" "$NAME:latest" && \
rm -rf dist && docker cp "$NAME:/app/dist" . && \
rsync -vzr dist "$DEST"
docker stop "$NAME"

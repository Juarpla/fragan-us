# Cómo hacer que tu perfume dure más en verano

Producción en Procedural Film Drawn, vertical 1080 × 1920, 24 fps y 44 segundos. El código incluye la revisión final de las manos.

## Renderizar desde el repositorio

Desde la raíz del repositorio, con Node.js, Python, uv y FFmpeg instalados, y el modelo Ming local descargado con Git LFS:

```sh
mkdir -p media/tmp/perfume-dura-rebuild
cp -R media/productions/perfume-dura-verano/. media/tmp/perfume-dura-rebuild/
npm ci --prefix media/tmp/perfume-dura-rebuild/tools
npm exec --prefix media/tmp/perfume-dura-rebuild/tools -- playwright install chromium
UV_CACHE_DIR="$PWD/media/tmp/perfume-dura-rebuild/uv-cache" \
HF_HOME="$PWD/media/tmp/perfume-dura-rebuild/hf-cache" \
HF_HUB_OFFLINE=1 \
uv run --no-project --with mlx-audio==0.6.8 --with soundfile \
  python .agents/skills/tiktok-fraganus/scripts/narrar.py \
  media/tmp/perfume-dura-rebuild/guion.json
(
  cd media/tmp/perfume-dura-rebuild
  node armar.cjs
  node tools/render.cjs --out exports/imagen-musica.mp4 --crf 23 --preset veryfast
  node mezclar.cjs
)
python3 .agents/skills/tiktok-fraganus/scripts/verificar_duracion.py \
  media/tmp/perfume-dura-rebuild/exports/fraganus-perfume-dura-en-verano.mp4
```

La narración local usa MLX en Apple Silicon. El MP4 publicado está en `media/fraganus-perfume-dura-en-verano.mp4`.

La base de [Procedural Film](https://github.com/kuhnhomeuk-cell/procedural-film) corresponde a la revisión `f594139` y se distribuye bajo la licencia MIT adjunta. Las referencias del guion y de la ilustración figuran en [CREDITS.md](CREDITS.md).

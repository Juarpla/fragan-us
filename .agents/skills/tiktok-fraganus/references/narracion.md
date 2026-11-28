# Narration with Ming

Save a UTF-8 JSON file at `media/tmp/<video>/guion.json` with the narration blocks in order. Each block has a `texto` field and an optional `voz` field (`george`, `ling-zhuoran`, or `ling-yuechuan`).

```json
[
  {"texto": "En la costa, el aire olía a sal."},
  {"texto": "Y el viento se llevó el aroma.", "voz": "ling-zhuoran"}
]
```

From the project root, replace `<video>` with your working directory name and run the command below.

```sh
UV_CACHE_DIR="$PWD/media/tmp/pruebas-voz-ming/uv-cache" \
HF_HOME="$PWD/media/tmp/pruebas-voz-ming/huggingface-cache" \
HF_HUB_OFFLINE=1 \
uv run --no-project --with mlx-audio==0.6.8 --with soundfile \
  python .agents/skills/tiktok-fraganus/scripts/narrar.py \
  media/tmp/<video>/guion.json
```

The script loads the local Ming model on Apple Silicon and writes WAV files to `locucion/` next to the script input. Use `locucion/duraciones.json` to time each block. Divide `muestras` by `frecuencia_hz` for the exact duration in seconds. Use `--idioma` to select a language other than Spanish.

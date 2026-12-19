"""Render a Fraganus picture with either backend and attach a shared audio master."""

import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
OPUSCAR = ROOT / "media/tmp/opuscar-lab/upstream"
WIDTH, HEIGHT, FPS = 1080, 1920, 24


def run(*args, cwd=None, env=None):
    subprocess.run(args, cwd=cwd, check=True, env=env)


def streams(path):
    result = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_streams", "-of", "json", path], text=True,
    )
    return json.loads(result)["streams"]


def duration(stream):
    return int(stream["duration_ts"]) * Fraction(stream["time_base"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path)
    parser.add_argument("--motor", choices=("procedural", "opuscar"), default="opuscar")
    parser.add_argument("--audio", required=True, type=Path, help="Pista maestra de audio")
    parser.add_argument("--salida", required=True, type=Path)
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--frames", nargs=2, type=int, metavar=("FIRST", "END"),
                        help="Rango de fotogramas [FIRST, END). Solo Procedural.")
    args = parser.parse_args()

    project, audio, out = (p.resolve() for p in (args.project, args.audio, args.salida))
    if not project.is_dir() or not audio.is_file():
        parser.error("El proyecto y la pista de audio deben existir.")
    if args.workers < 1 or out.suffix.lower() != ".mp4" or out == audio:
        parser.error("Usa workers ≥ 1 y una ruta de salida MP4 distinta de la pista de audio.")
    options = []
    if args.frames:
        first, end = args.frames
        if args.motor != "procedural" or not 0 <= first < end or end - first > 58 * FPS:
            parser.error("--frames admite un rango válido de Procedural de hasta 58 segundos.")
        options = ["--from", str(first / FPS), "--to", str(end / FPS)]
    audio_stream = next(s for s in streams(audio) if s["codec_type"] == "audio")
    audio_duration = duration(audio_stream)
    if not 0 < audio_duration <= 58:
        raise ValueError("La mezcla debe durar entre 0 y 58 s. Ajusta guion, voz y montaje antes de renderizar.")

    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".render-", dir=out.parent) as temp:
        picture = Path(temp) / "picture.mp4"
        master = Path(temp) / "master.mp4"
        start = time.monotonic()
        if args.motor == "procedural":
            run("node", "tools/render.cjs", "--silent", "--out", str(picture),
                "--workers", str(args.workers), *options, cwd=project)
        else:
            if not (OPUSCAR / "core/render/video.mjs").is_file():
                parser.error("Falta Opuscar. Ejecuta scripts/preparar-opuscar.sh de la habilidad.")
            env = {**os.environ, "PLAYWRIGHT_BROWSERS_PATH": str(OPUSCAR / ".browser")}
            run("node", "core/render/video.mjs", str(project), "--size", f"{WIDTH}x{HEIGHT}",
                "--fps", str(FPS), "--workers", str(args.workers), "--out", str(picture),
                cwd=OPUSCAR, env=env)

        render_seconds = time.monotonic() - start
        video = next(s for s in streams(picture) if s["codec_type"] == "video")
        length = duration(video)
        if ((video["width"], video["height"], Fraction(video["avg_frame_rate"])) != (WIDTH, HEIGHT, FPS)
                or not 0 < length <= 58):
            raise ValueError("El render debe ser vertical 1080×1920 a 24 fps y durar hasta 58 segundos.")
        if abs(audio_duration - length) > Fraction(1, FPS):
            raise ValueError("El audio y el video difieren por más de un fotograma.")

        run("ffmpeg", "-v", "error", "-i", str(picture), "-i", str(audio),
            "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-t", f"{float(length):.9f}", "-movflags", "+faststart", str(master))
        run(sys.executable, str(Path(__file__).with_name("verificar_duracion.py")), str(master))
        master.replace(out)
        print(json.dumps({
            "motor": args.motor, "segundos_render": round(render_seconds, 2),
            "segundos_total": round(time.monotonic() - start, 2), "duracion_clip": float(length),
        }))


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.CalledProcessError, ValueError, KeyError, StopIteration) as error:
        sys.exit(f"Error de render: {error or 'falta una pista de audio o video medible'}")

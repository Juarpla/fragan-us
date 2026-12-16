"""Controles locales de locución, montaje y entrega de un episodio."""
import argparse
import json
import math
import subprocess
import sys
import wave
from array import array
from pathlib import Path

from renderizar import FPS, HEIGHT, WIDTH, streams, duration

FOLLOW = "Síguenos para aprender más... ahora continuemos"
STORE = "Visita nuestra tienda en línea en Fraganus punto link"
FRAME = 1 / FPS


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def narration(folder):
    script = read(folder / "guion.json")
    blocks = read(folder / "locucion/duraciones.json")
    require(len(script) == len(blocks) > 0, "Revisa los bloques de locución.")
    texts = [line["texto"].strip() for line in script]
    require(texts.count(FOLLOW) == 1, "Falta la invitación exacta en un bloque independiente.")
    require(texts[-1].startswith(STORE) and texts[-1][len(STORE):].strip(" .,!:"),
            "Incluye el cierre de tienda y su beneficio en el último bloque.")
    total = 0
    for i, block in enumerate(blocks):
        require(block["texto"] == texts[i] and block["voz"] == script[i].get("voz", "george"),
                f"Regenera la locución del bloque {i + 1}.")
        with wave.open(str(folder / "locucion" / block["archivo"])) as wav:
            require(wav.getnframes() == block["muestras"] > 0 and wav.getframerate() == block["frecuencia_hz"],
                    f"WAV incorrecto en bloque {i + 1}.")
            total += wav.getnframes() / wav.getframerate()
    return total


def timeline(folder):
    plan = read(folder / "timeline.json")
    shots = plan["shots"]
    require(shots and shots[0]["role"] == "opening" and shots[-1]["role"] == "brand",
            "Revisa apertura y cierre.")
    end = 0
    follows = []
    for shot in shots:
        start, length = shot["start"], shot["duration"]
        require(abs(start - end) < 1e-5 and length > 0, f"Hueco o solapamiento en {start} s.")
        end = start + length
        last = 0
        for cue in shot["captions"]:
            require(last - 1e-5 <= cue["at"] < cue["until"] <= length + 1e-5 and cue["text"].strip(),
                    f"Subtítulos fuera de tiempo en {start} s.")
            last = cue["until"]
        text = " ".join(c["text"].strip() for c in shot["captions"])
        require("venta a todo el perú" not in text.casefold(), "Retira la frase de cobertura.")
        if shot["role"] == "follow":
            require(text == FOLLOW, "Corrige los subtítulos de la invitación.")
            follows.append(start)
    require(len(follows) == 1 and .35 <= follows[0] / end <= .60 and plan["cta"].strip(),
            "Revisa posición y título de la invitación.")
    require(abs(plan["duration"] - end) < 1e-5 and end <= 58 + 1e-8,
            "Revisa la duración total del montaje, incluido el cierre.")
    return plan


def samples(path):
    raw = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
                                   "-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"])
    return array("h", raw)


def delivery(plan, video, mix):
    tracks = streams(video)
    picture = next(s for s in tracks if s["codec_type"] == "video")
    audio = next(s for s in tracks if s["codec_type"] == "audio")
    require((picture["width"], picture["height"], picture["avg_frame_rate"]) == (WIDTH, HEIGHT, f"{FPS}/1"),
            "Se requiere 1080 × 1920 a 24 fps.")
    require(abs(float(duration(picture)) - plan["duration"]) <= FRAME and
            abs(float(duration(audio) - duration(picture))) <= FRAME, "Desfase entre pistas o plan.")
    master, actual = samples(mix), samples(video)
    require(abs(len(master)/8000 - plan["duration"]) <= FRAME, "Duración incorrecta de mezcla.")
    for shot in plan["shots"]:
        a = round(shot["start"] * 8000)
        b = round((shot["start"] + shot["duration"]) * 8000)
        x, y = master[a:b], actual[a:b]
        scale = math.sqrt(sum(v*v for v in x) * sum(v*v for v in y))
        if not scale and not shot["captions"] and not any(x) and not any(y):
            continue
        require(scale and sum(i*j for i, j in zip(x, y)) / scale > .90,
                f"Revisa el audio de {shot['role']} en {shot['start']} s.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fase", choices=["voz", "plan", "entrega"])
    parser.add_argument("carpeta", type=Path)
    parser.add_argument("--extra", type=float, help="Segundos sin voz, incluido el final de la tarjeta")
    parser.add_argument("--video", type=Path)
    parser.add_argument("--mezcla", type=Path)
    args = parser.parse_args()
    if args.fase == "voz":
        require(args.extra is not None and args.extra >= 0, "Indica --extra con todas las pausas.")
        total = narration(args.carpeta) + args.extra
        require(total <= 58, f"{total:.3f} s. Acorta el guion y regenera la voz antes de crear imágenes.")
    else:
        plan = timeline(args.carpeta)
        total = plan["duration"]
        if args.fase == "plan":
            require(narration(args.carpeta) <= total + 1e-8, "El plan recorta la voz. Revisa los tiempos.")
        if args.fase == "entrega":
            require(args.video and args.mezcla, "Indica --video y --mezcla.")
            subprocess.run([sys.executable, str(Path(__file__).with_name("verificar_duracion.py")),
                            str(args.video)], check=True)
            delivery(plan, args.video, args.mezcla)
    print(f"{args.fase} OK · {total:.3f} s")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, EOFError, wave.Error, StopIteration,
            subprocess.CalledProcessError) as error:
        sys.exit(f"Control fallido: {error or 'falta una pista de audio o video'}")

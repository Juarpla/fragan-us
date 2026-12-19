"""Generate narration blocks with the local Ming model."""

import argparse
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

PROJECT = Path(__file__).resolve().parents[4]
MODEL = PROJECT / "media/models/ming-3.0-tts-0.5b-4bit"
WORK_DIR = PROJECT / "media/tmp"
VOICES = {
    "george": "UK_George",
    "ling-zhuoran": "灵卓然",
    "ling-yuechuan": "灵阅川",
}


def read_script(file):
    data = json.loads(file.read_text(encoding="utf-8"))
    if not isinstance(data, list) or not data:
        raise ValueError("The script must be a JSON array with at least one block.")

    blocks = []
    for number, block in enumerate(data, start=1):
        text = block.get("texto") if isinstance(block, dict) else None
        if not isinstance(text, str) or not text.strip():
            raise ValueError(f"Block {number} needs a nonempty texto field.")
        voice = block.get("voz", "george")
        if not isinstance(voice, str) or voice not in VOICES:
            raise ValueError(f"Invalid voice in block {number}. Options: {', '.join(VOICES)}.")
        blocks.append((text.strip(), voice))
    return blocks


def generate(blocks, language, output):
    import mlx.core as mx
    import numpy as np
    import soundfile as sf
    from mlx_audio.tts.utils import load_model

    model = load_model(MODEL)
    output.mkdir(exist_ok=True)
    durations = []
    with TemporaryDirectory(dir=output) as directory:
        staging = Path(directory)
        for number, (text, voice) in enumerate(blocks, start=1):
            mx.random.seed(74)
            chunks = list(model.generate(text=text, lang_code=language, voice=VOICES[voice]))
            if not chunks:
                raise RuntimeError(f"Ming produced no audio for block {number}.")

            sample_rate = chunks[0].sample_rate
            audio = np.concatenate([np.asarray(chunk.audio) for chunk in chunks])
            filename = f"bloque-{number:03}.wav"
            sf.write(staging / filename, audio, sample_rate)
            durations.append({
                "archivo": filename,
                "texto": text,
                "voz": voice,
                "muestras": len(audio),
                "frecuencia_hz": sample_rate,
                "segundos": len(audio) / sample_rate,
            })

        manifest = staging / "duraciones.json"
        manifest.write_text(json.dumps(durations, indent=2) + "\n", encoding="utf-8")
        for block in durations:
            filename = block["archivo"]
            (staging / filename).replace(output / filename)
        manifest.replace(output / manifest.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("script", type=Path, help="JSON in media/tmp/<video>/")
    parser.add_argument("--idioma", dest="language", default="es", help="Ming language code (defaults to es)")
    args = parser.parse_args()

    script = args.script.resolve()
    output = (script.parent / "locucion").resolve()
    if not script.parent.is_relative_to(WORK_DIR) or not output.is_relative_to(WORK_DIR):
        parser.error("The script input and output must be inside media/tmp/.")

    try:
        blocks = read_script(script)
        generate(blocks, args.language, output)
    except (ImportError, OSError, ValueError, RuntimeError) as error:
        print(error, file=sys.stderr)
        return 1

    print(output / "duraciones.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())

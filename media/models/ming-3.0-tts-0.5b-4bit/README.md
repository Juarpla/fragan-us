---
license: mit
language:
- zh
- en
- es
- fr
- de
- ja
- ko
library_name: mlx
pipeline_tag: text-to-speech
base_model: inclusionAI/Ming-3.0-tts-0.5B
tags:
- mlx
- mlx-audio
- text-to-speech
- voice-cloning
- quantized
- 4-bit
---

# jorgepb96/Ming-3.0-tts-0.5B-4bit

4-bit (affine, group size 64) MLX quantization of [inclusionAI/Ming-3.0-tts-0.5B](https://huggingface.co/inclusionAI/Ming-3.0-tts-0.5B), converted from [mlx-community/Ming-3.0-tts-0.5B-bf16](https://huggingface.co/mlx-community/Ming-3.0-tts-0.5B-bf16) for use with [mlx-audio](https://github.com/Blaizzy/mlx-audio) on Apple Silicon.

The original model is by inclusionAI (Ant Group) and is released under the MIT license; this quantized derivative keeps the same license. The MLX bf16/8-bit conversions and the Ming 3.0 support in mlx-audio are by the mlx-community and mlx-audio contributors. This repository is not affiliated with any of them.

| | bf16 | 8-bit | this (4-bit) |
|---|---|---|---|
| model.safetensors | 2.96 GB | 1.57 GB | 0.83 GB |
| peak memory (M2, 16 GB) | n/a | ~2.1 GB | ~1.35 GB |

## Conversion

    python -m mlx_audio.convert --hf-path mlx-community/Ming-3.0-tts-0.5B-bf16 \
      --mlx-path Ming-3.0-tts-0.5B-4bit-mlx --quantize --q-bits 4 --q-group-size 64

mlx 0.32.4, mlx-audio 0.6.0 (a build from GitHub that includes the Ming 3.0 generation code; the PyPI 0.6.0 wheel does not generate correct audio for this model).

## Usage

    from mlx_audio.tts.utils import load_model
    model = load_model("jorgepb96/Ming-3.0-tts-0.5B-4bit")
    for r in model.generate(text="Hola, ¿qué tal?", ref_audio="ref.wav",
                            ref_text="Transcripción del audio de referencia.", lang_code="es"):
        audio, sr = r.audio, r.sample_rate

Keep the default sampling parameters (cfg 2.0, 10 flow steps); fewer flow steps produced audible artefacts in our tests.

## Limitations

- 4-bit quantization may reduce voice similarity and stability compared with 8-bit/bf16. In our small test (8 runs, Spanish) quality was comparable by ASR, but one run dropped a whole sentence group.
- Voice cloning must only be used with the consent of the speaker.
- Inherits all limitations of the original model.

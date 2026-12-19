"""Check the total duration of an MP4 with ffprobe."""

import argparse
import subprocess
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

MAX_SECONDS = Decimal("58")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    args = parser.parse_args()

    try:
        result = subprocess.run(
            [
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", str(args.video.resolve()),
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        duration = Decimal(result.stdout.strip())
    except subprocess.CalledProcessError as error:
        print(f"ffprobe could not read the video: {error.stderr.strip()}", file=sys.stderr)
        return 2
    except (OSError, InvalidOperation) as error:
        print(f"Could not measure the duration: {error}", file=sys.stderr)
        return 2

    if not duration.is_finite() or duration <= 0:
        print("The video does not have a measurable duration.", file=sys.stderr)
        return 2
    if duration > MAX_SECONDS:
        print(f"{duration} s. Exceeds the limit of {MAX_SECONDS} s.", file=sys.stderr)
        return 1

    print(f"{duration} s. Meets the limit of {MAX_SECONDS} s.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

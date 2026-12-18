"""Small mono library for the trailer. Supply --pack only to rebuild the bank
from the named source WAVs in VSCO_BANK. No sample download is required to mix.
"""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import warnings

import numpy as np
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
WORK = Path(os.environ.get("TRAILER_WORK", HERE.parents[1] / "output/cinema"))
FF = os.environ.get("FFMPEG", "ffmpeg")
BANK = HERE / "chamber.flac"
INDEX = HERE / "chamber.json"
RATE = 44100


def pack(source):
    # CC0 VSCO 2 CE. The synth uses a mono signal and does its own seating.
    # Trim room tails outside the written note lengths.
    parts = []
    index = {}
    for wav in sorted(source.glob("*.wav")):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            rate, data = wavfile.read(wav)
        if rate != RATE:
            raise ValueError(wav)
        inst = wav.stem.partition("-")[0]
        seconds = 1.4 if inst in {"pizz", "spic", "vcshort", "tamb", "sh", "wood"} else 4.25
        line = data[:round(rate * seconds)].astype(np.float64).mean(axis=1)
        line *= 31500 / np.max(np.abs(line))
        if len(line) < len(data):
            line[-1024:] *= np.linspace(1, 0, 1024)
        parts.append(np.rint(line).astype("<i2"))
        index[wav.stem] = len(line)
    if len(parts) != 86:
        raise ValueError("Expected 86 named samples")
    raw = np.concatenate(parts).tobytes()
    subprocess.run([FF, "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE),
                    "-ac", "1", "-i", "pipe:0", "-compression_level", "9", BANK],
                   input=raw, check=True)
    doc = {"source": "VSCO 2 Community Edition", "license": "CC0-1.0",
           "pcm_sha256": sha256(raw).hexdigest(), "samples": index}
    INDEX.write_text(json.dumps(doc, indent=2)+"\n", encoding="utf-8", newline="\n")
    print(len(index), "samples", BANK.stat().st_size, "bytes")


def unpack():
    doc = json.loads(INDEX.read_bytes())
    raw = subprocess.check_output([FF, "-v", "error", "-i", BANK, "-ac", "1",
                                   "-ar", str(RATE), "-f", "s16le", "pipe:1"])
    if sha256(raw).hexdigest() != doc["pcm_sha256"]:
        raise ValueError("Chamber PCM mismatch")
    folder = WORK / "samples"
    folder.mkdir(exist_ok=True, parents=True)
    offset = 0
    for key, length in doc["samples"].items():
        if not key.replace("-", "").replace("#", "").isalnum():
            raise ValueError(key)
        data = np.frombuffer(raw, "<i2", length, offset)
        wavfile.write(folder / (key + ".wav"), RATE, data)
        offset += length * 2
    if offset != len(raw):
        raise ValueError("Sample index mismatch")
    return folder


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--pack", action="store_true")
    if parser.parse_args().pack:
        pack(Path(os.environ["VSCO_BANK"]))
    else:
        print(unpack())

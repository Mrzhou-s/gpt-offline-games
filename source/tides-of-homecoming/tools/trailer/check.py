"""Decode the release and check musical sync without requiring the shooting files."""
from hashlib import file_digest
from pathlib import Path
import re
import subprocess
import sys

import numpy as np
from scipy import signal

from bank import FF, HERE, RATE, WORK

MASTER = "fed0ece17f5d0abf38b5c3201eeb4b52706ee0fa012d0b8cbcfcceef8642940d"
SECONDS = 116
FPS = 60


def audio(path):
    raw = subprocess.check_output([FF,"-v","error","-xerror","-i",path,"-vn","-ar",
                                   str(RATE),"-ac","1","-f","f32le","pipe:1"])
    return np.frombuffer(raw,"<f")


def score_sync(path):
    # Align a short slice of the unwarped game master with each eighth note.
    # A 50 ms neighbourhood allows for the stretch and encoder's group delay.
    tune = audio(HERE.parents[1]/"src/tides/assets/sails.mp3")
    movie = audio(path)
    assert abs(len(movie)/RATE-SECONDS)<.025
    assert np.isfinite(movie).all()
    offsets = []
    radius, search = round(.042*RATE), round(.05*RATE)
    for i in range(16):
        beat = .25*i+.085
        source = round((.13+64*60/119+beat*120/119)*RATE)
        target = round((64+beat)*RATE)
        a = tune[source-radius:source+radius]
        b = movie[target-radius-search:target+radius+search]
        energy = np.r_[0,np.cumsum(b.astype(float)**2)]
        power = energy[len(a):]-energy[:-len(a)]
        correlation = signal.correlate(b,a,mode="valid") / np.sqrt((a*a).sum()*power+1e-12)
        index = correlation.argmax()
        assert correlation[index]>.6, ("score mismatch",i,correlation[index])
        offsets.append((index-search)/RATE)
    delta = max(abs(x) for x in offsets)
    assert delta<1/FPS, offsets
    print("Refrain: 16 samples, worst offset",round(1000*delta,2),"ms")


def scan(path):
    cmd = [FF,"-hide_banner","-nostdin","-nostats","-progress","pipe:1","-xerror",
           "-i",path,"-map","0:v:0","-map","0:a:0",
           "-vf","scale=384:162,blackdetect=d=0.15:pix_th=0.035,freezedetect=n=-60dB:d=0.25",
           "-af","ebur128=peak=true","-fps_mode","passthrough","-f","null","-"]
    run = subprocess.run(cmd,capture_output=True)
    result = run.stderr.decode("utf-8",errors="replace")
    if run.returncode:
        raise RuntimeError(result[-1200:])
    assert "2560x1080" in result and "60 fps" in result
    assert "Audio: aac" in result and "48000 Hz, stereo" in result
    assert "black_start" not in result and "freeze_start" not in result
    frames = int(re.findall(r"frame=\s*(\d+)",run.stdout.decode())[-1])
    assert frames==SECONDS*FPS, frames
    summary = result.rsplit("Summary:",1)[-1]
    loudness = float(re.search(r"I:\s*([\d.-]+) LUFS",summary)[1])
    peak = float(re.search(r"Peak:\s*([\d.-]+) dBFS",summary)[1])
    assert -17<loudness< -14 and peak<=-1, (loudness,peak)
    print(frames,"frames,",loudness,"LUFS, true peak",peak,"dBTP")


if __name__=="__main__":
    filename = Path(sys.argv[1]) if len(sys.argv)>1 else WORK/"归潮航记.mp4"
    with filename.open("rb") as file:
        fingerprint = file_digest(file,"sha256").hexdigest()
    print(filename.name,filename.stat().st_size,"bytes, SHA-256",fingerprint)
    if "--release" in sys.argv[2:] and fingerprint!=MASTER:
        raise SystemExit("Different file. Fetch the full release via Git LFS.")
    score_sync(filename)
    scan(filename)

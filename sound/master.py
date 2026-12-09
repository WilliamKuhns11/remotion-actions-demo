"""Master: one static gain to a peak ceiling. No limiter, no loudness chasing.

The clips are deliberately quiet and dynamic. The hit is the only loud event, and
there are only two events in the whole clip, so pushing the integrated loudness
up would only mean squashing the one sound that matters.

-5 dBFS in the master because the AAC encoder overshoots this material by about
3 dB; this keeps the decoded file clear of full scale.
"""
import json
import os
import re
import subprocess
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PEAK_DB = -5.0


def measure(path):
    p = subprocess.run(["ffmpeg", "-v", "info", "-i", path, "-af", "loudnorm=print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    d = json.loads(re.search(r"\{[^{}]*\}", p.stderr, re.S).group(0))
    return float(d["input_i"]), float(d["input_tp"])


for name in ["poster", "ticket"]:
    w = wave.open(os.path.join(HERE, f"{name}.wav"))
    x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").reshape(-1, 2).astype(np.float64) / 32768.0
    g = PEAK_DB - 20 * np.log10(np.max(np.abs(x)))
    y = np.clip(x * 10 ** (g / 20), -1, 1)
    out = os.path.join(HERE, f"{name}-master.wav")
    pcm = (y * 32767).astype("<i2")
    with wave.open(out, "wb") as w2:
        w2.setnchannels(2)
        w2.setsampwidth(2)
        w2.setframerate(48000)
        w2.writeframes(pcm.tobytes())
    i, tp = measure(out)
    print(f"{name}: gain {g:+.1f} dB  peak {PEAK_DB:.1f} dBFS  I={i:.1f} LUFS  TP={tp:.1f}")

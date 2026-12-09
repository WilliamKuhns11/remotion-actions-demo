"""Master: a light look-ahead limiter on the anchors only, room tone pinned to a
known floor, no loudness chasing beyond that.

The room tone is what the ear reads as "level" on a clip this short; the hits are
meant to be 15-18 dB above it. So the limiter trims the very top of the stamp and
the clank (a couple of dB, on a transient) instead of squashing the whole mix.
"""
import os
import numpy as np, wave, subprocess, json, re
from scipy.ndimage import minimum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
BED_TARGET_DB = -21.0
CEIL_DB = -1.5
SPF = 1600


def read(path):
    w = wave.open(path)
    n = w.getnframes()
    return np.frombuffer(w.readframes(n), dtype="<i2").reshape(-1, 2).astype(np.float64) / 32768.0


def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(48000)
        w.writeframes(pcm.tobytes())


def measure(path):
    p = subprocess.run(["ffmpeg", "-v", "info", "-i", path, "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    d = json.loads(re.search(r"\{[^{}]*\}", p.stderr, re.S).group(0))
    return float(d["input_i"]), float(d["input_tp"]), float(d["input_lra"])


def limit(x, ceil_db, lookahead_ms=2.0, release_ms=90.0):
    ceil = 10 ** (ceil_db / 20)
    peak = np.max(np.abs(x), axis=1)
    la = int(48000 * lookahead_ms / 1000)
    env = minimum_filter1d(peak, size=la, mode="nearest") if la > 1 else peak
    r = np.exp(-1 / (48000 * release_ms / 1000))
    g = np.empty_like(env)
    e = 0.0
    for i, p in enumerate(env):
        e = p if p > e else r * e + (1 - r) * p
        g[i] = min(1.0, ceil / max(e, 1e-9))
    k = max(1, int(48000 * 0.0015))
    g = np.convolve(g, np.ones(k) / k, mode="same")
    g = np.minimum(g, ceil / np.maximum(peak, 1e-9))
    return x * g[:, None], g


for name in ["poster", "ticket"]:
    x = read(os.path.join(HERE, f"{name}.wav"))
    rms = np.array([np.sqrt(np.mean(x[i * SPF:(i + 1) * SPF] ** 2)) for i in range(len(x) // SPF)])
    bed = np.percentile(rms, 15)
    g0 = BED_TARGET_DB - 20 * np.log10(bed)
    y, g = limit(x * 10 ** (g0 / 20), CEIL_DB)
    out = os.path.join(HERE, f"{name}-master.wav")
    write(out, y)
    i, tp, lra = measure(out)
    gr = np.array([np.sqrt(np.mean(y[k2 * SPF:(k2 + 1) * SPF] ** 2)) for k2 in range(len(y) // SPF)])
    print(f"{name}: gain {g0:+.1f} dB, limiter pulled at most {20*np.log10(g.min()):.1f} dB")
    print(f"   bed {20*np.log10(np.percentile(gr,15)):.1f} dBFS   peak {20*np.log10(np.abs(y).max()):.2f} dBFS   "
          f"I={i:.2f} LUFS  TP={tp:.2f} dBTP  LRA={lra:.1f} LU")

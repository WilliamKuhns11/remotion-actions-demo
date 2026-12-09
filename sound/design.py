"""Sound for the print identity: two sounds a clip, nothing else.

A soft paper move at the head, one low heavy hit on the anchor frame, and a hum
you only notice when it stops. The first version of this file had a cue on every
event in the picture and it sounded busy and scratchy on a real ear, which is
why almost all of it is gone.

Everything is kept below about 700 Hz on purpose: no broadband transients, so
nothing reads as a tick, a click or a hiss. The hit keeps a little energy around
260-330 Hz so a phone speaker can actually move it.

Cues sit at exact samples: 1600 samples per frame at 30 fps, 48 kHz.
"""
import json
import os
import wave

import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))

SR = 48000
FPS = 30
SPF = SR // FPS


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def bed(seconds, seed=1):
    """A hum, not air. Low-passed hard so it can never read as hiss."""
    n = int(SR * seconds)
    t = np.arange(n) / SR
    wob = 1 + 0.0015 * np.sin(2 * np.pi * 0.27 * t)
    sig = (np.sin(2 * np.pi * 48 * t * wob)
           + 0.42 * np.sin(2 * np.pi * 96 * t * wob)
           + 0.18 * np.sin(2 * np.pi * 144 * t * wob)
           + 0.06 * np.sin(2 * np.pi * 240 * t))
    sig = lp(sig, 260)
    sig = sig / (np.max(np.abs(sig)) + 1e-12)
    fade_in = np.clip(t / 0.35, 0, 1)
    fade_out = np.clip((seconds - t) / 0.6, 0, 1)
    return sig * fade_in * fade_out


def paper_move(seconds=0.55, seed=3):
    """A sheet moved across a table, heard from the next room: soft, low, no edge."""
    n = int(SR * seconds)
    t = np.arange(n) / SR
    src = np.random.default_rng(seed).standard_normal(n)
    sig = lp(hp(src, 110), 700)
    env = (1 - np.exp(-t * 22)) * np.exp(-np.maximum(t - 0.06, 0) * 5.5)
    sig = sig * env
    return sig / (np.max(np.abs(sig)) + 1e-12)


def hit(seconds=1.05, seed=5):
    """One heavy landing. No click, no bell: a body drop, filtered below 620 Hz."""
    n = int(SR * seconds)
    t = np.arange(n) / SR
    f = 44 + 34 * np.exp(-t * 14)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.2)
    body = (np.sin(2 * np.pi * 104 * t) * 0.42 * np.exp(-t * 8.5)
            + np.sin(2 * np.pi * 71 * t) * 0.30 * np.exp(-t * 6.0)
            + np.sin(2 * np.pi * 186 * t) * 0.16 * np.exp(-t * 13.0)
            # the only reason these two are here: a phone speaker cannot move 71 Hz
            + np.sin(2 * np.pi * 262 * t) * 0.24 * np.exp(-t * 9.0)
            + np.sin(2 * np.pi * 331 * t) * 0.11 * np.exp(-t * 12.0))
    sig = sub + body
    sig = lp(sig, 620, order=4)
    # 8 ms rise: enough to remove the edge, short enough to stay a hit
    sig = sig * (1 - np.exp(-t * 125))
    return sig / (np.max(np.abs(sig)) + 1e-12)


def build(frames, anchor, bed_db=-34.0, paper_db=-20.0, hit_db=-6.0):
    n = frames * SPF
    mix = np.zeros(n)

    b = bed(n / SR)
    mix += b * (10 ** (bed_db / 20) / (np.sqrt(np.mean(b ** 2)) + 1e-12))

    p = paper_move()
    seg = p[:n] * 10 ** (paper_db / 20)
    mix[:len(seg)] += seg

    h = hit()
    i = int(round(anchor * SPF))
    seg = h[:n - i] * 10 ** (hit_db / 20)
    mix[i:i + len(seg)] += seg

    return np.stack([mix, mix], axis=1)


CLIPS = [
    ("poster", 210, 131),
    ("ticket", 270, 70),
]


def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    cues = {}
    for name, frames, anchor in CLIPS:
        x = build(frames, anchor)
        path = os.path.join(HERE, f"{name}.wav")
        write(path, x)
        cues[name] = {
            "frames": frames,
            "cues": [
                {"frame": 0 if name == "poster" else 1, "cue": "paper moved across the table"},
                {"frame": anchor, "cue": "the hit"},
            ],
        }
        print(name, path, f"{len(x) / SR:.3f}s", "hit on frame", anchor)
    json.dump(cues, open(os.path.join(HERE, "cues.json"), "w"), indent=1, ensure_ascii=False)

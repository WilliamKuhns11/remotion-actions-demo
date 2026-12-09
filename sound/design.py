"""Print-shop sound design for the Rebo print identity.

Everything here is synthesised from noise and simple oscillators. No samples,
no libraries, no third-party audio: nothing to licence, and nothing that
sounds like a stock whoosh because it was never a stock whoosh.

Cues are placed at exact frames (30 fps -> 1600 samples per frame at 48 kHz),
so a hit lands on the frame the picture lands on, not near it.
"""
import os

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))

SR = 48000
FPS = 30
SPF = SR // FPS  # 1600 samples per frame, exact


# ---------- primitives ----------

def rng(seed):
    return np.random.default_rng(seed)


def noise(n, seed):
    return rng(seed).standard_normal(n)


def bp(x, lo, hi, order=4):
    sos = butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return sosfilt(sos, x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def pink(n, seed):
    """1/f noise, shaped in the frequency domain."""
    w = rng(seed).standard_normal(n)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    spec = np.fft.rfft(w) / np.sqrt(f)
    out = np.fft.irfft(spec, n)
    return out / (np.max(np.abs(out)) + 1e-12)


def decay(n, rate):
    return np.exp(-np.arange(n) / SR * rate)


def atk(n, ms=2.0):
    a = int(SR * ms / 1000)
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    return e


def pan(sig, p):
    """p in [-1,1]; equal-power."""
    p = np.clip(p, -1, 1)
    l = np.cos((p + 1) * np.pi / 4)
    r = np.sin((p + 1) * np.pi / 4)
    return np.stack([sig * l, sig * r], axis=1)


def place(buf, frame, sig, gain=1.0, p=0.0):
    i = int(round(frame * SPF))
    n = min(len(sig), len(buf) - i)
    if n <= 0:
        return
    buf[i:i + n] += pan(sig[:n] * gain, p)


def dur(s):
    return int(SR * s)


# ---------- the cues ----------

def cue_paper_pull(seed=1, seconds=0.42):
    """A sheet pulled across a table and let go: noise with a falling centre."""
    n = dur(seconds)
    t = np.arange(n) / SR
    body = noise(n, seed)
    # two bands, crossfaded so the centre of gravity falls as the sheet slows
    hi_band = bp(body, 1800, 7000)
    lo_band = bp(body, 400, 2200)
    xf = np.clip(t / 0.22, 0, 1)
    sig = hi_band * (1 - xf) + lo_band * xf
    e = np.exp(-t * 9) * (1 - np.exp(-t * 400))
    sig = sig * e
    # the sheet landing flat: a short low thud 120 ms in
    thud = np.sin(2 * np.pi * 95 * t) * np.exp(-np.maximum(t - 0.12, 0) * 55) * (t > 0.12)
    sig = sig + 0.35 * thud
    # second small flap
    flap = bp(noise(n, seed + 7), 900, 4500) * np.exp(-np.maximum(t - 0.19, 0) * 60) * (t > 0.19)
    sig = sig + 0.22 * flap
    sig = sig / (np.max(np.abs(sig)) + 1e-12)
    return sig * atk(n, 3)


def cue_roller(seed=2, seconds=0.30):
    """An ink roller drawn across the plate: soft banded noise with tack at the end."""
    n = dur(seconds)
    t = np.arange(n) / SR
    src = noise(n, seed)
    band = bp(src, 260, 1500, order=3)
    # the roller's surface texture
    am = 1 - 0.28 * (0.5 + 0.5 * np.sin(2 * np.pi * 9.5 * t + 1.1))
    e = np.minimum(t / 0.03, 1) * np.exp(-np.maximum(t - 0.05, 0) * 11)
    sig = band * am * e
    # the lift: a dry tack
    tack = bp(noise(n, seed + 3), 1400, 6000) * np.exp(-np.maximum(t - 0.19, 0) * 160) * (t > 0.19)
    sig = sig + 0.30 * tack
    return sig / (np.max(np.abs(sig)) + 1e-12)


def cue_brass_tick(seed=4, seconds=0.13):
    """The brass plate kissing the sheet: thin, metallic, brief."""
    n = dur(seconds)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for f, a, d in [(2140, 0.55, 70), (3390, 0.35, 95), (5100, 0.18, 130)]:
        sig += a * np.sin(2 * np.pi * f * t + seed) * np.exp(-t * d)
    tr = bp(noise(n, seed), 2500, 11000) * np.exp(-t * 500)
    sig = sig + 0.5 * tr
    return sig / (np.max(np.abs(sig)) + 1e-12) * atk(n, 1)


def cue_tap(seed=5, seconds=0.09):
    """A dry brayer tap: a click with a small wooden body, no tail."""
    n = dur(seconds)
    t = np.arange(n) / SR
    tr = bp(noise(n, seed), 900, 9000) * np.exp(-t * 600)
    body = (np.sin(2 * np.pi * 1150 * t) * 0.5 + np.sin(2 * np.pi * 2310 * t) * 0.25) * np.exp(-t * 55)
    low = np.sin(2 * np.pi * 165 * t) * 0.35 * np.exp(-t * 40)
    sig = tr + body + low
    return sig / (np.max(np.abs(sig)) + 1e-12) * atk(n, 1)


def cue_stamp_hit(seed=6, seconds=0.62):
    """The heavy hit: a stamp brought down on the sheet. Weight, then wood."""
    n = dur(seconds)
    t = np.arange(n) / SR
    f = 56 + 24 * np.exp(-t * 26)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
    wood = (np.sin(2 * np.pi * 208 * t) * 0.5 + np.sin(2 * np.pi * 317 * t) * 0.22) * np.exp(-t * 16)
    slap = bp(noise(n, seed), 130, 900) * np.exp(-t * 26)
    click = bp(noise(n, seed + 1), 1200, 9000) * np.exp(-t * 420)
    sig = 1.0 * sub + 0.45 * wood + 0.5 * slap + 0.55 * click
    return sig / (np.max(np.abs(sig)) + 1e-12) * atk(n, 0.6)


def cue_clank(seed=7, seconds=0.85):
    """Steel on steel: the numeral arriving on the plate. Inharmonic, not a synth."""
    n = dur(seconds)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    partials = [(523.0, 0.55, 5.2), (1187.0, 0.42, 7.0), (1743.0, 0.30, 9.5),
                (2477.0, 0.20, 12.0), (3103.0, 0.13, 15.0), (4130.0, 0.08, 19.0)]
    for f, a, d in partials:
        # two detuned copies beat against each other, the way a real plate does
        sig += a * 0.5 * (np.sin(2 * np.pi * (f - 0.6) * t) + np.sin(2 * np.pi * (f + 0.9) * t)) * np.exp(-t * d)
    tr = bp(noise(n, seed), 2000, 10000) * np.exp(-t * 300)
    thump = np.sin(2 * np.pi * 92 * t) * 0.30 * np.exp(-t * 12)
    sig = sig + 0.55 * tr + thump
    return sig / (np.max(np.abs(sig)) + 1e-12) * atk(n, 0.8)


def cue_punch(seed=8, seconds=0.05):
    """A perforation pin punching through: tiny, dry, high."""
    n = dur(seconds)
    t = np.arange(n) / SR
    sig = bp(noise(n, seed), 2200, 9000) * np.exp(-t * 700) + \
        0.4 * np.sin(2 * np.pi * 3150 * t) * np.exp(-t * 260)
    return sig / (np.max(np.abs(sig)) + 1e-12)


def cue_scrape(seed=9, seconds=0.16):
    """A rule drawn by hand: gritty, uneven, short."""
    n = dur(seconds)
    t = np.arange(n) / SR
    src = noise(n, seed)
    grit = 1 + 0.6 * bp(noise(n, seed + 2), 20, 300) / (np.max(np.abs(bp(noise(n, seed + 2), 20, 300))) + 1e-12)
    sig = bp(src, 1100, 4200) * grit * np.exp(-t * 18)
    return sig / (np.max(np.abs(sig)) + 1e-12) * atk(n, 2)


def cue_tick(seed=10, seconds=0.02):
    n = dur(seconds)
    t = np.arange(n) / SR
    sig = bp(noise(n, seed), 2800, 8000) * np.exp(-t * 900)
    return sig / (np.max(np.abs(sig)) + 1e-12)


def room_tone(seconds, seed=11):
    """The room the press is in: mains hum, air, a distant motor. Not a pad."""
    n = dur(seconds)
    t = np.arange(n) / SR
    wob = 1 + 0.002 * np.sin(2 * np.pi * 0.31 * t)
    hum = (np.sin(2 * np.pi * 50 * t * wob) * 1.0
           + 0.42 * np.sin(2 * np.pi * 100 * t * wob)
           + 0.16 * np.sin(2 * np.pi * 150 * t * wob)
           + 0.07 * np.sin(2 * np.pi * 250 * t * wob))
    air = lp(pink(n, seed), 5200) * 0.55
    motor = bp(noise(n, seed + 1), 850, 1000) * (0.5 + 0.5 * np.sin(2 * np.pi * 12 * t)) * 0.05
    sig = hum * 0.30 + air + motor
    sig = sig / (np.max(np.abs(sig)) + 1e-12)
    # slow breathing so it never sits flat
    sig = sig * (0.82 + 0.18 * np.sin(2 * np.pi * 0.07 * t + 0.4))
    fade_in = np.clip(t / 0.25, 0, 1)
    fade_out = np.clip((seconds - t) / 0.45, 0, 1)
    return sig * fade_in * fade_out


def reverb_ir(seconds=0.32, seed=12):
    n = dur(seconds)
    t = np.arange(n) / SR
    ir = np.stack([noise(n, seed), noise(n, seed + 1)], axis=1) * decay(n, 16)[:, None]
    ir[: int(SR * 0.004)] *= 0.2
    return ir / np.max(np.abs(ir))


# ---------- the two scores ----------

def build(frames, cues, wet=0.16, bed=1.0, bed_rms_db=-30.0):
    n = frames * SPF
    dry = np.zeros((n, 2))
    for c in cues:
        place(dry, c["frame"], c["sig"], c.get("gain", 1.0), c.get("p", 0.0))
    bed_sig = pan(room_tone(n / SR), 0.0) * bed
    ir = reverb_ir()
    wetsend = fftconvolve(dry, ir, mode="full", axes=0)[:n]
    mix = dry + wet * wetsend + bed_sig
    # pin the room tone to a known floor so the hits keep a real dynamic range
    scale = 10 ** (bed_rms_db / 20) / (np.sqrt(np.mean(bed_sig ** 2)) + 1e-12)
    return mix * scale


def poster():
    f = 210
    cues = [
        {"frame": 0,   "sig": cue_paper_pull(1), "gain": 0.62, "p": -0.15, "name": "paper pulled onto the table"},
        {"frame": 15,  "sig": cue_tap(5),        "gain": 0.30, "p": 0.35,  "name": "kicker strip lands (dry brayer tap)"},
        {"frame": 34,  "sig": cue_roller(2),     "gain": 0.46, "p": -0.1,  "name": "headline line 1 ink pass (roller)"},
        {"frame": 45,  "sig": cue_brass_tick(4), "gain": 0.26, "p": 0.1,   "name": "brass overprint line 1"},
        {"frame": 48,  "sig": cue_roller(21),    "gain": 0.40, "p": 0.12,  "name": "headline line 2 ink pass (roller)"},
        {"frame": 106, "sig": cue_paper_pull(22, 0.30), "gain": 0.26, "p": 0.2, "name": "subline sheet slide"},
        {"frame": 131, "sig": cue_stamp_hit(6),  "gain": 1.00, "p": 0.0,   "name": "THE STAMP - heavy hit"},
        {"frame": 151, "sig": cue_tap(23),       "gain": 0.26, "p": 0.4,   "name": "brand word lands (tap)"},
    ]
    return build(f, cues, wet=0.18, bed=1.0), cues


def ticket():
    f = 270
    cues = [
        {"frame": 1,   "sig": cue_paper_pull(31), "gain": 0.60, "p": 0.0,  "name": "card fed in and dropped"},
        {"frame": 27,  "sig": cue_tap(32),        "gain": 0.26, "p": -0.3, "name": "header lands (tap)"},
        {"frame": 50,  "sig": cue_punch(33),      "gain": 0.26, "p": -0.6, "name": "perforation punch 1"},
        {"frame": 70,  "sig": cue_clank(34),      "gain": 1.25, "p": 0.0,  "name": "THE NUMERAL - steel on steel"},
        {"frame": 97,  "sig": cue_clank(35),      "gain": 0.22, "p": 0.08, "name": "brass overprint on the numeral"},
        {"frame": 105, "sig": cue_punch(36),      "gain": 0.24, "p": 0.6,  "name": "perforation punch 2"},
        {"frame": 119, "sig": cue_tap(37),        "gain": 0.28, "p": -0.1, "name": "label lands (tap)"},
        {"frame": 141, "sig": cue_paper_pull(38, 0.28), "gain": 0.22, "p": -0.2, "name": "subline sheet slide"},
        {"frame": 160, "sig": cue_punch(39),      "gain": 0.24, "p": -0.6, "name": "perforation punch 3"},
        {"frame": 168, "sig": cue_scrape(40),     "gain": 0.22, "p": 0.0,  "name": "the rule is drawn"},
        {"frame": 215, "sig": cue_punch(41),      "gain": 0.26, "p": 0.6,  "name": "perforation punch 4"},
        {"frame": 250, "sig": cue_paper_pull(42, 0.24), "gain": 0.14, "p": 0.0, "name": "sheet settles"},
    ]
    # the barcode prints bar by bar: ticks on the frames the bars appear
    for i in range(24):
        fr = int(round(270 * (0.68 + i * 0.005)))
        if fr >= 270:
            break
        cues.append({"frame": fr, "sig": cue_tick(50 + i), "gain": 0.10 + 0.02 * np.random.default_rng(i).random(),
                     "p": -0.5 + 0.9 * (i % 5) / 4, "name": f"barcode bar {i + 1} prints"})
    return build(f, cues, wet=0.20, bed=1.0), cues


def write_wav(path, x):
    import wave
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    import sys, json
    out = {}
    for name, fn in [("poster", poster), ("ticket", ticket)]:
        mix, cues = fn()
        path = os.path.join(HERE, f"{name}.wav")
        write_wav(path, mix)
        out[name] = [{"frame": c["frame"], "t": round(c["frame"] / FPS, 3),
                      "cue": c["name"], "gain": round(float(c.get("gain", 1.0)), 2)} for c in cues]
        print(name, path, len(mix) / SR, "s", "cues", len(cues))
    json.dump(out, open(os.path.join(HERE, "cues.json"), "w"), indent=1, ensure_ascii=False)

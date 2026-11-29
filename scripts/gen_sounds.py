"""Synthesizes the paper sounds used by the app (no third-party audio, no licensing).

Run: python3 -I scripts/gen_sounds.py  -> writes assets/sounds/*.wav
"""
import math
import os
import random
import struct
import wave

RATE = 44100
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "assets", "sounds")


def write_wav(name, samples):
    peak = max(1e-9, max(abs(s) for s in samples))
    scale = 0.85 / peak
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s * scale * 32767)) for s in samples))
    print("wrote", os.path.relpath(path))


def filtered_noise(n, rng, lp_from, lp_to, hp=0.02):
    """White noise through a sweeping one-pole low-pass plus a fixed high-pass."""
    out, lp, hp_state, prev = [], 0.0, 0.0, 0.0
    for i in range(n):
        x = rng.uniform(-1, 1)
        a = lp_from + (lp_to - lp_from) * (i / max(1, n - 1))
        lp += a * (x - lp)
        hp_state = (1 - hp) * (hp_state + lp - prev)
        prev = lp
        out.append(hp_state)
    return out


def flick(rng, dur, brightness=0.35):
    n = int(RATE * dur)
    noise = filtered_noise(n, rng, brightness, brightness * 0.5)
    out = []
    for i, s in enumerate(noise):
        t = i / n
        env = (t / 0.08) if t < 0.08 else math.exp(-(t - 0.08) * 9)
        out.append(s * env)
    return out


def page_flip(seed=7):
    rng = random.Random(seed)
    dur = 0.55
    n = int(RATE * dur)
    noise = filtered_noise(n, rng, 0.08, 0.45)
    out = []
    for i, s in enumerate(noise):
        t = i / RATE
        rise = min(1.0, t / 0.16) ** 1.6
        fall = 1.0 if t < 0.3 else math.exp(-(t - 0.3) * 14)
        flutter = 1 + 0.35 * math.sin(2 * math.pi * (22 + 30 * t) * t)
        out.append(s * rise * fall * flutter)
    # paper settling: a soft crisp snap near the end
    snap = flick(rng, 0.05, brightness=0.6)
    start = int(RATE * 0.30)
    for i, s in enumerate(snap):
        if start + i < n:
            out[start + i] += s * 0.9
    return out


def riffle(seed=11):
    rng = random.Random(seed)
    dur = 0.95
    out = [0.0] * int(RATE * dur)
    t = 0.02
    gap = 0.085
    k = 0
    while t < dur - 0.08:
        burst = flick(rng, 0.055, brightness=0.3 + rng.uniform(0, 0.2))
        start = int(RATE * t)
        gain = 0.6 + 0.4 * math.sin(math.pi * t / dur)
        for i, s in enumerate(burst):
            if start + i < len(out):
                out[start + i] += s * gain
        k += 1
        gap = max(0.035, gap * 0.9) if t < dur * 0.6 else gap * 1.12
        t += gap + rng.uniform(-0.006, 0.006)
    return out


def cover_open(seed=3):
    rng = random.Random(seed)
    dur = 0.9
    n = int(RATE * dur)
    creak = filtered_noise(n, rng, 0.02, 0.06)
    out = []
    for i, s in enumerate(creak):
        t = i / RATE
        env = min(1.0, t / 0.25) * (1.0 if t < 0.55 else math.exp(-(t - 0.55) * 10))
        out.append(s * env * 0.6)
    # leather cover landing: low thump
    start = int(RATE * 0.55)
    for i in range(int(RATE * 0.3)):
        t = i / RATE
        thump = math.sin(2 * math.pi * 68 * t) * math.exp(-t * 18)
        if start + i < n:
            out[start + i] += thump * 0.8
    return out


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    write_wav("flip.wav", page_flip())
    write_wav("riffle.wav", riffle())
    write_wav("cover.wav", cover_open())

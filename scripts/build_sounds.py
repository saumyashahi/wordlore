"""Builds the app's sounds from Kenney's CC0 "RPG Audio" recordings (real paper and book foley).

Source: https://opengameart.org/content/50-rpg-sound-effects  (CC0, Kenney Vleugels, www.kenney.nl)

Usage:
  1. Convert the pack's OGG files to mono 44.1 kHz WAV, e.g. with macOS afconvert:
       afconvert -f WAVE -d LEI16@44100 -c 1 bookFlip1.ogg bookFlip1.wav
  2. python3 -I scripts/build_sounds.py <dir-with-wavs> <out-dir>
     then compress each output: afconvert -f m4af -d aac <name>.wav <name>.m4a
"""
import math
import os
import struct
import sys
import wave

RATE = 44100


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == RATE and w.getnchannels() == 1 and w.getsampwidth() == 2, path
        raw = w.readframes(w.getnframes())
    return [s / 32768 for s in struct.unpack(f"<{len(raw) // 2}h", raw)]


TARGET_RMS_DB = -18.0  # loud enough to hear over a room, like a real page turn held near the ear


def write(path, samples):
    """Normalize loudness to TARGET_RMS_DB, with a soft (tanh) limiter so peaks never clip."""
    active = [s for s in samples if abs(s) > 0.003] or samples
    rms = math.sqrt(sum(s * s for s in active) / len(active))
    gain = 10 ** (TARGET_RMS_DB / 20) / max(rms, 1e-9)
    out = [math.tanh(s * gain * 1.1) / math.tanh(1.1) * 0.97 for s in samples]
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32767)) for s in out))
    print("wrote", path, f"gain {20 * math.log10(gain):+.1f} dB")


def mix(layers, tail=0.1):
    """layers: (start_seconds, samples, gain)."""
    end = max(int(t * RATE) + len(s) for t, s, _ in layers) + int(tail * RATE)
    out = [0.0] * end
    for t, s, g in layers:
        o = int(t * RATE)
        for i, v in enumerate(s):
            out[o + i] += v * g
    return out


def trim(samples, threshold=0.01):
    start = next((i for i, v in enumerate(samples) if abs(v) > threshold), 0)
    return samples[max(0, start - 200):]


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    flips = [trim(read(os.path.join(src, f"bookFlip{i}.wav"))) for i in (1, 2, 3)]
    for i, f in enumerate(flips, 1):
        write(os.path.join(out, f"flip{i}.wav"), f)

    # thumbing through many leaves: overlapping short flips, quick in the middle, slowing at the end
    times, t, gap = [], 0.0, 0.11
    while t < 0.9:
        times.append(t)
        t += gap
        gap = max(0.05, gap * 0.85) if t < 0.5 else gap * 1.25
    layers = [(tt, flips[[2, 1, 2, 0][k % 4]][: int(0.25 * RATE)], 0.55 + 0.1 * (k % 3)) for k, tt in enumerate(times)]
    write(os.path.join(out, "riffle.wav"), mix(layers))

    # opening the cover: the board lifts, then lands flat as the animation ends (~0.8s)
    write(
        os.path.join(out, "cover.wav"),
        mix([
            (0.0, trim(read(os.path.join(src, "bookOpen.wav"))), 1.0),
            (0.72, trim(read(os.path.join(src, "bookPlace1.wav"))), 0.8),
        ]),
    )

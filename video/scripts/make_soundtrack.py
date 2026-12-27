"""Generates an original soundtrack for the video, timed from src/timeline.json.

Run:  python3 scripts/make_soundtrack.py
Output: public/audio/soundtrack.wav
"""
import json, wave, pathlib, subprocess, shutil
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
tl = json.loads((ROOT / "src" / "timeline.json").read_text())
FPS = tl["fps"]
SR = 48000
DUR = tl["durationInFrames"] / FPS
N = int(DUR * SR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)
L = np.zeros(N)
R = np.zeros(N)

def sec(frame):
    return frame / FPS

def add(sig, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    L[i : i + len(sig)] += sig * gain * (1 - max(0, pan))
    R[i : i + len(sig)] += sig * gain * (1 + min(0, pan))

def env_adsr(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e

def bandnoise(n, lo, hi):
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n)
    return y / (np.abs(y).max() + 1e-9)

# --- ambient pad: three chords, crossfaded ---
chords = [
    (0.0, sec(tl["scenes"]["reveal"]["from"]), [110.0, 164.81, 220.0, 261.63, 329.63]),           # A minor
    (sec(tl["scenes"]["reveal"]["from"]), sec(936), [87.31, 130.81, 174.61, 220.0, 261.63]),       # F major
    (sec(936), DUR, [130.81, 196.0, 261.63, 329.63, 392.0]),                                        # C major
]
for k, (s, e, notes) in enumerate(chords):
    s0, e0 = max(0, s - 0.6), min(DUR, e + 0.6)
    n = int((e0 - s0) * SR)
    tt = np.arange(n) / SR
    sig = np.zeros(n)
    for j, fr in enumerate(notes):
        for det in (-0.6, 0.6):
            sig += np.sin(2 * np.pi * (fr + det) * tt + j) * (0.9 if fr < 200 else 0.55)
    sig *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.18 * tt + k)
    fade_in = 2.0 if k == 0 else 0.6
    sig *= env_adsr(n, fade_in, 0.6 if k < 2 else 1.2)
    add(sig / len(notes), s0, gain=0.11)

# --- caption plucks (A minor pentatonic, then major for the reveal) ---
minor = [440.0, 523.25, 659.25, 587.33, 783.99]
major = [523.25, 659.25, 783.99, 880.0, 1046.5]
for i, c in enumerate(tl["captions"]):
    scale = major if c["at"] >= tl["scenes"]["reveal"]["from"] else minor
    fr = scale[i % len(scale)]
    n = int(0.5 * SR)
    tt = np.arange(n) / SR
    pluck = (np.sin(2 * np.pi * fr * tt) + 0.3 * np.sin(2 * np.pi * fr * 2 * tt)) * np.exp(-tt * 9)
    click = bandnoise(n, 2000, 7000) * np.exp(-tt * 120) * 0.25
    add(pluck + click, sec(c["at"]), gain=0.16, pan=0.25 if i % 2 else -0.25)
    # soft low thump
    th = np.sin(2 * np.pi * (70 * np.exp(-tt * 6)) * tt) * np.exp(-tt * 14)
    add(th, sec(c["at"]), gain=0.22)

# --- whoosh on scene changes ---
for name, sc in tl["scenes"].items():
    if sc["from"] == 0:
        continue
    n = int(0.7 * SR)
    tt = np.arange(n) / SR
    w = bandnoise(n, 300, 4000) * np.sin(np.pi * tt / tt[-1]) ** 2
    add(w, sec(sc["from"]) - 0.35, gain=0.12)

# --- riser into the reveal + impact ---
rev = sec(tl["scenes"]["reveal"]["from"])
n = int(2.4 * SR)
tt = np.arange(n) / SR
riser = bandnoise(n, 800, 9000) * (tt / tt[-1]) ** 2.5
riser += 0.4 * np.sin(2 * np.pi * (200 + 500 * (tt / tt[-1]) ** 2) * tt) * (tt / tt[-1]) ** 2
add(riser, rev - 2.4, gain=0.12)
n = int(2.5 * SR)
tt = np.arange(n) / SR
boom = np.sin(2 * np.pi * (55 * np.exp(-tt * 1.5)) * tt) * np.exp(-tt * 2.2)
shimmer = sum(np.sin(2 * np.pi * f * tt) for f in (1046.5, 1318.5, 1568.0)) * np.exp(-tt * 1.4) / 3
add(boom, rev, gain=0.5)
add(shimmer, sec(810), gain=0.06, pan=0.3)
add(shimmer, sec(810) + 0.02, gain=0.06, pan=-0.3)

# --- master: fade out, soft limit, normalise ---
fade = np.ones(N)
nf = int(0.8 * SR)
fade[-nf:] = np.linspace(1, 0, nf)
mix = np.stack([L, R], axis=1) * fade[:, None]
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
mix = mix / np.abs(mix).max() * 0.89
out = ROOT / "public" / "audio" / "soundtrack.wav"
with wave.open(str(out), "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes((mix * 32767).astype("<i2").tobytes())
# loudness-match for social platforms (about -16 LUFS), using FFmpeg
tmp = out.with_suffix(".tmp.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar", str(SR), str(tmp)], check=True)
shutil.move(tmp, out)
print(f"wrote {out} ({DUR:.2f}s)")

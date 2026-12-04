"""Brano segnaposto per il prototipo: pianoforte con archi leggeri, 72 BPM,
in loop senza stacchi. Sintetizzato da zero (nessun campione o brano esterno),
quindi libero da diritti. Nella piattaforma la musica arriverà dalla libreria Unfold.

Uso: python3 tools/make-music.py  →  assets/audio/placeholder-piano.mp3 (ffmpeg richiesto)
"""
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
BPM = 72
BEAT = 60 / BPM
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio" / "placeholder-piano.mp3"

def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)

# Accordi (MIDI), un accordo per battuta da 4/4: Fa · Lam · Rem · Sib · Fa/Do · Do · Rem · Sib→Do
CHORDS = [
    [41, 53, 57, 60], [45, 52, 57, 60], [38, 53, 57, 62], [46, 53, 58, 62],
    [36, 53, 57, 60], [36, 52, 55, 60], [38, 53, 57, 62], [46, 53, 58, 62],
]
# Melodia: (battuta, battito, durata in battiti, nota)
MELODY_A = [
    (0, 0, 2, 72), (0, 2, 1, 69), (0, 3, 1, 70), (1, 0, 3, 72), (2, 0, 2, 74), (2, 2, 2, 72),
    (3, 0, 3, 70), (4, 0, 2, 69), (4, 2, 1, 67), (4, 3, 1, 69), (5, 0, 3, 67), (6, 0, 2, 69),
    (6, 2, 2, 70), (7, 0, 4, 67),
]
MELODY_B = [
    (0, 0, 1.5, 77), (0, 1.5, 0.5, 76), (0, 2, 2, 72), (1, 0, 2, 76), (1, 2, 2, 72), (2, 0, 2, 77),
    (2, 2, 1, 74), (2, 3, 1, 72), (3, 0, 3, 74), (4, 0, 2, 72), (4, 2, 2, 69), (5, 0, 2, 72),
    (5, 2, 2, 70), (6, 0, 2, 69), (6, 2, 2, 74), (7, 0, 4, 72),
]

BARS = len(CHORDS) * 2
LENGTH = int(BARS * 4 * BEAT * SR)
TAIL = int(4 * SR)
buf = np.zeros(LENGTH + TAIL)

def piano(freq, dur, vel):
    n = int((dur + 2.5) * SR)
    t = np.arange(n) / SR
    tone = np.zeros(n)
    for k, amp in enumerate([1.0, 0.45, 0.22, 0.12, 0.06, 0.03], start=1):
        f = freq * k * (1 + 0.0004 * k * k)
        if f > SR / 2.2:
            break
        tau = 1.6 / (1 + 0.6 * k) * (220 / max(freq, 110)) ** 0.3
        tone += amp * np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    attack = np.minimum(1, t / 0.006)
    release = np.clip(1 - (t - dur) / 0.35, 0, 1) if dur > 0 else 1
    release = np.where(t < dur, 1, release)
    return vel * tone * attack * release

def strings(freqs, dur):
    n = int((dur + 1.2) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ff = f * 2 ** (det / 12)
            s += np.sin(2 * np.pi * ff * t) + 0.25 * np.sin(4 * np.pi * ff * t + 0.3)
    env = np.minimum(1, t / 0.9) * np.where(t < dur, 1, np.clip(1 - (t - dur) / 1.1, 0, 1))
    vib = 1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)
    return 0.018 * s * env * vib

def add(sig, start):
    i = int(start * SR)
    end = min(len(buf), i + len(sig))
    buf[i:end] += sig[: end - i]

for bar in range(BARS):
    chord = CHORDS[bar % len(CHORDS)]
    t0 = bar * 4 * BEAT
    # Basso
    add(piano(hz(chord[0]), 3.8 * BEAT, 0.33), t0)
    # Arpeggio in crome
    pattern = [chord[1], chord[2], chord[3], chord[2] + 12, chord[3], chord[2], chord[1], chord[2]]
    for i, m in enumerate(pattern):
        vel = 0.16 if i % 2 else 0.2
        add(piano(hz(m), 0.9 * BEAT, vel), t0 + i * BEAT / 2 + 0.004 * (i % 3))
    # Archi
    add(strings([hz(m) for m in chord[1:]], 4 * BEAT), t0)

melody = MELODY_A + [(b + len(CHORDS), beat, d, m) for b, beat, d, m in MELODY_B]
for bar, beat, dur, m in melody:
    add(piano(hz(m), dur * BEAT, 0.34), (bar * 4 + beat) * BEAT)

# Loop senza stacchi: la coda finale si somma all'inizio
buf[:TAIL] += buf[LENGTH:]
loop = buf[:LENGTH]

# Riverbero leggero (linee di ritardo con retroazione) e stereo
def reverb(x, delays, fb):
    """Eco circolari (np.roll): anche il riverbero si richiude sul loop."""
    y = x.copy()
    for d in delays:
        n = int(d * SR)
        for k in range(1, 5):
            y += (fb ** k) * np.roll(x, n * k)
    return y

left = reverb(loop, [0.031, 0.067, 0.113], 0.22)
right = reverb(loop, [0.037, 0.071, 0.127], 0.22)
stereo = np.stack([left, right], axis=1)
stereo /= np.max(np.abs(stereo)) * 1.12
pcm = (stereo * 32767).astype(np.int16)

wav = OUT.with_suffix(".wav")
OUT.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(wav), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-codec:a", "libmp3lame", "-b:a", "128k", str(OUT)], check=True)
wav.unlink()
print(OUT, f"{LENGTH / SR:.1f} s")

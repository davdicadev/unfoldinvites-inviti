#!/usr/bin/env python3
"""Brani DI PROVA per lo sviluppo: arpeggi sintetizzati, nessun diritto di terzi.
I brani veri li caricherà l'admin. Uso: python3 scripts/make-test-music.py (serve ffmpeg)."""
import math, struct, subprocess, tempfile, wave, os

RATE = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "supabase", "storage", "music")
NOTE = lambda n: 440 * 2 ** ((n - 69) / 12)

# nome file, bpm, progressione (accordi come note MIDI), timbro (armoniche)
TRACKS = [
    ("valzer-sul-lago", 96, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], [1, 0.4, 0.15]),
    ("mattino-a-bellagio", 112, [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], [1, 0.3, 0.2]),
    ("promessa", 80, [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]], [1, 0.5, 0.1]),
    ("luce-di-giugno", 104, [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 62, 66]], [1, 0.25, 0.25]),
    ("giardino-di-aranci", 88, [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]], [1, 0.45, 0.2]),
    ("ultimo-ballo", 72, [[53, 57, 60], [50, 53, 57], [55, 58, 62], [48, 52, 55]], [1, 0.35, 0.12]),
]
SECONDS = 24

def render(bpm, chords, harm):
    n = RATE * SECONDS
    buf = [0.0] * n
    step = 60 / bpm / 2  # crome
    t, i = 0.0, 0
    while t < SECONDS - 1:
        chord = chords[int(t / (step * 8)) % len(chords)]
        pattern = [0, 1, 2, 1, 2 + 12, 1, 2, 1]
        idx = pattern[i % 8]
        note = chord[idx % 3] + (12 if idx >= 12 else 0) + 12
        f = NOTE(note)
        start = int(t * RATE)
        for k in range(int(RATE * 1.6)):
            j = start + k
            if j >= n:
                break
            tt = k / RATE
            env = math.exp(-3.2 * tt) * min(1, tt * 200)
            buf[j] += env * sum(a * math.sin(2 * math.pi * f * (h + 1) * tt) for h, a in enumerate(harm)) * 0.18
        if i % 8 == 0:  # basso
            fb = NOTE(chord[0] - 12)
            for k in range(int(RATE * step * 8)):
                j = start + k
                if j >= n:
                    break
                tt = k / RATE
                buf[j] += math.exp(-1.2 * tt) * min(1, tt * 80) * math.sin(2 * math.pi * fb * tt) * 0.22
        t += step
        i += 1
    fade = RATE * 2
    for k in range(fade):
        buf[n - 1 - k] *= k / fade
    peak = max(abs(x) for x in buf) or 1
    return [x / peak * 0.8 for x in buf]

for name, bpm, chords, harm in TRACKS:
    samples = render(bpm, chords, harm)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            w.writeframes(b"".join(struct.pack("<h", int(s * 32767)) for s in samples))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-codec:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", os.path.join(OUT, f"{name}.mp3")], check=True)
    print("ok", name)

"""Texture di carta generate da zero (nessuna foto esterna): grana, macchiette
e fibre, ripetibili senza giunture. Sono quasi bianche: si usano in
"multiply" sopra i colori del design, che restano quelli della tavola dello stile.

Uso: python3 tools/make-textures.py  →  assets/textures/paper.jpg, paper-cotton.jpg
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets" / "textures"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)


def periodic_noise(n, falloff):
    """Rumore 1/f^falloff periodico (FFT): si ripete senza giunture."""
    fx = np.fft.fftfreq(n)[:, None]
    fy = np.fft.fftfreq(n)[None, :]
    f = np.sqrt(fx ** 2 + fy ** 2)
    f[0, 0] = 1
    spec = (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))) / f ** falloff
    spec[0, 0] = 0
    img = np.real(np.fft.ifft2(spec))
    return (img - img.mean()) / img.std()


def fibers(n, count, length, width_scale):
    canvas = np.zeros((n, n))
    for _ in range(count):
        x, y = rng.uniform(0, n, 2)
        ang = rng.uniform(0, np.pi)
        curve = rng.normal(0, 0.02)
        steps = int(rng.uniform(0.4, 1) * length)
        val = rng.uniform(0.3, 1) * (1 if rng.random() < 0.7 else -0.6)
        for s in range(steps):
            ang += curve
            x += np.cos(ang)
            y += np.sin(ang)
            canvas[int(y) % n, int(x) % n] += val
    # Leggera sfocatura periodica
    k = np.fft.fft2(canvas)
    fx = np.fft.fftfreq(n)[:, None]
    fy = np.fft.fftfreq(n)[None, :]
    k *= np.exp(-((fx ** 2 + fy ** 2) * (2 * np.pi * width_scale) ** 2) / 2)  # sfocatura gaussiana (sigma in px)
    return np.real(np.fft.ifft2(k))


def make(name, n, mottle, grain, fiber_amt, fiber_count, base=247):
    img = (
        mottle * periodic_noise(n, 1.6)
        + grain * periodic_noise(n, 0.35)
        + fiber_amt * fibers(n, fiber_count, 60, 0.6)
    )
    img = base + img
    img = np.clip(img, 0, 255).astype(np.uint8)
    Image.fromarray(img, "L").save(OUT / name, quality=82, optimize=True, progressive=True)
    print(name, (OUT / name).stat().st_size // 1024, "KB")


make("paper.jpg", 512, mottle=3.2, grain=2.4, fiber_amt=9, fiber_count=700)
make("paper-cotton.jpg", 384, mottle=2.0, grain=3.2, fiber_amt=7, fiber_count=420, base=249)

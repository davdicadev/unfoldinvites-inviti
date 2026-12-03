# Foto d'esempio della demo Santorini: ritagli degli acquerelli del design.
# Uso: python3 tools/make-photos.py (dalla cartella santorini)
from PIL import Image

CROPS = {
    'foto-01-v': ('mare', (0, 280, 576, 1048)),
    'foto-02-o': ('mare', (0, 300, 768, 812)),
    'foto-03-v': ('porta', (96, 160, 672, 928)),
    'foto-04-o': ('porta', (0, 560, 768, 1072)),
    'foto-05-v': ('mare', (192, 380, 768, 1148)),
    'foto-06-o': ('mare', (0, 0, 768, 512)),
}

for name, (src, box) in CROPS.items():
    im = Image.open(f'assets/art/{src}.webp').convert('RGB').crop(box)
    im.save(f'assets/photos/{name}.webp', 'WEBP', quality=72, method=6)
    print(name, im.size)

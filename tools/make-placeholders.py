"""Genera le foto segnaposto (SVG) nella palette Madreperla.
Uso: python3 tools/make-placeholders.py  →  assets/photos/foto-0N.svg
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "photos"
OUT.mkdir(parents=True, exist_ok=True)

# Ritagli 4:3 della stessa scena (disegnata su 800×1000)
FORMATS = {
    "": ("0 0 800 1000", 800, 1000),          # usato da "La nostra storia" (ovale e archi)
    "-o": ("0 250 800 600", 1200, 900),       # orizzontale 4:3
    "-v": ("25 0 750 1000", 900, 1200),       # verticale 3:4
}


def svg(body, sky, view="0 0 800 1000", w=800, h=1000):
    a, b = sky
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{view}" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>
<radialGradient id="glow" cx=".3" cy=".25" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="1000" fill="url(#s)"/>{body}<rect width="800" height="1000" fill="url(#glow)"/></svg>'''

lake = '''<circle cx="560" cy="330" r="70" fill="#FBF3EA" opacity=".9"/>
<path d="M0 560 L140 400 L260 500 L380 340 L520 520 L640 420 L800 540 V1000 H0Z" fill="#AFBBCF"/>
<path d="M0 620 L180 500 L330 600 L470 480 L640 610 L800 560 V1000 H0Z" fill="#8E9DB6"/>
<rect y="640" width="800" height="360" fill="#C9D3E1"/>
<path d="M0 700 H800 M60 760 H520 M240 820 H760 M100 890 H600" stroke="#EEF2F7" stroke-width="4" opacity=".7"/>
<ellipse cx="560" cy="700" rx="60" ry="10" fill="#FBF3EA" opacity=".6"/>'''

rain = '''<path d="M0 520 H120 V300 H220 V420 H330 V240 H460 V380 H560 V280 H680 V460 H800 V1000 H0Z" fill="#A9B4C4"/>
<path d="M0 600 H800 V1000 H0Z" fill="#8F9AAC"/>
<g stroke="#E8EDF3" stroke-width="3" opacity=".6">''' + "".join(f'<path d="M{x} {y} l-14 40"/>' for x in range(30, 800, 70) for y in range(60, 600, 140)) + '''</g>
<path d="M330 560 Q400 470 470 560 Z" fill="#3E4E6B"/><path d="M400 560 V700" stroke="#3E4E6B" stroke-width="5"/>
<rect x="378" y="640" width="44" height="120" rx="20" fill="#5A6680"/><rect x="0" y="760" width="800" height="240" fill="#B7C1CF"/>
<path d="M0 800 H800 M0 860 H800" stroke="#D5DCE6" stroke-width="3"/>'''

sunset = '''<circle cx="400" cy="520" r="120" fill="#F6E2C8"/>
<path d="M0 560 L200 470 L360 540 L520 440 L800 560 V1000 H0Z" fill="#C7A9A3" opacity=".8"/>
<rect y="580" width="800" height="420" fill="#E8C9BC"/>
<path d="M150 640 H650 M240 700 H560 M300 760 H500" stroke="#F8E9DC" stroke-width="5" opacity=".8"/>
<path d="M330 820 Q400 860 470 820 L455 840 H345Z" fill="#5E5245"/><path d="M400 820 V720 L450 805Z" fill="#FBF3EA"/>'''

villa = '''<rect y="640" width="800" height="360" fill="#B5C1A8"/>
<path d="M190 640 V420 H610 V640Z" fill="#F3ECE2"/><path d="M170 420 H630 L600 380 H200Z" fill="#D9C6AE"/>
<g fill="#AFBBCF">''' + "".join(f'<rect x="{x}" y="470" width="40" height="60" rx="18"/>' for x in (230, 320, 440, 530)) + '''</g>
<path d="M370 640 V560 Q400 520 430 560 V640Z" fill="#AFBBCF"/>
<path d="M90 640 Q70 460 110 330 Q150 460 130 640Z" fill="#7F8E72"/><path d="M690 640 Q670 460 710 330 Q750 460 730 640Z" fill="#7F8E72"/>
<path d="M0 760 Q400 700 800 760 V1000 H0Z" fill="#9FAD91"/>'''

dinner = '''<path d="M0 150 Q200 260 400 180 Q600 260 800 150" fill="none" stroke="#FBF3EA" stroke-width="3"/>
<g fill="#FBEFD9">''' + "".join(f'<circle cx="{x}" cy="{y}" r="12"/>' for x, y in ((80, 195), (200, 225), (320, 205), (480, 205), (600, 225), (720, 195))) + '''</g>
<rect y="620" width="800" height="380" fill="#6B7894"/>
<path d="M60 600 H740 L780 700 H20Z" fill="#FBF8F3"/>
<g fill="#E3C3BE">''' + "".join(f'<circle cx="{x}" cy="640" r="26"/>' for x in (150, 300, 500, 650)) + '''</g>
<g stroke="#D8CAB5" stroke-width="4">''' + "".join(f'<path d="M{x} 560 V610"/>' for x in (220, 400, 580)) + '''</g>
<g fill="#F6E2C8">''' + "".join(f'<ellipse cx="{x}" cy="548" rx="9" ry="16"/>' for x in (220, 400, 580)) + '''</g>'''

path = '''<path d="M0 520 L240 260 L420 420 L560 300 L800 500 V1000 H0Z" fill="#B4C0D2"/>
<path d="M240 260 L290 315 L250 330 L210 300Z" fill="#F4F6F9"/><path d="M560 300 L600 335 L560 345 L530 330Z" fill="#F4F6F9"/>
<path d="M0 640 Q300 560 800 660 V1000 H0Z" fill="#A9B5A0"/>
<path d="M380 1000 Q420 820 520 700 Q560 660 600 650" fill="none" stroke="#E9DFD1" stroke-width="40" stroke-linecap="round"/>
<g fill="#8A9A80">''' + "".join(f'<path d="M{x} {y} q14 -60 28 0z"/>' for x, y in ((90, 760), (150, 800), (640, 760), (700, 820), (230, 880))) + '''</g>'''

scenes = [
    (lake, ("#E9DDE6", "#F6EFE6")),
    (rain, ("#C3CCD8", "#DDE3EA")),
    (sunset, ("#E6C9C9", "#F4DFCF")),
    (villa, ("#DDE6EE", "#F5F1EA")),
    (dinner, ("#3E4E6B", "#56637E")),
    (path, ("#DCE4EE", "#F3EFE8")),
]
for i, (body, sky) in enumerate(scenes, 1):
    for suffix, (view, w, h) in FORMATS.items():
        (OUT / f"foto-{i:02d}{suffix}.svg").write_text(svg(body, sky, view, w, h))
print("ok")

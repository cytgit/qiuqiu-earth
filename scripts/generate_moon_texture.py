from pathlib import Path
import random, math

random.seed(42)
w, h = 2048, 1024
parts = [
    f'<rect width="{w}" height="{h}" fill="#8d8b85"/>',
]
# Soft global shading variation.
for i in range(320):
    x = random.uniform(-40, w + 40)
    y = random.uniform(-30, h + 30)
    r = random.uniform(8, 70)
    fill = '#a09d95' if i % 2 == 0 else '#74736f'
    opacity = random.uniform(0.03, 0.11)
    parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}" opacity="{opacity:.3f}"/>')
# Large maria patches.
maria = [
    (440, 300, 190, 100, -18), (760, 245, 145, 95, 8), (1180, 275, 210, 108, 20),
    (1470, 390, 165, 82, -15), (990, 520, 185, 120, -5), (570, 650, 130, 70, 12),
]
for cx, cy, rx, ry, rot in maria:
    parts.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})" fill="#686965" opacity="0.42"/>')
# Craters with highlight rim and shadow interior.
for i in range(420):
    x = random.uniform(0, w)
    y = random.uniform(0, h)
    r = max(1.5, random.expovariate(1 / 9.0))
    if r > 58:
        r = 58
    parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#5b5b58" opacity="{random.uniform(0.12,0.34):.3f}"/>')
    parts.append(f'<path d="M {x-r:.1f} {y:.1f} A {r:.1f} {r:.1f} 0 0 1 {x+r:.1f} {y:.1f}" fill="none" stroke="#c5c1b6" stroke-width="{max(0.6,r*0.08):.2f}" opacity="{random.uniform(0.18,0.48):.3f}"/>')
    parts.append(f'<circle cx="{x-r*0.18:.1f}" cy="{y-r*0.14:.1f}" r="{max(0.7,r*0.18):.1f}" fill="#d1cdc2" opacity="{random.uniform(0.08,0.22):.3f}"/>')
# Fine speckling.
for i in range(1200):
    x = random.uniform(0, w)
    y = random.uniform(0, h)
    r = random.uniform(0.4, 2.2)
    parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#d0ccc2" opacity="{random.uniform(0.03,0.13):.3f}"/>')
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">' + ''.join(parts) + '</svg>'
Path('/private/tmp/moon-equirectangular.svg').write_text(svg, encoding='utf-8')
print('moon svg bytes', len(svg))

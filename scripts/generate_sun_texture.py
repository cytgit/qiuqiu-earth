from pathlib import Path
import random, math

random.seed(20261212)
w, h = 1024, 512
parts = [
    '<rect width="100%" height="100%" fill="#F39A23"/>',
]
# Base granulation.
for i in range(1100):
    x = random.uniform(-20, w + 20)
    y = random.uniform(-10, h + 10)
    r = random.uniform(3, 32)
    color = random.choice(['#FFD66B', '#F7B23F', '#FFE79A', '#E97A18', '#FFC24E'])
    opacity = random.uniform(0.06, 0.34)
    parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{color}" opacity="{opacity:.3f}"/>')
# Long plasma filaments.
for i in range(70):
    x = random.uniform(0, w)
    y = random.uniform(0, h)
    length = random.uniform(20, 110)
    bend = random.uniform(-22, 22)
    color = random.choice(['#FFE89A', '#FFB63C', '#FF8A1F'])
    parts.append(f'<path d="M {x:.1f} {y:.1f} Q {x+length/2:.1f} {y+bend:.1f} {x+length:.1f} {y+random.uniform(-10,10):.1f}" fill="none" stroke="{color}" stroke-width="{random.uniform(0.8,3.4):.1f}" opacity="{random.uniform(0.08,0.32):.3f}"/>')
# Darker sunspots, kept sparse.
for i in range(14):
    x = random.uniform(0, w)
    y = random.uniform(0, h)
    r = random.uniform(3, 12)
    parts.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r:.1f}" ry="{r*0.55:.1f}" fill="#8E3E13" opacity="{random.uniform(0.18,0.42):.3f}"/>')
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">' + ''.join(parts) + '</svg>'
Path('/private/tmp/sun-equirectangular.svg').write_text(svg, encoding='utf-8')
print('sun svg bytes', len(svg))

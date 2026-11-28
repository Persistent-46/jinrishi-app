from PIL import Image, ImageDraw
from pathlib import Path

base = Path(__file__).resolve().parent
art = base / 'art'
art.mkdir(parents=True, exist_ok=True)
size = 512
img = Image.new('RGBA', (size, size), (0, 0, 0, 0))

grad = Image.new('RGB', (size, size))
gd = ImageDraw.Draw(grad)
top = (60, 112, 86)
bottom = (39, 78, 56)
for y in range(size):
    t = y / (size - 1)
    c = tuple(round(top[i] * (1 - t) + bottom[i] * t) for i in range(3))
    gd.line([(0, y), (size, y)], fill=c)

mask = Image.new('L', (size, size), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle([0, 0, size - 1, size - 1], radius=112, fill=255)
img.paste(grad, (0, 0), mask)

d = ImageDraw.Draw(img)
points = [(150, 272), (230, 352), (382, 170)]
width = 58
for i in range(len(points) - 1):
    d.line([points[i], points[i + 1]], fill=(251, 248, 238, 255), width=width)
for p in points:
    r = width // 2
    d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=(251, 248, 238, 255))

highlight = Image.new('RGBA', (size, size), (0, 0, 0, 0))
hd = ImageDraw.Draw(highlight)
hd.ellipse([-150, -250, 330, 230], fill=(255, 255, 255, 16))
img = Image.alpha_composite(img, highlight)

img.save(art / 'icon-master.png')
for folder, px in [('mipmap-mdpi', 48), ('mipmap-hdpi', 72), ('mipmap-xhdpi', 96),
                   ('mipmap-xxhdpi', 144), ('mipmap-xxxhdpi', 192)]:
    target = base / 'app' / 'res' / folder
    target.mkdir(parents=True, exist_ok=True)
    img.resize((px, px), Image.LANCZOS).save(target / 'ic_launcher.png')
print('icons generated')

from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

base = Path(__file__).resolve().parent.parent / 'shots'
items = [
    ('demo-main.png', '主界面'),
    ('demo-priority.png', '任务优先级'),
    ('demo-done.png', '已完成恢复'),
]
thumb_w, thumb_h = 390, 844
pad, gap, label_h = 26, 22, 42
bg = (30, 36, 31)
W = pad * 2 + thumb_w * 3 + gap * 2
H = pad * 2 + label_h + thumb_h
canvas = Image.new('RGB', (W, H), bg)
draw = ImageDraw.Draw(canvas)
font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc', 19)

for i, (name, label) in enumerate(items):
    im = Image.open(base / name).convert('RGB').resize((thumb_w, thumb_h), Image.LANCZOS)
    x = pad + i * (thumb_w + gap)
    y = pad + label_h
    mask = Image.new('L', (thumb_w, thumb_h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, thumb_w - 1, thumb_h - 1], radius=18, fill=255)
    canvas.paste(im, (x, y), mask)
    draw.text((x + 4, pad + 4), label, font=font, fill=(231, 228, 218))

out = base / 'demo-overview.png'
canvas.save(out, quality=95)
print(out, canvas.size)

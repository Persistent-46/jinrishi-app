from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path

base = Path(__file__).resolve().parent.parent
raw = base / 'promo' / 'raw'
out = base / 'promo'
out.mkdir(parents=True, exist_ok=True)

W, H = 1080, 1440
BG = (245, 241, 232)
INK = (31, 37, 31)
MUTED = (111, 117, 106)
GREEN = (47, 95, 71)
SOFT = (223, 233, 223)
AMBER = (169, 111, 55)
WHITE = (255, 252, 245)

font_bold = r'C:\Windows\Fonts\msyhbd.ttc'
font_regular = r'C:\Windows\Fonts\msyh.ttc'

def F(path, size):
    return ImageFont.truetype(path, size)

def shadowed_screenshot(img, width):
    h = round(img.height * width / img.width)
    shot = img.convert('RGB').resize((width, h), Image.LANCZOS)
    mask = Image.new('L', (width, h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, width - 1, h - 1], radius=30, fill=255)
    shot = shot.convert('RGBA')
    shadow = Image.new('RGBA', (width + 80, h + 80), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle([40, 46, 40 + width, 46 + h], radius=30, fill=(30, 40, 30, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    return shot, mask, shadow

canvas = Image.new('RGB', (W, H), BG)
# ambient color
amb = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ad = ImageDraw.Draw(amb)
ad.ellipse([640, -260, 1280, 620], fill=(151, 190, 160, 55))
ad.ellipse([-320, 920, 420, 1600], fill=(219, 185, 140, 45))
amb = amb.filter(ImageFilter.GaussianBlur(110))
canvas = Image.alpha_composite(canvas.convert('RGBA'), amb).convert('RGB')
d = ImageDraw.Draw(canvas)

# brand
icon = Image.open(base / 'android' / 'art' / 'icon-master.png').convert('RGBA').resize((88, 88), Image.LANCZOS)
canvas.paste(icon, (64, 66), icon)
d.text((176, 86), '今日事', font=F(font_bold, 38), fill=INK)
d.text((178, 137), 'JINRISHI  ·  ANDROID', font=F(font_regular, 13), fill=(154, 160, 149))

# headline
d.text((64, 218), '把今天，', font=F(font_bold, 70), fill=INK)
d.text((64, 304), '过明白一点', font=F(font_bold, 70), fill=GREEN)
d.text((68, 414), '每日任务 · 课程表 · 考研倒计时', font=F(font_regular, 25), fill=MUTED)
d.text((68, 458), '没有网络权限，也没有广告', font=F(font_regular, 21), fill=(126, 132, 121))

# feature pills
pills = [('离线', 112), ('无广告', 132), ('课表导入', 158), ('本地备份', 158)]
x, y = 68, 520
for label, width in pills:
    if x + width > 470:
        x = 68
        y += 58
    d.rounded_rectangle([x, y, x + width, y + 42], radius=21, fill=SOFT)
    d.text((x + 19, y + 10), label, font=F(font_regular, 19), fill=GREEN)
    x += width + 14

d.text((68, 642), 'Android 7.0+   ·   73 KB   ·   开源免费', font=F(font_regular, 18), fill=(154, 160, 149))

# quiet quote
d.text((68, 760), '“做完一件，', font=F(font_regular, 30), fill=GREEN)
d.text((68, 804), '心里就轻一点”', font=F(font_regular, 30), fill=GREEN)

# QR card
qr = Image.open(base / '下载二维码.png').convert('RGB').resize((160, 160), Image.LANCZOS)
d.rounded_rectangle([64, 1034, 466, 1272], radius=26, fill=WHITE)
canvas.paste(qr, (84, 1060))
d.text((264, 1072), '扫码下载', font=F(font_bold, 28), fill=INK)
d.text((266, 1118), 'Android 安装包', font=F(font_regular, 18), fill=MUTED)
d.text((266, 1150), 'GitHub Releases', font=F(font_regular, 17), fill=GREEN)
d.text((266, 1180), 'Persistent-46/', font=F(font_regular, 15), fill=(154, 160, 149))
d.text((266, 1204), 'jinrishi-app', font=F(font_regular, 15), fill=(154, 160, 149))
d.text((266, 1234), '开源 · MIT', font=F(font_regular, 15), fill=(154, 160, 149))

# phone
img = Image.open(raw / 'main-light.png')
pw = 540
ph = round(img.height * pw / img.width)
shot, mask, shadow = shadowed_screenshot(img, pw)
px, py = 500, 112
canvas.paste(shadow, (px - 40, py - 46), shadow)
canvas.paste(shot, (px, py), mask)

d.text((64, 1368), 'github.com/Persistent-46/jinrishi-app', font=F(font_regular, 16), fill=(154, 160, 149))

cover = out / 'cover.png'
canvas.save(cover, quality=95)
print('saved', cover)

from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent / 'shots'
im = Image.open(base / 'demo-main.png').convert('RGB')
# Crop the exam card with a little breathing room.
crop = im.crop((18, 570, 762, 728))
crop.save(base / 'demo-exam-card.png', quality=95)
print(crop.size)

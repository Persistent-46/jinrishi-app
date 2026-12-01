from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent / 'shots'
im = Image.open(base / 'demo-priority.png').convert('RGB')
crop = im.crop((18, 1040, 762, 1688))
crop.save(base / 'demo-priority-crop.png', quality=95)
print(crop.size)

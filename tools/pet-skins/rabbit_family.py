# -*- coding: utf-8 -*-
"""Overview images for the rabbit pets: the family portrait (all looks + 白襪子 close-up) and,
when photos are given, 白襪子 next to the real rabbit for checking the markings.
Run: python tools/pet-skins/rabbit_family.py <out_dir> [photo1 photo2]"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
R = os.path.join(ROOT, 'assets', 'pets', 'rabbit')
skins = json.load(open(os.path.join(os.path.dirname(__file__), 'rabbit_skins.json'), encoding='utf-8'))
LOOKS = [('white', '白雪（原色）', '立耳', '解鎖 120')] + [(s['id'], s['name'], s['ear'], str(s['cost'])) for s in skins]
F = lambda n: ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', n)
BG, PANEL, GOLD, TXT, DIM = (40, 32, 58), (58, 48, 82), (255, 207, 74), (236, 228, 246), (170, 160, 190)


def frame(rid, pose, size):
    return Image.open(os.path.join(R, rid, pose + '.png')).convert('RGBA').resize((size, size), Image.NEAREST)


def family(out):
    cell, cols = 210, 5
    W = cols * cell + 40 + 470; H = 120 + 2 * (cell + 70) + 70
    im = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(im)
    d.text((24, 22), '刷題地牢・兔子全家福', fill=GOLD, font=F(40))
    d.text((24, 76), '小兔子「兔兔」10 種外觀（立耳 7、垂耳 3）＋ 特別款「白襪子」', fill=DIM, font=F(22))
    for i, (rid, name, ear, cost) in enumerate(LOOKS):
        x = 20 + (i % cols) * cell; y = 120 + (i // cols) * (cell + 70)
        d.rounded_rectangle([x + 4, y, x + cell - 8, y + cell + 62], 8, fill=PANEL)
        im.alpha_composite(frame(rid, 'idle0', 180), (x + 11, y + 4))
        d.text((x + cell // 2 - 2, y + cell - 12), name, fill=TXT, font=F(22), anchor='mt')
        d.text((x + cell // 2 - 2, y + cell + 18), f'{ear}・{cost}', fill=DIM, font=F(18), anchor='mt')
    # 白襪子 close-up
    x0 = cols * cell + 40; y0 = 120
    d.rounded_rectangle([x0, y0, W - 20, H - 30], 12, fill=(70, 56, 30), outline=GOLD, width=4)
    d.text((x0 + 22, y0 + 16), '【特別款】', fill=GOLD, font=F(24))
    d.text((x0 + 22, y0 + 50), '白襪子', fill=(255, 240, 200), font=F(44))
    im.alpha_composite(frame('socks', 'idle0', 300), (x0 + 75, y0 + 92))
    for j, pose in enumerate(['happy', 'blink', 'sleep', 'surprise']):
        im.alpha_composite(frame('socks', pose, 100), (x0 + 18 + j * 106, y0 + 392))
    d.multiline_text((x0 + 22, y0 + 500), '藍灰色身體、鼻樑一道白、\n白胸口、四隻白腳（白襪子）\n所有存檔免費擁有', fill=TXT, font=F(22), spacing=8)
    im.convert('RGB').save(out)


def compare(out, photos):
    H = 620; tiles = []
    for p in photos:
        ph = Image.open(p).convert('RGB'); ph.thumbnail((10000, H)); tiles.append(ph)
    sp = Image.new('RGB', (H, H), (235, 225, 210)); s = frame('socks', 'idle0', H); sp.paste(s, (0, 0), s)
    W = sum(t.width for t in tiles) + H + 20 * (len(tiles) + 2)
    im = Image.new('RGB', (W, H + 110), BG); d = ImageDraw.Draw(im)
    d.text((20, 18), '白襪子：照片 vs 遊戲像素圖（花色對照：鼻樑白紋、白胸、四隻白腳、藍灰身體、立耳）', fill=GOLD, font=F(26))
    x = 20
    for t in tiles + [sp]:
        im.paste(t, (x, 80)); x += t.width + 20
    im.save(out)


if __name__ == '__main__':
    out = sys.argv[1]
    family(os.path.join(out, '全家福.png'))
    if len(sys.argv) > 2: compare(os.path.join(out, '白襪子_照片對照.png'), sys.argv[2:])
    print('ok')

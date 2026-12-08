#!/usr/bin/env python3
"""把演示片里的五个动态项各切四帧，裁到看得清的地方，拼成 docs/verify/30-dynamics.png。
   时间点按 tools/make-demo.py 的片段顺序算（8fps）：intro 3.0 + home 2.5 + sky 9.75 +
   order 10.0 + capture 6.75 + combo 7.0 + check 4.25 + night 11.125 …… 改了片段顺序或时长，
   这里的 BASE_* 要跟着改（当前对应 1.5.1 版 87.6s 的片子）。
   用法：python3 tools/dynamics-strip.py"""
import os
import subprocess
import tempfile
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
MP4 = os.path.join(HERE, '..', 'docs', 'demo.mp4')
OUT = os.path.join(HERE, '..', 'docs', 'verify', '30-dynamics.png')

BASE = {'order': 15.25, 'capture': 25.25, 'combo': 32.0, 'check': 39.0, 'night': 43.25}

# 每行：标题 / 片段 / 帧号（相对该片段）/ 裁剪框（看清这个动作的那一块）
ROWS = [
    ('Move animation — the piece hops on an arc', 'order', [25, 26, 27, 30], (10, 330, 380, 700)),
    ('Capture — landing, toppled piece, shards', 'capture', [21, 22, 23, 24], (118, 328, 262, 472)),
    ('Double capture — centre-screen callout', 'combo', [27, 28, 29, 32], (10, 200, 380, 620)),
    ('Check — red ring + king pulse', 'check', [0, 2, 5, 9], (10, 420, 300, 700)),
    ('Screen transition — veil down, swap, veil up', 'night', [0, 2, 3, 5], (0, 0, 390, 844)),
]

TW, TH = 196, 280
PAD = 12
LABEL = 292


def frame(t, path):
    subprocess.run(['ffmpeg', '-y', '-ss', '%.3f' % (t + 0.012), '-i', MP4, '-frames:v', '1', path],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    return Image.open(path).convert('RGB')


def main():
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
    small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    cols = 4
    W = LABEL + cols * (TW + PAD) + PAD
    H = PAD + len(ROWS) * (TH + PAD + 36)
    img = Image.new('RGB', (W, H), (7, 11, 26))
    d = ImageDraw.Draw(img)
    tmp = tempfile.mkdtemp()
    for r, (label, clip, idxs, box) in enumerate(ROWS):
        y = PAD + r * (TH + PAD + 36)
        base = BASE[clip]
        d.text((PAD, y + 8), label, font=font, fill=(232, 197, 122))
        d.text((PAD, y + 30), 'demo.mp4  ' + clip, font=small, fill=(150, 160, 185))
        d.text((PAD, y + 46), 'frames %d-%d @8fps' % (idxs[0], idxs[-1]), font=small, fill=(150, 160, 185))
        for c, i in enumerate(idxs):
            t = base + i / 8.0
            src = frame(t, os.path.join(tmp, 'f%d-%d.png' % (r, c))).crop(box)
            # 等比缩放后居中放进同一尺寸的格子，避免不同裁剪框把棋子拉变形
            k = min(TW / src.width, TH / src.height)
            im = src.resize((max(1, int(src.width * k)), max(1, int(src.height * k))), Image.LANCZOS)
            tile = Image.new('RGB', (TW, TH), (4, 7, 18))
            tile.paste(im, ((TW - im.width) // 2, (TH - im.height) // 2))
            x = LABEL + c * (TW + PAD)
            img.paste(tile, (x, y + 22))
            d.text((x + 2, y + TH + 26), '%.2fs' % t, font=small, fill=(150, 160, 185))
    img.save(OUT)
    print(OUT, img.size, '%.1f MB' % (os.path.getsize(OUT) / 1e6))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""把 /tmp/demo 下的帧序列拼成 docs/demo.mp4 与四支 GIF。
   帧由 tools/demo-capture.cjs 逐帧截取（沙箱约 1fps，实时录屏不可能流畅）。
   用法：python3 tools/make-demo.py [fps] [--chapters]    # 默认 8fps，只出 mp4 + 首图 gif；
        加 --chapters 额外生成四支 6-8 MB 的分章 gif（不进仓库）
"""
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = '/tmp/demo'
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'docs'))
FPS = int(next((a for a in sys.argv[1:] if a.isdigit()), 8))
W, H = 390, 844
TMP = '/tmp/demo-build'

CLIPS = ['00-home', '10-sky', '01-order', '02-capture', '09-combo', '03-check',
         '04-night', '05-lesson', '06-settings', '07-mate', '08-undo']
GROUPS = [(1, 2, 3), (4, 5), (6, 7), (8, 9, 10, 11)]  # 四支 GIF 各含哪些片段（序号对应上面的 CLIPS）


def font(size, serif=False):
    path = ('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf' if serif
            else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
    return ImageFont.truetype(path, size)


def card(title, sub, lines, path):
    """片头 / 片尾卡：和游戏同一套深蓝底 + 金线。"""
    img = Image.new('RGB', (W, H), (7, 11, 26))
    d = ImageDraw.Draw(img)
    for y in range(H):
        k = y / H
        d.line([(0, y), (W, y)], fill=(int(7 + 10 * k), int(11 + 14 * k), int(26 + 24 * k)))
    f1, f2, f3 = font(30, True), font(14), font(11)
    total = len(title) * 40 + 56 + len(lines) * 22
    y = (H - total) // 2
    d.line([(W // 2 - 30, y - 26), (W // 2 + 30, y - 26)], fill=(232, 197, 122), width=1)
    for ln in title:
        d.text(((W - d.textlength(ln, font=f1)) / 2, y), ln, font=f1, fill=(246, 234, 208))
        y += 40
    y += 14
    d.text(((W - d.textlength(sub, font=f2)) / 2, y), sub, font=f2, fill=(157, 199, 200))
    y += 40
    for ln in lines:
        d.text(((W - d.textlength(ln, font=f3)) / 2, y), ln, font=f3, fill=(214, 204, 182))
        y += 22
    d.line([(W // 2 - 30, y + 18), (W // 2 + 30, y + 18)], fill=(232, 197, 122), width=1)
    img.save(path)
    return path


def sh(args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)


def encode_frames(src, out):
    sh(['ffmpeg', '-y', '-framerate', str(FPS), '-i', os.path.join(src, 'f%04d.png'),
        '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium',
        '-movflags', '+faststart', out])
    return out


def encode_still(png, out, secs):
    sh(['ffmpeg', '-y', '-loop', '1', '-framerate', str(FPS), '-t', str(secs), '-i', png,
        '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium',
        '-movflags', '+faststart', out])
    return out


def concat(parts, out):
    listing = out + '.txt'
    with open(listing, 'w') as f:
        for p in parts:
            f.write("file '%s'\n" % p)
    sh(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', listing, '-c', 'copy', out])
    os.remove(listing)
    return out


def make_gif(mp4, out, fps=6, width=360):
    pal = out + '.pal.png'
    sh(['ffmpeg', '-y', '-i', mp4, '-vf', f'fps={fps},scale={width}:-1:flags=lanczos,palettegen', pal])
    sh(['ffmpeg', '-y', '-i', mp4, '-i', pal, '-lavfi',
        f'fps={fps},scale={width}:-1:flags=lanczos [x]; [x][1:v] paletteuse', out])
    os.remove(pal)


def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                        '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def main():
    os.makedirs(TMP, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)

    parts = [encode_still(card(['Starry Chess'], '3D chess where only the clock moves',
                               ['no turns  ·  ten languages', 'static folder, no build step'],
                               os.path.join(TMP, 'intro.png')),
                          os.path.join(TMP, 'p00.mp4'), 3)]

    for i, name in enumerate(CLIPS, start=1):
        src = os.path.join(ROOT, name)
        n = len([f for f in os.listdir(src) if f.endswith('.png')]) if os.path.isdir(src) else 0
        if not n:
            print('skip %s（没有帧）' % name)
            continue
        parts.append(encode_frames(src, os.path.join(TMP, 'p%02d.mp4' % i)))
        print('%s: %d 帧 = %.1fs' % (name, n, n / FPS))

    parts.append(encode_still(card(['Starry Chess'], 'MIT  ·  three.js r160',
                                   ['github.com/bosekongyu1/starry-chess'],
                                   os.path.join(TMP, 'outro.png')),
                              os.path.join(TMP, 'p99.mp4'), 4))

    final = concat(parts, os.path.join(OUT, 'demo.mp4'))
    print('docs/demo.mp4  %.1fs  %.1f MB' % (duration(final), os.path.getsize(final) / 1e6))

    # 分章 GIF 不进仓库（每支 6-8 MB，README 只用首图与 mp4）；需要时加 --chapters 现生成
    for k, group in enumerate(GROUPS, start=1):
        if '--chapters' not in sys.argv:
            break
        sub = [os.path.join(TMP, 'p%02d.mp4' % i) for i in group]
        sub = [p for p in sub if os.path.exists(p)]
        if len(sub) < 2 and len(group) > 1:
            continue
        merged = concat(sub, os.path.join(TMP, 'g%d.mp4' % k))
        out = os.path.join(OUT, 'demo-%d.gif' % k)
        make_gif(merged, out)
        print('docs/demo-%d.gif  %.1fs  %.1f MB' % (k, duration(merged), os.path.getsize(out) / 1e6))

    # README 首图：只取首页 + 行动序两段，小一号，免得仓库首页被十几兆的 gif 拖住
    hero = concat([os.path.join(TMP, 'p01.mp4'), os.path.join(TMP, 'p02.mp4')],
                  os.path.join(TMP, 'hero.mp4'))
    make_gif(hero, os.path.join(OUT, 'demo.gif'), fps=5, width=280)
    print('docs/demo.gif  %.1fs  %.1f MB' % (duration(hero),
                                            os.path.getsize(os.path.join(OUT, 'demo.gif')) / 1e6))


if __name__ == '__main__':
    main()

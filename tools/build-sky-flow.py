#!/usr/bin/env python3
"""
从《星月夜》扫描件里量出「笔触方向场」，给 background shader 用。

输出:
  assets/sky-flow.jpg   512x512, R/G = 笔触切向单位向量(uv 空间, 已编码到 0..1), B = 该处方向的可信度
  /tmp/flow-overlay.png 抽检图: 原图 + 红色短线段(方向) + 绿圈(自动找到的涡旋中心)

用法: python3 tools/build-sky-flow.py
"""
import math, sys
import numpy as np
from PIL import Image, ImageDraw

SRC = 'assets/sky-starry-4096.jpg'
OUT = 'assets/sky-flow.jpg'
ANALYZE_W = 1024          # 分析分辨率(1024 够, 弧线尺度远大于此)
OUT_SIZE = 512            # 输出的方向场分辨率

def gaussian_blur(a, sigma):
    """分离式高斯模糊, reflect 边界。a: 2D float32"""
    if sigma <= 0:
        return a
    rad = max(1, int(round(sigma * 3)))
    x = np.arange(-rad, rad + 1, dtype=np.float32)
    k = np.exp(-(x * x) / (2 * sigma * sigma))
    k /= k.sum()
    pad = np.pad(a, ((0, 0), (rad, rad)), mode='reflect')
    out = np.zeros_like(a)
    for i, w in enumerate(k):
        out += w * pad[:, i:i + a.shape[1]]
    pad = np.pad(out, ((rad, rad), (0, 0)), mode='reflect')
    out = np.zeros_like(a)
    for i, w in enumerate(k):
        out += w * pad[i:i + a.shape[0], :]
    return out

def main():
    im = Image.open(SRC).convert('L')
    W, H = im.width, im.height
    aw = ANALYZE_W
    ah = int(round(H * aw / W))
    g = np.asarray(im.resize((aw, ah), Image.LANCZOS), dtype=np.float32) / 255.0
    print(f'源图 {W}x{H} → 分析 {aw}x{ah}')

    # 1. 轻度去噪：压掉画布颗粒与单笔触的抖动，保留弧线的整体走向
    g = gaussian_blur(g, 2.2)
    # 2. 梯度 + 结构张量：张量的主方向 ⊥ 笔触，转 90° 就是笔触切向
    gy, gx = np.gradient(g)          # np.gradient 对轴 0 是行(y), 轴 1 是列(x)
    S = 26.0                          # 张量平滑尺度: 一个区域内若干笔触的公共走向
    Jxx = gaussian_blur(gx * gx, S)
    Jxy = gaussian_blur(gx * gy, S)
    Jyy = gaussian_blur(gy * gy, S)
    ang = 0.5 * np.arctan2(2.0 * Jxy, Jxx - Jyy)     # 梯度主方向
    coh = np.sqrt((Jxx - Jyy) ** 2 + 4.0 * Jxy ** 2) / (Jxx + Jyy + 1e-6)

    # 3. 切向 = 梯度方向 + 90°，用二倍角表示做一次大尺度平滑，弧线才连得起来
    phi = ang + math.pi / 2.0
    c2 = gaussian_blur(np.cos(2 * phi), 22.0)
    s2 = gaussian_blur(np.sin(2 * phi), 22.0)
    phi_s = 0.5 * np.arctan2(s2, c2)
    coh_s = np.sqrt(c2 * c2 + s2 * s2)                 # 二倍角场的长度 = 方向一致度
    coh_s = np.clip(gaussian_blur(coh, 18.0) * 1.35, 0.0, 1.0)  # 用张量相干度当可信度: 平涂处低, 笔触密处高
    tx = np.cos(phi_s)               # 列方向分量(+x 向右)
    ty_row = np.sin(phi_s)           # 行方向分量(+ 向下)
    print(f'方向场: coherence 均值 {coh_s.mean():.3f} 中位 {np.median(coh_s):.3f}')

    # 4. 找涡旋中心: 切向场的旋度极值(旋转最集中的地方)
    dty_dx = np.gradient(ty_row, axis=1)
    dtx_dy = np.gradient(tx, axis=0)
    curl = dty_dx - dtx_dy
    curl_w = np.abs(curl) * (0.35 + 0.65 * coh_s)
    curl_w = gaussian_blur(curl_w, 9.0)
    flat = curl_w.ravel()
    order = np.argsort(flat)[::-1]
    centers = []
    for idx in order:
        y, x = divmod(int(idx), aw)
        if flat[idx] <= 0:
            break
        if all((x - cx) ** 2 + (y - cy) ** 2 > (0.22 * aw) ** 2 for cx, cy, _ in centers):
            centers.append((x, y, float(flat[idx])))
        if len(centers) >= 5:
            break
    print('涡旋中心(分析分辨率 px, 强度):')
    for x, y, s in centers:
        print(f'  ({x:4d},{y:4d})  uv=({x/aw:.4f},{1-y/ah:.4f})  {s:.4f}  sign={"+" if curl[y,x]>0 else "-"}')

    # 5. 输出方向场: R/G = 切向(uv 空间, 编码 0..1), B = 可信度
    #    行索引向下 = uv.y 向下, 但贴图 flipY 后 uv.y 向上, 所以 y 分量取反
    tu = tx / aw                     # 像素步长 → uv 步长
    tv = -ty_row / ah
    n = np.sqrt(tu * tu + tv * tv) + 1e-9
    tu, tv = tu / n, tv / n
    size = OUT_SIZE
    def to_out(a, resample=Image.BILINEAR):
        img = Image.fromarray(np.clip(a, 0, 1).astype(np.float32), mode='F')
        return np.asarray(img.resize((size, size), resample), dtype=np.float32)
    R = to_out(tu * 0.5 + 0.5)
    G = to_out(tv * 0.5 + 0.5)
    B = to_out(coh_s)
    arr = np.stack([R, G, B], axis=-1)
    Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode='RGB').save(
        OUT, quality=92, subsampling=0, optimize=True)
    print(f'写出 {OUT}')

    # 6. 抽检图
    prev = im.resize((aw, ah), Image.LANCZOS).convert('RGB')
    dr = ImageDraw.Draw(prev)
    step = 34
    for y in range(step // 2, ah, step):
        for x in range(step // 2, aw, step):
            L = 15 * float(coh_s[y, x])
            if L < 3:
                continue
            dr.line([x, y, x + tx[y, x] * L, y + ty_row[y, x] * L], fill=(255, 80, 60), width=2)
    for x, y, s in centers:
        dr.ellipse([x - 9, y - 9, x + 9, y + 9], outline=(60, 255, 120), width=3)
    prev.save('/tmp/flow-overlay.png')
    print('抽检图 /tmp/flow-overlay.png')

if __name__ == '__main__':
    main()

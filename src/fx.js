/* ============================================================
   吃子特效：每种棋子一套（兵尘土 / 马月牙 / 象光柱 / 车冲击波 / 后星爆 / 王蚀日）
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

function dotTex(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c) / c;
      const a = Math.max(0, 1 - d);
      const i = (y * size + x) * 4;
      data[i] = 255; data[i + 1] = 246; data[i + 2] = 226;
      data[i + 3] = Math.round(a * a * a * 255);
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

const SPRITE = dotTex(64);

const CFG = {
  p: { n: 16, spd: 1.5, up: 2.2, life: 0.62, size: 0.14, color: 0xd9c9a6, ring: false },
  n: { n: 26, spd: 3.0, up: 1.4, life: 0.72, size: 0.13, color: 0xbfe4ff, crescent: true },
  b: { n: 22, spd: 1.1, up: 4.2, life: 0.95, size: 0.15, color: 0xd8f4ff, beam: true },
  r: { n: 30, spd: 3.4, up: 2.6, life: 0.85, size: 0.17, color: 0xffd9a0, shock: true },
  q: { n: 58, spd: 3.8, up: 3.2, life: 1.15, size: 0.18, color: 0xa8f0ff, big: true },
  k: { n: 40, spd: 2.4, up: 3.0, life: 1.3, size: 0.2, color: 0xff6b7a, eclipse: true },
};

export function createFX(scene) {
  const bursts = [];
  const rings = [];

  /* ------- 粒子 ------- */
  function particles(pos, cfg, colorHex) {
    const n = cfg.n;
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    const v = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.14;
      p[i * 3] = pos.x + Math.cos(a) * r;
      p[i * 3 + 1] = pos.y + 0.25 + Math.random() * 0.3;
      p[i * 3 + 2] = pos.z + Math.sin(a) * r;
      const s = cfg.spd * (0.45 + Math.random());
      v[i * 3] = Math.cos(a) * s;
      v[i * 3 + 1] = cfg.up * (0.2 + Math.random() * 0.9);
      v[i * 3 + 2] = Math.sin(a) * s;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({
      size: cfg.size,
      map: SPRITE,
      color: colorHex || cfg.color,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    bursts.push({ pts, geo, mat, vel: v, life: 0, max: cfg.life, cfg });
  }

  /* ------- 地面冲击环 ------- */
  function shock(pos, color, radius, dur, thick) {
    const geo = new THREE.RingGeometry(0.2, 0.2 + (thick || 0.06), 48);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, 0.03, pos.z);
    scene.add(m);
    rings.push({ m, mat, life: 0, max: dur, radius, geo });
  }

  /* ------- 光柱 ------- */
  function beam(pos, color) {
    const geo = new THREE.CylinderGeometry(0.18, 0.05, 4.2, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos.x, 2.1, pos.z);
    scene.add(m);
    rings.push({ m, mat, life: 0, max: 0.55, radius: 0, geo, spin: 0 });
  }

  /* ------- 月牙刀光 ------- */
  function crescent(pos, color) {
    const geo = new THREE.TorusGeometry(0.5, 0.05, 6, 28, Math.PI * 1.15);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos.x, 0.6, pos.z);
    m.rotation.set(Math.PI / 2.4, 0.6, 0);
    scene.add(m);
    rings.push({ m, mat, life: 0, max: 0.42, radius: 0, geo, spin: 6 });
  }

  /* ------- 蚀日圆盘 ------- */
  function eclipse(pos, color) {
    const geo = new THREE.CircleGeometry(0.45, 40);
    const mat = new THREE.MeshBasicMaterial({ color: 0x2a0a2e, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos.x, 0.75, pos.z);
    scene.add(m);
    rings.push({ m, mat, life: 0, max: 0.85, radius: 2.4, geo, face: true, color: new THREE.Color(color) });
  }

  function spawn(type, pos, colorHex) {
    const cfg = CFG[type] || CFG.p;
    particles(pos, cfg, colorHex);
    if (cfg.shock) shock(pos, colorHex || 0xffc978, 2.6, 0.6, 0.09);
    if (cfg.big) {
      shock(pos, 0xa8f0ff, 3.2, 0.7, 0.05);
      shock(pos, 0xfff2c8, 1.6, 0.45, 0.14);
    }
    if (cfg.beam) beam(pos, colorHex || 0xd8f4ff);
    if (cfg.crescent) crescent(pos, colorHex || 0xbfe4ff);
    if (cfg.eclipse) {
      eclipse(pos, colorHex || 0xff6b7a);
      shock(pos, 0xff6b7a, 3.0, 0.9, 0.07);
    }
    if (type === 'p') shock(pos, 0xd9c9a6, 1.1, 0.35, 0.03);
  }

  let time = 0;
  function update(dt) {
    time += dt;
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      const k = b.life / b.max;
      const arr = b.geo.attributes.position.array;
      for (let j = 0; j < b.vel.length; j += 3) {
        arr[j] += b.vel[j] * dt;
        arr[j + 1] += b.vel[j + 1] * dt;
        arr[j + 2] += b.vel[j + 2] * dt;
        b.vel[j + 1] -= 6.2 * dt;
        b.vel[j] *= 1 - 1.6 * dt;
        b.vel[j + 2] *= 1 - 1.6 * dt;
      }
      b.geo.attributes.position.needsUpdate = true;
      b.mat.opacity = Math.max(0, 1 - k * k);
      b.mat.size = b.cfg.size * (1 + k * 0.6);
      if (k >= 1) {
        scene.remove(b.pts);
        b.geo.dispose();
        b.mat.dispose();
        bursts.splice(i, 1);
      }
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life += dt;
      const k = r.life / r.max;
      if (r.face) {
        r.m.scale.setScalar(1 + k * r.radius);
        r.mat.opacity = Math.max(0, 0.9 * (1 - k));
        r.m.lookAt(r.m.position.x, r.m.position.y + 12, r.m.position.z + 0.001);
      } else if (r.spin) {
        r.m.rotation.z += dt * r.spin;
        r.m.scale.setScalar(1 + k * 0.9);
        r.mat.opacity = Math.max(0, 1 - k * k);
      } else if (r.radius) {
        const s = 1 + k * r.radius;
        r.m.scale.setScalar(s);
        r.mat.opacity = Math.max(0, 0.9 * (1 - k));
      } else {
        r.mat.opacity = Math.max(0, 0.75 * (1 - k));
        r.m.scale.set(1, 1 - k * 0.15, 1);
      }
      if (k >= 1) {
        scene.remove(r.m);
        r.geo.dispose();
        r.mat.dispose();
        rings.splice(i, 1);
      }
    }
  }

  /* 终局庆祝：整盘洒一层星光，约一秒（只是粒子，不碰任何规则） */
  function celebrate(positions) {
    const spot = positions && positions.length ? positions : [{ x: 0, y: 0, z: 0 }];
    for (let i = 0; i < spot.length; i++) {
      const p = spot[i];
      particles(p, { n: 12, spd: 1.1, up: 3.4, life: 1.05, size: 0.15, color: 0xffeab8 }, 0xfff3d0);
      if (i % 2 === 0) shock(p, 0xffe9b0, 1.5, 0.55, 0.06);
    }
  }

  /* 全盘环境星光：终局时整块棋盘一起呼吸，不是只在英雄格附近堆光。
     spots 是 64 个格心的坐标，每格撒几粒，合起来就是均匀的一层。 */
  function ambient(spots, opts) {
    const o = opts || {};
    if (!spots || !spots.length) return;
    const n = o.n || 4;
    const life = o.life || 1.25;
    for (let i = 0; i < spots.length; i++) {
      particles(spots[i], { n, spd: 0.5, up: 2.4, life, size: 0.12, color: 0xffeec8 }, 0xfff6dd);
    }
  }

  /* 终局的主角：最后一手（尤其是最后一吃）的那枚棋子脚下开花。
     以前是固定拿 sq += 4 的十六个格子撒星光 —— 那是「a 列一竖排」的来历。 */
  function hero(pos, opts) {
    const o = opts || {};
    const weight = Math.max(0, Math.min(1, o.weight == null ? 0.5 : o.weight));
    particles(pos, {
      n: Math.round(38 + 34 * weight),
      spd: 1.9 + 1.4 * weight,
      up: 4.0 + 2.2 * weight,
      life: 1.15 + 0.35 * weight,
      size: 0.16 + 0.04 * weight,
      color: 0xffeab8,
    }, o.color || 0xfff3d0);
    shock(pos, 0xffe9b0, 2.6 + 1.4 * weight, 0.85, 0.05);
    shock(pos, 0xfff6da, 1.5, 0.55, 0.10);
    if (weight > 0.55) {
      shock(pos, 0x9fe6ff, 1.1, 0.42, 0.14);
      crescent(pos, 0xffe9b0);
    }
  }

  return { spawn, celebrate, hero, ambient, update, get count() { return bursts.length + rings.length; } };
}

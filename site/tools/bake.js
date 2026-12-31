// Bakes the two wireframe bodies into js/mesh.js. Run: node tools/bake.js
// A shape is described as a distance field, points are scattered evenly over its
// surface, and near neighbours are joined into a mesh.
const fs = require('fs'), path = require('path');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const CB = {
  smooth: (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); },
  rng: seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
};
{
  const { sqrt, abs, max, min, hypot } = Math;
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const ball = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
  const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
    x -= cx; y -= cy; z -= cz;
    const a = hypot(x / rx, y / ry, z / rz), b = hypot(x / rx / rx, y / ry / ry, z / rz / rz);
    return b ? a * (a - 1) / b : -min(rx, ry, rz);
  };
  const limb = (x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az;
    const t = min(1, max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
    return hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
  };

  // Scatter points at least gap(x,y,z) apart, then link neighbours that face the same way.
  const build = ({ sdf, box, gap, keep, reach = 1.75, links = 7, seed = 7, tries = 60000, group }) => {
    const rand = CB.rng(seed), pts = [], nor = [], gaps = [], cell = 0.05, grid = new Map();
    const key = (x, y, z) => ((x / cell + 512) | 0) * 1048576 + ((y / cell + 512) | 0) * 1024 + ((z / cell + 512) | 0);
    const near = (x, y, z, r, fn) => {
      const n = Math.ceil(r / cell);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
        const g = grid.get(key(x + i * cell, y + j * cell, z + k * cell));
        if (g) for (const q of g) if (fn(q) === false) return false;
      }
      return true;
    };
    const e = 0.004;
    for (let t = 0; t < tries; t++) {
      let x = box[0] + rand() * (box[3] - box[0]), y = box[1] + rand() * (box[4] - box[1]), z = box[2] + rand() * (box[5] - box[2]);
      let nx = 0, ny = 0, nz = 0, d = 1;
      for (let i = 0; i < 9 && abs(d) > 0.002; i++) {
        d = sdf(x, y, z);
        nx = sdf(x + e, y, z) - d; ny = sdf(x, y + e, z) - d; nz = sdf(x, y, z + e) - d;
        const l = hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        x -= nx * d * 0.95; y -= ny * d * 0.95; z -= nz * d * 0.95;
      }
      if (abs(d) > 0.01 || (keep && !keep(x, y, z))) continue;
      const g = gap(x, y, z);
      if (!near(x, y, z, g, q => hypot(pts[q][0] - x, pts[q][1] - y, pts[q][2] - z) >= g)) continue;
      const k = key(x, y, z);
      grid.has(k) ? grid.get(k).push(pts.length) : grid.set(k, [pts.length]);
      pts.push([x, y, z]); nor.push([nx, ny, nz]); gaps.push(g);
    }
    const next = pts.map(() => new Set()), lines = [], faces = [];
    pts.forEach((p, i) => {
      const r = gaps[i] * reach, c = [];
      near(p[0], p[1], p[2], r, q => {
        if (q === i || (group && !group(p, pts[q]))) return;
        const d = hypot(pts[q][0] - p[0], pts[q][1] - p[1], pts[q][2] - p[2]);
        if (d < r && nor[i][0] * nor[q][0] + nor[i][1] * nor[q][1] + nor[i][2] * nor[q][2] > 0.15) c.push([d, q]);
      });
      c.sort((a, b) => a[0] - b[0]).slice(0, links).forEach(([, q]) => { next[i].add(q); next[q].add(i); });
    });
    next.forEach((s, i) => s.forEach(j => {
      if (j <= i) return;
      lines.push(i, j);
      s.forEach(k => { if (k > j && next[j].has(k)) faces.push(i, j, k); });
    }));
    return { pts, nor, lines, faces };
  };

  // --- Someone talking into a microphone, headphones on ---
  const head = (x, y, z) => {
    const s = abs(x);
    let d = smin(egg(s, y, z, 0, 0.42, -0.14, 0.73, 0.8, 0.93), egg(s, y, z, 0, -0.18, 0.2, 0.55, 0.78, 0.66), 0.25);
    d = smin(d, limb(s, y, z, 0.44, -0.42, 0.02, 0.12, -0.86, 0.6, 0.15, 0.15), 0.2);
    d = smin(d, ball(s, y, z, 0, -0.88, 0.64, 0.15), 0.14);
    d = smin(d, limb(s, y, z, 0.1, 0.24, 0.8, 0.4, 0.22, 0.6, 0.1), 0.12);
    d = smin(d, ball(s, y, z, 0.42, -0.14, 0.52, 0.15), 0.2);
    d = smax(d, -ball(s, y, z, 0.27, 0.06, 0.95, 0.17), 0.14);
    d = smin(d, limb(s, y, z, 0, 0.16, 0.86, 0, -0.18, 1.06, 0.055, 0.085), 0.1);
    d = smin(d, ball(s, y, z, 0.09, -0.24, 0.97, 0.06), 0.07);
    d = smin(d, egg(s, y, z, 0, -0.45, 0.86, 0.22, 0.05, 0.09), 0.06);
    d = smin(d, egg(s, y, z, 0, -0.57, 0.83, 0.18, 0.055, 0.09), 0.06);
    return d;
  };
  const chest = (x, y, z) => {
    const s = abs(x);
    let d = limb(s, y, z, 0, -0.55, -0.2, 0, -1.7, -0.34, 0.37, 0.42);
    d = smin(d, limb(s, y, z, 0.1, -1.52, -0.38, 1.15, -1.95, -0.36, 0.24, 0.3), 0.4);
    d = smin(d, ball(s, y, z, 1.32, -2.2, -0.32, 0.5), 0.35);
    d = smin(d, egg(s, y, z, 0, -2.75, -0.16, 1.3, 1.1, 0.68), 0.4);
    return d;
  };
  const phones = (x, y, z) => {
    const s = abs(x), dx = abs(s - 0.86) - 0.09, dr = hypot((y - 0.02) / 1.15, z + 0.06) - 0.25;
    const cup = min(max(dx, dr), 0) + hypot(max(dx, 0), max(dr, 0)) - 0.05;
    const ring = hypot(hypot(x / 0.95, (y - 0.12) / 1.22) - 1, max(0, abs(z + 0.06) - 0.09)) - 0.045;
    return min(cup, max(ring, 0.3 - y));
  };
  const mic = (x, y, z) => {
    const dx = hypot(x, y + 0.6 + (z - 1.5) * 0.16) - 0.2, dz = abs(z - 1.86) - 0.36;
    const can = min(max(dx, dz), 0) + hypot(max(dx, 0), max(dz, 0)) - 0.035;
    const yoke = max(abs(hypot(y + 0.66, x) - 0.33) - 0.012, abs(z - 1.92) - 0.035);
    const arm = min(limb(x, y, z, 0, -1, 1.92, 0.5, -2.05, 2.35, 0.05), limb(x, y, z, 0.5, -2.05, 2.35, 1.7, -2.9, 1.6, 0.05));
    return min(can, yoke, arm);
  };
  const bust = () => {
    const parts = [
      build({ sdf: (x, y, z) => smin(head(x, y, z), chest(x, y, z), 0.12), box: [-2, -3, -1.2, 2, 1.4, 1.3], tries: 420000,
        gap: (x, y, z) => y < -1.15 ? 0.1 : z > 0.45 && y > -1 ? 0.043 : 0.07, keep: (x, y) => y > -2.75 }),
      build({ sdf: phones, box: [-1.3, -0.5, -0.6, 1.3, 1.5, 0.5], gap: () => 0.05, seed: 11, tries: 60000 }),
      build({ sdf: mic, box: [-0.5, -3, 1.3, 1.9, -0.2, 2.6], gap: (x, y) => y < -1.05 ? 0.07 : 0.042, seed: 5, tries: 60000 }),
    ];
    const o = { pts: [], nor: [], lines: [], faces: [], extra: [] };
    parts.forEach((m, k) => {
      const n = o.pts.length;
      o.pts.push(...m.pts); o.nor.push(...m.nor);
      for (const i of m.lines) o.lines.push(i + n);
      for (const i of m.faces) o.faces.push(i + n);
      m.pts.forEach(() => o.extra.push([k]));
    });
    return o;
  };

  // --- A runner, standing in rest pose. Limbs hang straight down so joints blend by height ---
  const body = (x, y, z) => {
    const s = abs(z);
    let d = egg(x, y, s, 0, 0.42, 0, 0.12, 0.2, 0.178);
    d = smin(d, egg(x, y, s, 0.005, 0.2, 0, 0.098, 0.2, 0.138), 0.1);
    d = smin(d, egg(x, y, s, -0.01, 0.0, 0, 0.115, 0.12, 0.155), 0.1);
    d = smin(d, ball(x, y, s, -0.055, -0.03, 0.075, 0.092), 0.06);
    d = smin(d, ball(x, y, s, 0.055, 0.46, 0.075, 0.075), 0.06);
    d = smin(d, limb(x, y, s, -0.01, 0.6, 0.03, 0, 0.56, 0.17, 0.05), 0.08);
    d = smin(d, limb(x, y, s, 0, 0.58, 0, 0.025, 0.74, 0, 0.056, 0.05), 0.06);
    d = smin(d, egg(x, y, s, 0.02, 0.86, 0, 0.108, 0.125, 0.082), 0.03);
    d = smin(d, egg(x, y, s, 0.06, 0.785, 0, 0.066, 0.07, 0.055), 0.04);
    d = smin(d, limb(x, y, s, 0.115, 0.85, 0, 0.138, 0.82, 0, 0.012, 0.018), 0.03);
    d = smin(d, limb(x, y, s, 0, -0.03, 0.088, 0, -0.46, 0.088, 0.096, 0.056), 0.06);
    d = smin(d, limb(x, y, s, 0.03, -0.1, 0.09, 0.03, -0.32, 0.09, 0.062, 0.045), 0.05);
    d = smin(d, limb(x, y, s, 0, -0.46, 0.088, 0, -0.9, 0.088, 0.056, 0.032), 0.03);
    d = smin(d, limb(x, y, s, -0.025, -0.54, 0.088, -0.02, -0.68, 0.088, 0.045, 0.034), 0.04);
    d = smin(d, limb(x, y, s, -0.035, -0.935, 0.088, 0.13, -0.955, 0.095, 0.036, 0.026), 0.04);
    let a = ball(x, y, s, 0, 0.53, 0.205, 0.068);
    a = smin(a, limb(x, y, s, 0, 0.52, 0.225, 0, 0.25, 0.245, 0.054, 0.042), 0.05);
    a = smin(a, limb(x, y, s, 0.012, 0.43, 0.235, 0.012, 0.35, 0.24, 0.042, 0.036), 0.04);
    a = smin(a, limb(x, y, s, 0, 0.25, 0.245, 0.005, 0.0, 0.25, 0.046, 0.026), 0.03);
    a = smin(a, egg(x, y, s, 0.005, -0.055, 0.25, 0.036, 0.05, 0.018), 0.02);
    for (let f = -1; f < 3; f++) a = min(a, limb(x, y, s, 0.003 + f * 0.016, -0.09, 0.25, 0.006 + f * 0.02, -0.15, 0.247, 0.0085));
    a = min(a, limb(x, y, s, 0.03, -0.05, 0.245, 0.055, -0.1, 0.235, 0.01));
    return smin(d, a, 0.035);
  };
  const isArm = p => abs(p[2]) > 0.192 && p[1] > -0.2 || abs(p[2]) > 0.2 && p[1] > -0.25;
  const isLeg = p => p[1] < -0.12 && !isArm(p);
  // Bones: 0 pelvis 1 chest 2 head | arm: 3 upper 4 fore | leg: 5 thigh 6 calf 7 foot (+5 for far side)
  const weights = p => {
    const [x, y, z] = p, o = z > 0 ? 0 : 5, S = CB.smooth, s = abs(z);
    if (isArm(p) && y < 0.3) return [3 + o, 4 + o, S(0.29, 0.21, y)];
    if (s > 0.15 && y > 0.3) return [1, 3 + o, S(0.15, 0.215, s)];
    if (y < -0.68) return [6 + o, 7 + o, S(-0.88, -0.935, y)];
    if (y < -0.3) return [5 + o, 6 + o, S(-0.4, -0.52, y)];
    if (y < 0.05) return [0, 5 + o, S(0.03, -0.13, y) * S(-0.012, 0.03, s)];
    if (y > 0.55) return [1, 2, S(0.6, 0.72, y)];
    return [0, 1, S(0.08, 0.3, y)];
  };
  const runner = () => {
    const m = build({
      sdf: body, box: [-0.2, -1.02, -0.32, 0.24, 1.02, 0.32], tries: 300000, reach: 1.8, seed: 21,
      gap: (x, y, z) => y < 0.0 && abs(z) > 0.2 && y > -0.2 ? 0.011 : y > 0.72 ? 0.021 : 0.027,
      group: (a, b) => isArm(a) === isArm(b) ? !(isLeg(a) && isLeg(b) && a[2] * b[2] < 0) : a[1] > 0.4 && b[1] > 0.4,
    });
    m.extra = m.pts.map(weights);
    return m;
  };

  // Positions as int16, normals and extras as int8, indices as uint16, all base64.
  const b64 = a => Buffer.from(a.buffer).toString('base64');
  const pack = (m, scale) => ({
    scale, count: m.pts.length, extras: m.extra[0].length,
    p: b64(new Int16Array(m.pts.flat().map(v => Math.round(v / scale * 32767)))),
    n: b64(new Int8Array(m.nor.flat().map(v => Math.round(v * 127)))),
    x: b64(new Uint8Array(m.extra.flatMap(e => e.length === 3 ? [e[0], e[1], Math.round(e[2] * 255)] : e))),
    l: b64(new Uint16Array(m.lines)), f: b64(new Uint16Array(m.faces)),
  });
  const out = { bust: pack(bust(), 3), runner: pack(runner(), 1.1) };
  for (const k in out) console.log(k, out[k].count, 'points');
  fs.writeFileSync(path.join(__dirname, '../js/mesh.js'), '// Generated by tools/bake.js\nCB.meshes = ' + JSON.stringify(out) + ';\n');
}

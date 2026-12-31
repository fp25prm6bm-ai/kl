// Shared helpers: one animation loop, small WebGL utilities, seeded random.
window.CB = {};
{
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [];
  CB.still = () => still.matches;
  CB.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  CB.mix = (a, b, t) => a + (b - a) * t;
  CB.smooth = (a, b, v) => { const t = CB.clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  CB.rng = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Register a canvas. frame(t, dt, w, h) runs only while the canvas is on screen.
  // With reduced motion it draws one still frame, and again after s.poke().
  CB.scene = (canvas, { frame, dpr = 2, least = 1, resize, stillAt = 2.4 }) => {
    const s = { canvas, on: false, dirty: true, w: 0, h: 0, ratio: 1, time: 0, poke() { s.dirty = true; } };
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      s.ratio = Math.max(least, Math.min(devicePixelRatio || 1, dpr));
      s.w = canvas.width = Math.round(r.width * s.ratio);
      s.h = canvas.height = Math.round(r.height * s.ratio);
      resize?.(s.w, s.h, s.ratio);
      s.dirty = true;
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(canvas);
    const views = new IntersectionObserver(e => { s.on = e[e.length - 1].isIntersecting; s.dirty = true; }, { rootMargin: '80px' });
    views.observe(canvas);
    s.draw = dt => {
      if (!s.w) return;
      if (CB.still()) { if (!s.dirty) return; s.time = stillAt; } else s.time += dt;
      s.dirty = false;
      frame(s.time, dt, s.w, s.h, s.ratio);
    };
    scenes.push(s);
    return s;
  };
  let last = 0;
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    for (const s of scenes) if (s.on) s.draw(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // --- WebGL ---
  CB.gl = canvas => {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
    if (!gl) canvas.classList.add('no-gl');
    return gl;
  };
  CB.program = (gl, vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, 'precision highp float;\n' + src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name;
      u[n.replace('[0]', '')] = gl.getUniformLocation(p, n);
    }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {
      const n = gl.getActiveAttrib(p, i).name;
      a[n] = gl.getAttribLocation(p, n);
    }
    return { p, u, a };
  };
  CB.buffer = (gl, data, target = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, use);
    return b;
  };
  CB.attr = (gl, loc, buf, size, stride = 0, offset = 0) => {
    if (loc === undefined || loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
  };
  // A full-canvas fragment shader. Returns draw(setUniforms).
  CB.quad = (gl, fs) => {
    const pr = CB.program(gl, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', fs);
    const buf = CB.buffer(gl, new Float32Array([-1, -1, 3, -1, -1, 3]));
    return (w, h, set) => {
      gl.viewport(0, 0, w, h);
      gl.useProgram(pr.p);
      CB.attr(gl, pr.a.p, buf, 2);
      gl.uniform2f(pr.u.uRes, w, h);
      set(pr.u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };

  // --- 4x4 matrices, column major ---
  const M = CB.M = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(a, b) {
      const o = new Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    },
    move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    persp(fov, asp, n, f) { const k = 1 / Math.tan(fov / 2); return [k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
    chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
    at: (m, x, y, z) => [0, 1, 2, 3].map(r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]),
  };
}

// Everything drawn on the page. Each block owns one canvas and stops when it is off screen.
{
  const { M, clamp, mix, smooth } = CB, $ = id => document.getElementById(id), TAU = Math.PI * 2;
  const ICE = '143,220,255';
  const pointer = CB.pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  // How open the mouth is while talking.
  CB.voice = t => Math.max(0, Math.sin(t * 11) * 0.5 + Math.sin(t * 6.3 + 1) * 0.35 + 0.25) * (0.6 + 0.4 * Math.sin(t * 2.1));

  const NOISE = `
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;

  // Points and hairlines given as x, y, z, brightness.
  const sketch = gl => {
    const pr = CB.program(gl, 'attribute vec4 p;uniform mat4 uProj,uView;uniform float uSize;varying float a;void main(){vec4 e=uView*vec4(p.xyz,1.);a=p.w;gl_Position=uProj*e;gl_PointSize=uSize*4./max(.5,-e.z);}',
      'varying float a;uniform float uDot;void main(){float k=a;if(uDot>.5)k*=smoothstep(.5,.1,length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(k),1.);}');
    const buf = gl.createBuffer();
    return (arr, mode, proj, view, size = 4) => {
      gl.useProgram(pr.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
      CB.attr(gl, pr.a.p, buf, 4);
      gl.uniformMatrix4fv(pr.u.uProj, false, proj); gl.uniformMatrix4fv(pr.u.uView, false, view);
      gl.uniform1f(pr.u.uSize, size); gl.uniform1f(pr.u.uDot, mode === gl.POINTS ? 1 : 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArrays(mode, 0, arr.length / 4);
    };
  };

  const bust = CB.unpack('bust');
  const bustUniforms = (gl, u, o) => {
    const p = M.persp(0.5, o.w / o.h, 1, 30);
    p[0] *= o.zoom; p[5] *= o.zoom; p[8] = -(o.x / o.w * 2 - 1); p[9] = -(1 - o.y / o.h * 2);
    gl.uniformMatrix4fv(u.uProj, false, p);
    gl.uniformMatrix4fv(u.uView, false, M.chain(M.move(0, -0.1, -9), M.ry(o.yaw)));
    gl.uniform4f(u.uRect, ...o.rect);
    gl.uniform1f(u.uOut, o.out);
    gl.uniform3f(u.uTint, 1, 1, 1);
    gl.uniform3f(u.uKey, o.yaw < 0 ? -0.75 : 0.75, 0.5, 0.45);
    gl.uniform1f(u.uSize, o.size);
    gl.uniform1f(u.uJaw, 0.05 + 0.2 * o.voice);
    gl.uniform1f(u.uTime, o.t);
    gl.uniform3f(u.uTurn, 0.1 * Math.sin(o.t * 0.7) + (o.look || 0), 0.05 * Math.sin(o.t * 1.1 + 1) + 0.03 * o.voice, 0.03 * Math.sin(o.t * 0.5));
  };

  // --- Hero: a wide shot, and the tall frame that makes it a clip ---
  {
    const c = $('heroCanvas'), crop = $('heroCrop'), cap = $('heroCaption'), gl = CB.gl(c);
    const words = ['I hired', 'the only person', 'who was late.', '', 'Everyone else', 'was early', 'and had nothing', 'to say about it.', ''];
    let shown = -1, sway = 0, look = 0;
    if (gl) {
      const draw = CB.drawBust(gl, bust);
      const back = CB.quad(gl, NOISE + `
        uniform vec2 uRes,uC; uniform float uT,uR,uV,uPx;
        float ln(float d,float w){return smoothstep(w,0.,abs(d));}
        void main(){
          vec2 p=gl_FragCoord.xy, q=p-uC; float r=length(q);
          float a=.2*exp(-r*r/(uR*uR*.5));
          for(int i=1;i<5;i++) a+=.1*ln(r-uR*(.42+.3*float(i)),1.1*uPx)*(1.1-.2*float(i));
          for(int i=0;i<3;i++){float k=fract(uT*.16+float(i)/3.);a+=.5*uV*(1.-k)*(1.-k)*ln(r-uR*(.3+1.6*k),1.6*uPx);}
          a+=.13*ln(q.x,.8*uPx)+.13*ln(q.y,.8*uPx);
          vec2 g=floor(p/(7.*uPx)); float s=hash(g); a+=step(.9975,s)*.55*smoothstep(3.*uPx,0.,length(fract(p/(7.*uPx))-.5)*7.*uPx)*(.4+.6*sin(uT*.8+s*900.));
          a*=.78+.44*hash(p+fract(uT)*13.);
          gl_FragColor=vec4(vec3(a),1.);
        }`);
      CB.scene(c, {
        frame(t, dt, w, h, px) {
          const W = w / px, H = h / px, phone = W <= 720;
          const fx = phone ? W * 0.56 : W * 0.72, fy = phone ? H * 0.29 : H * 0.45, zoom = phone ? 0.72 : clamp(W / H * 0.64, 0.6, 1.04);
          const beat = Math.floor(t / 0.85) % words.length, talk = words[beat] ? CB.voice(t) : 0;
          if (beat !== shown) { shown = beat; cap.textContent = words[beat]; }
          sway += (pointer.x * (phone ? 0 : 26) - sway) * 0.05;
          look += (pointer.x * 0.12 - look) * 0.05;
          const ch = phone ? H * 0.46 : H * 0.72, cw = ch * 9 / 16, unit = H * zoom / 4.6;
          const cx = fx - unit * 0.2 + sway + Math.sin(t * 0.6) * 6, x = cx - cw / 2, y = phone ? 74 : fy - ch * 0.46;
          crop.style.width = cw + 'px'; crop.style.height = ch + 'px';
          crop.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
          back(w, h, u => {
            gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
            gl.uniform2f(u.uC, (fx - unit * 0.3) * px, h - (fy + unit * 0.25) * px);
            gl.uniform1f(u.uT, t); gl.uniform1f(u.uR, unit * 1.35 * px); gl.uniform1f(u.uV, 0.35 + talk * 0.65); gl.uniform1f(u.uPx, px);
          });
          gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
          draw(u => bustUniforms(gl, u, { w, h, zoom, x: fx * px, y: fy * px, yaw: -0.82, rect: [x * px, h - (y + ch) * px, (x + cw) * px, h - y * px], out: 0.34, size: 2.2 * px * zoom, voice: talk, t, look }),
            { faces: 0.17, lines: px > 1.4 ? 0.95 : 0.7, points: 0.9, behind: 0.16 });
        },
      });
    }
  }

  // --- The clip preview: guest looks left, host looks right ---
  {
    const c = $('clipCanvas'), gl = CB.gl(c);
    CB.clip = { guest: true, talking: false };
    if (gl) {
      const draw = CB.drawBust(gl, bust);
      let yaw = -0.7, v = 0;
      CB.clip.scene = CB.scene(c, {
        frame(t, dt, w, h, px) {
          const want = CB.clip.guest ? -0.7 : 0.7;
          yaw = CB.still() ? want : yaw + (want - yaw) * 0.14;
          v += ((CB.clip.talking ? CB.voice(t) : 0) - v) * 0.4;
          gl.viewport(0, 0, w, h); gl.clearColor(0.012, 0.015, 0.018, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          draw(u => bustUniforms(gl, u, { w, h, zoom: 0.92, x: w * (0.5 - yaw * 0.13), y: h * 0.4, yaw, rect: [0, 0, w, h], out: 1, size: 1.9 * px, voice: v, t }),
            { faces: 0.16, lines: 0.9, points: 0.9, behind: 0.14 });
        },
      });
    }
  }

  // --- Pocket watch on its chain, smeared by its own swing ---
  {
    const c = $('watchCanvas'), g = c.getContext('2d');
    let sprite, R = 0;
    const paint = r => {
      const s = document.createElement('canvas'), n = s.width = s.height = Math.ceil(r * 2.7), x = s.getContext('2d');
      x.translate(n / 2, n / 2);
      const ring = (rad, w, col) => { x.beginPath(); x.arc(0, 0, rad, 0, TAU); x.lineWidth = w; x.strokeStyle = col; x.stroke(); };
      x.beginPath(); x.ellipse(0, -r * 1.16, r * 0.19, r * 0.13, 0, 0, TAU); x.lineWidth = r * 0.045; x.strokeStyle = '#cfd3d5'; x.stroke();
      x.fillStyle = '#b9bec1'; x.fillRect(-r * 0.09, -r * 1.12, r * 0.18, r * 0.15);
      let f = x.createLinearGradient(-r, -r, r, r);
      f.addColorStop(0, '#f4f6f7'); f.addColorStop(0.35, '#5c6164'); f.addColorStop(0.6, '#d9dcde'); f.addColorStop(1, '#2a2d2f');
      x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fillStyle = f; x.fill();
      ring(r * 0.93, r * 0.02, 'rgba(0,0,0,.6)');
      f = x.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 0.9);
      f.addColorStop(0, '#fbfcfc'); f.addColorStop(0.7, '#c9cdd0'); f.addColorStop(1, '#8e9497');
      x.beginPath(); x.arc(0, 0, r * 0.88, 0, TAU); x.fillStyle = f; x.fill();
      x.fillStyle = x.strokeStyle = '#1b1d1e'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `500 ${r * 0.19}px "Host Grotesk", sans-serif`;
      for (let i = 1; i < 13; i++) if (i !== 6) x.fillText(i, Math.sin(i * TAU / 12) * r * 0.66, -Math.cos(i * TAU / 12) * r * 0.66);
      const ticks = (cx, cy, rad, n, len, big) => { for (let i = 0; i < n; i++) { const a = i * TAU / n, l = i % 5 ? len : len * 1.9; x.beginPath(); x.moveTo(cx + Math.sin(a) * rad, cy - Math.cos(a) * rad); x.lineTo(cx + Math.sin(a) * (rad - l), cy - Math.cos(a) * (rad - l)); x.lineWidth = i % 5 ? big : big * 2; x.stroke(); } };
      ticks(0, 0, r * 0.84, 60, r * 0.035, r * 0.007);
      ticks(0, r * 0.48, r * 0.21, 30, r * 0.03, r * 0.006);
      const hand = (a, l, w, cy = 0) => { x.save(); x.translate(0, cy); x.rotate(a); x.beginPath(); x.moveTo(-w, l * 0.18); x.lineTo(-w * 0.5, -l); x.lineTo(w * 0.5, -l); x.lineTo(w, l * 0.18); x.fill(); x.restore(); };
      hand(TAU * 0.125, r * 0.16, r * 0.012, r * 0.48);
      hand(TAU * (10 / 12 + 0.06), r * 0.42, r * 0.034); hand(TAU * 0.72, r * 0.68, r * 0.022);
      x.beginPath(); x.arc(0, 0, r * 0.05, 0, TAU); x.fill();
      f = x.createLinearGradient(-r, -r, r * 0.4, r * 0.6);
      f.addColorStop(0, 'rgba(255,255,255,.75)'); f.addColorStop(0.32, 'rgba(255,255,255,.08)'); f.addColorStop(0.33, 'rgba(255,255,255,0)');
      x.beginPath(); x.arc(0, 0, r * 0.88, 0, TAU); x.fillStyle = f; x.fill();
      return s;
    };
    const swing = t => 0.22 * Math.sin(t * 1.35);
    const scene = CB.scene(c, {
      dpr: 1.5, stillAt: 0.35,
      resize(w, h, px) { const phone = w / px <= 720; R = Math.min(w * (phone ? 0.21 : 0.128), h * 0.22); sprite = paint(R); },
      frame(t, dt, w, h, px) {
        const phone = w / px <= 720, ax = w * (phone ? 0.42 : 0.205), ay = -h * (phone ? 0.16 : 0.42), len = phone ? h * 0.16 + Math.min(h * 0.24, 230 * px) : h * 1.0;
        g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        const put = (a, alpha, chain) => {
          g.save(); g.translate(ax, ay); g.rotate(-a);
          g.globalAlpha = chain;
          g.strokeStyle = '#dfe3e5'; g.lineWidth = R * 0.05; g.lineCap = 'round'; g.setLineDash([R * 0.045, R * 0.11]);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len - R * 1.3); g.stroke();
          g.globalAlpha = alpha; g.drawImage(sprite, -sprite.width / 2, len - sprite.height / 2); g.restore();
        };
        g.globalCompositeOperation = 'lighter';
        const n = 34;
        for (let i = n; i > 0; i--) { const k = 1 - i / n; put(swing(t - i * 0.02), 0.012 + 0.05 * k * k, 0.02 + 0.08 * k); }
        g.globalCompositeOperation = 'source-over';
        const speed = Math.abs(Math.cos(t * 1.35));
        put(swing(t), 0.92 - 0.42 * speed, 0.9);
      },
    });
    document.fonts?.ready.then(() => { if (R) { sprite = paint(R); scene.poke(); } });
  }

  // --- Flying down a tunnel of circuit lines ---
  {
    const c = $('tunnelCanvas'), g = c.getContext('2d'), rand = CB.rng(12), FAR = 14;
    const wire = z => {
      let x = (rand() - 0.5) * 3.4, y = (rand() - 0.5) * 2.4;
      if (Math.hypot(x, y) < 0.34) { x *= 3; y = y * 3 + 0.2; }
      const p = [[x, y, z]], n = 2 + rand() * 3 | 0;
      let axis = rand() * 3 | 0;
      for (let i = 0; i < n; i++) {
        const l = (0.1 + rand() * 0.6) * (rand() < 0.5 ? -1 : 1), [a, b, d] = p[p.length - 1];
        p.push(axis === 0 ? [a + l, b, d] : axis === 1 ? [a, b + l, d] : rand() < 0.4 ? [a + l * 0.6, b + l * 0.6, d] : [a, b, d + Math.abs(l) * 1.8]);
        axis = (axis + 1 + (rand() * 2 | 0)) % 3;
      }
      return { p, glow: rand() < 0.16 ? 1 : 0.35 + rand() * 0.4, ice: rand() < 0.035 };
    };
    const wires = Array.from({ length: 440 }, () => wire(rand() * FAR));
    CB.scene(c, {
      dpr: 1.5,
      frame(t, dt, w, h, px) {
        g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        const cx = w * (0.5 + 0.02 * Math.sin(t * 0.2)), cy = h * (w / px <= 720 ? 0.35 : 0.5), f = Math.max(w, h) * 0.42, go = CB.still() ? 0 : dt * 0.55;
        for (let i = 0; i < wires.length; i++) {
          const o = wires[i];
          for (const q of o.p) q[2] -= go;
          const z = Math.max(...o.p.map(q => q[2]));
          if (z < 0.12) { wires[i] = wire(FAR); continue; }
          const near = Math.min(...o.p.map(q => q[2])), a = o.glow * smooth(FAR, FAR * 0.55, z) * smooth(0.05, 0.6, near);
          if (a < 0.01) continue;
          const col = o.ice ? ICE : '255,255,255';
          g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = clamp(1.1 * px / Math.max(0.3, near), 0.6 * px, 5 * px);
          g.beginPath();
          o.p.forEach((q, k) => { const s = f / Math.max(0.12, q[2]); g[k ? 'lineTo' : 'moveTo'](cx + q[0] * s, cy + q[1] * s); });
          g.stroke();
          const e = o.p[o.p.length - 1], s = f / Math.max(0.12, e[2]);
          g.fillStyle = `rgba(${col},${Math.min(1, a * 1.7)})`;
          g.beginPath(); g.arc(cx + e[0] * s, cy + e[1] * s, clamp(2.6 * px / Math.max(0.3, e[2]), 0.7 * px, 9 * px), 0, TAU); g.fill();
        }
      },
    });
  }

  // --- The blueprint house, one part per chapter ---
  {
    const c = $('houseCanvas'), g = c.getContext('2d'), parts = Array.from({ length: 9 }, () => []);
    const line = (k, ...p) => parts[k].push(p);
    const box = (k, x, y, z, X, Y, Z) => {
      line(k, [x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [x, y, z]); line(k, [x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z], [x, Y, z]);
      for (const [a, b] of [[x, z], [X, z], [X, Z], [x, Z]]) line(k, [a, y, b], [a, Y, b]);
    };
    const round = (k, x, y, z, r, side) => { const p = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, u = Math.cos(a) * r; p.push(side ? [x, y + Math.sin(a) * r, z + u] : [x + u, y + Math.sin(a) * r, z]); } line(k, ...p); };
    box(0, -5, 0, -3, 5, 0.14, 3); box(0, -5.5, 0, -3.5, 5.5, 0.03, 3.5);
    for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) for (const z of [-2.6, 2.6]) box(1, x - 0.06, 0.14, z - 0.06, x + 0.06, 1.5, z + 0.06);
    box(2, -2.6, 0.14, -1.7, 1.9, 1.5, 1.7);
    for (let x = -2.1; x < 1.9; x += 0.5) line(2, [x, 0.14, 1.7], [x, 1.5, 1.7]);
    for (let z = -1.2; z < 1.7; z += 0.58) line(2, [1.9, 0.14, z], [1.9, 1.5, z]);
    for (let i = 0; i < 9; i++) { const x = 2.5 + i * 0.22, y = 0.14 + i * 0.151; line(3, [x, y, 0.4], [x, y + 0.151, 0.4], [x + 0.22, y + 0.151, 0.4], [x + 0.22, y + 0.151, 1.5], [x, y + 0.151, 1.5], [x, y, 1.5], [x, y, 0.4]); }
    line(3, [2.5, 0.75, 1.5], [4.5, 2.1, 1.5]);
    box(4, -6, 1.5, -3.6, 6, 1.68, 3.6);
    box(5, -5.5, 1.68, -3.2, 5.5, 3.2, 3.2); box(5, -1.4, 1.68, -3.2, 1.6, 3.2, 3.2); line(5, [-5.5, 1.68, 0.4], [5.5, 1.68, 0.4], [5.5, 3.2, 0.4], [-5.5, 3.2, 0.4]);
    for (let x = -5.1; x < -1.4; x += 0.4) line(6, [x, 1.68, 3.2], [x, 3.2, 3.2]);
    for (let y = 1.86; y < 3.2; y += 0.17) { line(6, [1.6, y, 3.2], [5.5, y, 3.2], [5.5, y, 0.4]); }
    for (let z = -3; z < 0.4; z += 0.4) line(6, [5.5, 1.68, z], [5.5, 3.2, z]);
    box(7, -6.3, 3.2, -3.9, 6.3, 3.42, 3.9); line(7, [-3, 3.42, -1.5], [3, 3.42, -1.5], [3, 3.42, 1.5], [-3, 3.42, 1.5], [-3, 3.42, -1.5]);
    round(8, 0.1, 2.44, 3.2, 0.46); round(8, 0.1, 2.44, 3.2, 0.38);
    for (let x = -5.8; x <= 5.9; x += 0.65) line(8, [x, 1.68, 3.6], [x, 2.0, 3.6]);
    line(8, [-6, 2.0, 3.6], [6, 2.0, 3.6], [6, 2.0, -3.6]); for (let z = -3.4; z < 3.6; z += 0.65) line(8, [6, 1.68, z], [6, 2.0, z]);
    const floor = []; for (let i = -14; i <= 14; i += 2) { floor.push([[i, 0, -14], [i, 0, 14]], [[-14, 0, i], [14, 0, i]]); }
    const s = CB.house = { at: 0, now: 0 };
    s.scene = CB.scene(c, {
      dpr: 2,
      frame(t, dt, w, h, px) {
        s.now = CB.still() ? s.at : s.now + (s.at - s.now) * 0.09;
        const phone = w / px <= 720, cx = w * (phone ? 0.5 : 0.69), cy = h * (phone ? 0.66 : 0.5), f = Math.min(w * (phone ? 0.92 : 0.54), h * 0.95);
        const a = -0.72 + s.now * 0.05 + 0.05 * Math.sin(t * 0.18) + pointer.x * 0.05, ca = Math.cos(a), sa = Math.sin(a), D = 13.2;
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
        const at = p => { const x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca, d = D - z; return d < 0.5 ? null : [cx + x / d * f, cy - (p[1] - 1.55) / d * f, d]; };
        const poly = (pts, alpha, col, wide, upTo = 1) => {
          const q = pts.map(at); if (q.includes(null)) return;
          const near = q.reduce((m, v) => m + v[2], 0) / q.length;
          g.strokeStyle = `rgba(${col},${alpha * clamp(1.75 - near / 15, 0.25, 1)})`; g.lineWidth = wide * px;
          g.beginPath(); g.moveTo(q[0][0], q[0][1]);
          const n = (q.length - 1) * upTo;
          for (let i = 1; i < q.length && i - 1 < n; i++) { const k = Math.min(1, n - i + 1); g.lineTo(mix(q[i - 1][0], q[i][0], k), mix(q[i - 1][1], q[i][1], k)); }
          g.stroke();
        };
        for (const l of floor) poly(l, 0.16, '255,255,255', 1);
        parts.forEach((ls, k) => {
          const d = s.now - k, done = smooth(-0.9, 0.1, d), hot = smooth(1, 0, Math.abs(d));
          for (const l of ls) {
            poly(l, 0.085, '255,255,255', 1);
            if (done > 0) { poly(l, 0.62 * done, '255,255,255', 1.05, done); if (hot > 0.02) poly(l, 0.85 * hot, ICE, 1.5, done); }
          }
        });
      },
    });
  }

  // --- The runner ---
  {
    const c = $('runCanvas'), gl = CB.gl(c);
    if (gl) {
      const mesh = CB.unpack('runner'), draw = CB.drawRunner(gl, mesh), lines = sketch(gl), rand = CB.rng(9), N = 260, bits = [];
      const spot = (B, i) => {
        const o = i * mesh.width, d = mesh.data, p = [d[o], d[o + 1], d[o + 2], 1], out = [0, 0, 0];
        for (const [b, k] of [[d[o + 7], 1 - d[o + 9]], [d[o + 8], d[o + 9]]]) for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) out[r] += B[b * 16 + q * 4 + r] * p[q] * k;
        return out;
      };
      let drop = 0, dist = 0;
      const step = (t, dt, lift, B) => {
        while (bits.length < N) bits.push({ life: -rand() * 2.4 });
        for (const b of bits) {
          b.life -= dt;
          if (b.life <= 0) { const p = spot(B, rand() * mesh.count | 0); Object.assign(b, { x: p[0] - 0.02, y: p[1] + lift, z: p[2], v: 0.5 + rand() * 1.5, up: (rand() - 0.45) * 0.16, len: rand() < 0.55 ? 0.05 + rand() * 0.34 : 0, tilt: (rand() - 0.3) * 0.5, all: 1 + rand() * 1.9, seed: rand() }); b.life = b.all; }
          b.x -= b.v * dt; b.y += b.up * dt;
        }
      };
      CB.scene(c, {
        stillAt: 1.02,
        frame(t, dt, w, h, px) {
          const phase = t * 5.2, B = CB.runPose(phase), asp = w / h;
          let low = 9; for (const o of [7, 12]) for (const [x, y] of [[0.14, -0.985], [-0.06, -0.975]]) low = Math.min(low, B[o * 16 + 1] * x + B[o * 16 + 5] * y + B[o * 16 + 13]);
          drop = CB.still() || !drop ? -1 - low : drop + (-1 - low - drop) * 0.35;
          for (let i = 0; i < 13; i++) B[i * 16 + 13] += drop;
          dist = CB.still() ? 0 : dist + dt * 2.1;
          if (CB.still()) for (let i = 0; i < 40; i++) step(t, 0.05, 0, B); else step(t, dt, 0, B);
          const proj = M.persp(0.5, asp, 0.1, 40), view = M.chain(M.move(asp > 1.6 ? 0.25 : 0.1, 0.0, -4.75), M.rx(0.04), M.ry(-0.3));
          gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
          const L = [], P = [], X = 7;
          for (const z of [-0.5, 0.5]) L.push(-X, -1, z, 0.05, 0, -1, z, 0.5, 0, -1, z, 0.5, X, -1, z, 0.05);
          for (let i = -28; i < 28; i++) { const x = i * 0.25 - (dist % 1.25) + 0.6, big = i % 5 === 0, a = (big ? 0.6 : 0.2) * smooth(6, 1, Math.abs(x)); L.push(x, -1, big ? -0.5 : 0.36, a, x, -1, 0.5, a); }
          for (const b of bits) { if (!b.all) continue; const a = smooth(0, 0.25, b.life / b.all) * (0.25 + 0.65 * b.seed); P.push(b.x, b.y, b.z, a); if (b.len) { L.push(b.x, b.y, b.z, a * 0.8, b.x - b.len, b.y - b.len * b.tilt, b.z, 0.03); P.push(b.x - b.len, b.y - b.len * b.tilt, b.z, a * 0.5); } }
          lines(new Float32Array(L), gl.LINES, proj, view); lines(new Float32Array(P), gl.POINTS, proj, view, 4.5 * px);
          draw(u => {
            gl.uniformMatrix4fv(u.uProj, false, proj); gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uBone, false, B);
            gl.uniform4f(u.uRect, 0, 0, w, h); gl.uniform1f(u.uOut, 1); gl.uniform3f(u.uTint, 1, 1, 1); gl.uniform3f(u.uKey, 0.25, 0.9, 0.4); gl.uniform1f(u.uSize, 3 * px);
          }, { faces: 0.24, lines: 0.95, points: 1, behind: 0.2 });
        },
      });
    }
  }

  // --- Dust that settles into a sum of money ---
  {
    const c = $('dustCanvas'), gl = CB.gl(c), section = c.parentElement;
    CB.dust = { say() {} };
    if (gl) {
      const N = innerWidth < 720 ? 26000 : 60000, SAY = Math.round(N * 0.42), rand = CB.rng(31);
      const pr = CB.program(gl, `
        attribute vec2 a,b; attribute vec4 r; uniform vec2 uSize; uniform float uK,uT,uPx,uSay; varying float vA;
        void main(){
          float k=smoothstep(r.x*.45,.55+r.x*.45,uK), sw=sin(k*3.14159);
          vec2 p=mix(a,b,k);
          p+=sw*vec2(sin(r.y*40.+k*4.),cos(r.z*37.+k*5.))*(26.+90.*r.w);
          p+=vec2(sin(uT*.5+r.y*60.),cos(uT*.42+r.z*60.))*(r.w<.0?3.:1.1);
          vA=(.35+.65*r.y)*mix(1.,.55,sw)*(r.w<0.?.62:1.);
          gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.); gl_PointSize=(r.y>.985?2.4:1.35)*uPx;
        }`, 'varying float vA;void main(){gl_FragColor=vec4(vec3(vA),1.);}');
      const A = new Float32Array(N * 2), T = new Float32Array(N * 2), S = new Float32Array(N * 4);
      const ba = CB.buffer(gl, A, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bb = CB.buffer(gl, T, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bs = CB.buffer(gl, S);
      let k = 1, W = 0, H = 0, text = '', first = true;
      const ink = document.createElement('canvas'), x = ink.getContext('2d', { willReadFrequently: true });
      // A lit dune: bright along the ridge, thinning out below it.
      const lightAt = (u, v) => {
        const r1 = 0.62 - 0.34 * Math.exp(-(((u - 0.2) / 0.2) ** 2)) + 0.1 * u, r2 = 0.88 - 0.52 * Math.exp(-(((u - 0.9) / 0.23) ** 2)), l = (r, s) => v < r ? Math.exp((v - r) * 60) : Math.exp((r - v) * s);
        return 0.03 + 0.8 * l(r1, 7) * smooth(1, 0.35, u) + 0.75 * l(r2, 6) * smooth(0.45, 0.95, u) + 0.16 * smooth(0.4, 1, v);
      };
      const write = () => {
        const top = section.getBoundingClientRect().top, a = section.querySelector('.head').getBoundingClientRect().bottom - top, b = $('sum').getBoundingClientRect().top - top;
        const iw = ink.width = 700, ih = ink.height = 240;
        x.font = '600 210px "Host Grotesk", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        const tw = x.measureText(text).width, fit = Math.min(1, 680 / tw);
        x.font = `600 ${210 * fit}px "Host Grotesk", sans-serif`; x.fillStyle = '#fff'; x.fillText(text, iw / 2, ih / 2 + 8);
        const px = x.getImageData(0, 0, iw, ih).data, hit = [];
        for (let i = 0; i < iw * ih; i++) if (px[i * 4 + 3] > 120) hit.push(i);
        const scale = Math.min((W * 0.94) / Math.min(iw, tw * fit + 20), (b - a) * 0.86 / 200), cy = (a + b) / 2;
        for (let i = 0; i < SAY && hit.length; i++) { const q = hit[rand() * hit.length | 0]; T[i * 2] = W / 2 + ((q % iw) + rand() - iw / 2) * scale; T[i * 2 + 1] = cy + ((q / iw | 0) + rand() - ih / 2) * scale; }
        gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, T, gl.DYNAMIC_DRAW);
      };
      const scatter = () => {
        const box = section.getBoundingClientRect(), quiet = [section.querySelector('.head p'), section.querySelector('h2'), $('sum')].map(e => { const r = e.getBoundingClientRect(); return [r.left - box.left - 14, r.top - box.top - 10, r.right - box.left + 14, r.bottom - box.top + 10]; });
        const hush = (px, py) => quiet.reduce((m, q) => Math.min(m, 0.05 + 0.95 * smooth(0, 90, Math.hypot(Math.max(q[0] - px, 0, px - q[2]), Math.max(q[1] - py, 0, py - q[3])))), 1);
        for (let i = 0; i < N; i++) {
          let u, v; do { u = rand(); v = rand(); } while (rand() > lightAt(u, v) * hush(u * W, v * H));
          if (i >= SAY) { T[i * 2] = u * W; T[i * 2 + 1] = v * H; }
          if (first || i >= SAY) { A[i * 2] = u * W; A[i * 2 + 1] = v * H; }
          S.set([rand(), rand(), rand(), i < SAY ? rand() : -1], i * 4);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferData(gl.ARRAY_BUFFER, S, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, ba); gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
      };
      const scene = CB.scene(c, {
        resize(w, h, px) { const nw = w / px, nh = h / px; if (Math.abs(nw - W) < 1 && Math.abs(nh - H) < 1) return; W = nw; H = nh; scatter(); if (text) write(); if (first) k = 0; first = false; },
        frame(t, dt, w, h, px) {
          k = CB.still() ? 1 : Math.min(1, k + dt / 1.5);
          gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr.p);
          CB.attr(gl, pr.a.a, ba, 2); CB.attr(gl, pr.a.b, bb, 2); CB.attr(gl, pr.a.r, bs, 4);
          gl.uniform2f(pr.u.uSize, W, H); gl.uniform1f(pr.u.uK, k); gl.uniform1f(pr.u.uT, t); gl.uniform1f(pr.u.uPx, px);
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, N);
        },
      });
      CB.dust.say = s => {
        if (s === text) return;
        text = s;
        if (!W) return;
        for (let i = 0; i < SAY * 2; i++) A[i] = k >= 0.5 ? T[i] : A[i];
        gl.bindBuffer(gl.ARRAY_BUFFER, ba); gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
        write(); k = 0; scene.poke();
      };
      document.fonts?.ready.then(() => { if (W && text) { write(); scene.poke(); } });
    }
  }

  // --- Slow light behind the glass ---
  {
    const c = $('fluidCanvas'), gl = CB.gl(c);
    if (gl) {
      const paint = CB.quad(gl, NOISE + `
        uniform vec2 uRes; uniform float uT,uPx;
        float fbm(vec2 p){return .55*noise(p)+.28*noise(p*2.03+7.)+.12*noise(p*4.1+3.);}
        void main(){
          vec2 p=gl_FragCoord.xy/uRes.y; float asp=uRes.x/uRes.y; p.x-=asp*.5; float yy=p.y; if(asp<1.)p*=.8; float t=uT*.05;
          vec2 q=p*1.25+vec2(fbm(p*1.4+t),fbm(p*1.4-t+9.))*1.1;
          float f=fbm(q+vec2(t*.6,-t))-.45+(yy-.62)*.52;
          float body=smoothstep(-.02,.24,f), e=abs(f);
          vec3 col=mix(vec3(.006,.018,.04),vec3(.6,.69,.82),body*(.52+.8*fbm(p*2.2-t)));
          float along=smoothstep(.25,.75,noise(p*2.4+t*2.));
          col+=vec3(.26,.62,.82)*(.0016/(e+.0016))*(.2+along);
          col+=vec3(.3,.48,.64)*.26*exp(-e*22.)*along;
          col*=smoothstep(-.12,.42,yy+.12)*.97+.03; col*=.93+.14*hash(gl_FragCoord.xy+fract(uT));
          gl_FragColor=vec4(col,1.);
        }`);
      CB.scene(c, { dpr: 1, stillAt: 30, frame(t, dt, w, h, px) { paint(w, h, u => { gl.uniform1f(u.uT, t + 20); gl.uniform1f(u.uPx, px); }); } });
    }
  }

  // --- Two glass keycaps. Only drawn while something about them is moving ---
  {
    const c = $('keysCanvas'), gl = CB.gl(c), state = CB.keys = { press: [0, 0], want: [0, 0], lit: [0, 0] };
    if (gl) {
      const paint = CB.quad(gl, `
        uniform vec2 uRes,uTilt,uPress,uLit;
        mat3 R; float press; float which;
        float map(vec3 p){
          p.y-=press; float k=clamp((p.y+.5)/1.,0.,1.); float w=mix(.98,.66,k)-.16;
          vec3 q=abs(p)-vec3(w,.5-.16,w); float d=(length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.16)*.86;
          float s=2.5-length(p-vec3(0.,2.86,0.)); float h=max(.12-abs(d-s),0.)/.12; return max(d,s)+h*h*.03;
        }
        vec3 nor(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
        float strip(vec3 d,vec3 n,vec3 s,float a,float b){d=normalize(d);float u=dot(d,s),v=dot(d,normalize(cross(n,s))),f=dot(d,n);return step(0.,f)*smoothstep(a,a*.2,abs(u))*smoothstep(b,b*.6,abs(v));}
        float env(vec3 d){
          float l=.012;
          l+=2.6*strip(d,normalize(vec3(-.7,.55,.35)),normalize(vec3(.5,.8,.1)),.26,.8);
          l+=2.2*strip(d,normalize(vec3(.8,.2,.5)),normalize(vec3(.3,.9,-.3)),.2,.7);
          l+=1.5*strip(d,normalize(vec3(.1,-.4,.85)),normalize(vec3(.1,.9,.5)),.12,.8);
          l+=1.2*strip(d,normalize(vec3(.2,.6,-.8)),normalize(vec3(0.,.8,.6)),.16,.7);
          l+=.05*smoothstep(-.2,1.,d.y);
          return l;
        }
        float glyph(vec2 p){ if(which<.5) return max(abs(p.x)-.034,abs(p.y)-.2); return abs(length(p*vec2(1.,.88))-.17)-.034; }
        void main(){
          vec2 f=gl_FragCoord.xy; float hw=uRes.x*.5; which=step(hw,f.x); f.x-=which*hw;
          press=-.22*(which<.5?uPress.x:uPress.y); float lit=which<.5?uLit.x:uLit.y;
          vec2 uv=(f-vec2(hw,uRes.y)*.5)/uRes.y; 
          float ax=.86+uTilt.y*.1, ay=(which<.5?.26:-.22)+uTilt.x*.16;
          mat3 rx=mat3(1.,0.,0.,0.,cos(ax),-sin(ax),0.,sin(ax),cos(ax)), ry=mat3(cos(ay),0.,sin(ay),0.,1.,0.,-sin(ay),0.,cos(ay));
          mat3 V=ry*rx; vec3 ro=V*vec3(0.,0.,6.4), rd=V*normalize(vec3(uv*.43,-1.));
          float t=4.9,d=1.; for(int i=0;i<56;i++){d=map(ro+rd*t);if(d<.0015||t>8.)break;t+=d;}
          float a=0.; vec3 col=vec3(0.);
          if(d<.01){
            vec3 p=ro+rd*t,n=nor(p); float c=1.-max(0.,-dot(rd,n)); float fr=.05+.95*pow(c,4.);
            a+=env(reflect(rd,n))*(fr+.2);
            vec3 r=refract(rd,n,.69),q=p-n*.02; float s=0.;
            for(int b=0;b<2;b++){
              s=.03; for(int i=0;i<34;i++){float e=-map(q+r*s);if(e<.002)break;s+=max(e,.004);}
              q+=r*s; vec3 m=-nor(q),o=refract(r,m,1.45);
              if(dot(o,o)>.01){a+=env(o)*.8*(1.-fr);break;} r=reflect(r,m); q+=m*.02; a+=.012;
            }
            a+=.16*pow(c,3.);
            col=vec3(a);
            if(n.y>.75){ vec3 z=p; z.y-=press; float g=glyph(vec2(z.x,z.z)); float g1=smoothstep(.012,-.004,g); col=mix(col,mix(vec3(1.),vec3(.56,.86,1.),lit),g1); col+=vec3(.2,.5,.7)*lit*.35*exp(-max(g,0.)*9.); }
            col+=vec3(.1,.32,.46)*lit*pow(c,1.6);
          }
          gl_FragColor=vec4(pow(col,vec3(.86)),1.);
        }`);
      const tilt = [0, 0]; let settle = 1;
      const s = CB.scene(c, {
        dpr: 2, least: 2,
        resize() { settle = 1; },
        frame(t, dt, w, h) {
          let move = 0;
          const ease = (v, to, k) => { const n = CB.still() ? to : v + (to - v) * k; move += Math.abs(n - v); return n; };
          for (const i of [0, 1]) { state.press[i] = ease(state.press[i], state.want[i], 0.35); state.lit[i] = ease(state.lit[i], state.want[i], state.want[i] ? 0.5 : 0.05); }
          tilt[0] = ease(tilt[0], pointer.x, 0.08); tilt[1] = ease(tilt[1], pointer.y, 0.08);
          if (move < 0.0015 && !settle) return;
          settle = 0;
          paint(w, h, u => { gl.uniform2f(u.uTilt, ...tilt); gl.uniform2f(u.uPress, ...state.press); gl.uniform2f(u.uLit, ...state.lit); });
        },
      });
      const again = new IntersectionObserver(() => { settle = 1; });
      again.observe(c);
      state.scene = s;
    }
  }
}

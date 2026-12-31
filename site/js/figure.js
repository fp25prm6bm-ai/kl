// The two wireframe bodies: unpacking, the running motion, and drawing.
{
  const bytes = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
  // Interleaves position, normal, a random seed and extras (part id, or bone weights).
  CB.unpack = name => {
    const m = CB.meshes[name], rand = CB.rng(3), p = bytes(m.p, Int16Array), n = bytes(m.n, Int8Array), x = bytes(m.x, Uint8Array);
    const w = 7 + m.extras, data = new Float32Array(m.count * w);
    for (let i = 0; i < m.count; i++) {
      for (let k = 0; k < 3; k++) { data[i * w + k] = p[i * 3 + k] / 32767 * m.scale; data[i * w + 3 + k] = n[i * 3 + k] / 127; }
      data[i * w + 6] = rand();
      for (let k = 0; k < m.extras; k++) data[i * w + 7 + k] = k === 2 ? x[i * m.extras + k] / 255 : x[i * m.extras + k];
    }
    return { data, width: w, count: m.count, lines: bytes(m.l, Uint16Array), faces: bytes(m.f, Uint16Array) };
  };

  // Bone matrices for one moment of a run, phase in radians.
  CB.runPose = phase => {
    const { M } = CB, out = new Float32Array(13 * 16), put = (i, m) => out.set(m, i * 16);
    const pivot = (m, x, y, r) => M.chain(m, M.move(x, y, 0), r, M.move(-x, -y, 0));
    const bob = 0.03 * Math.cos(phase * 2 + 0.9);
    const root = M.chain(M.move(0, bob, 0), M.rz(-0.13));
    put(0, root);
    const torso = pivot(root, 0, 0.05, M.chain(M.rz(-0.12), M.ry(0.2 * Math.sin(phase))));
    put(1, torso);
    put(2, pivot(torso, 0, 0.62, M.chain(M.ry(-0.2 * Math.sin(phase)), M.rz(0.16))));
    for (const [o, side, z] of [[0, 0, 1], [5, Math.PI, -1]]) {
      const p = phase + side, sw = Math.sin(p), c = Math.cos(p + 0.55);
      const thigh = pivot(root, 0, -0.02, M.rz(0.36 + 0.82 * sw));
      put(5 + o, thigh);
      const knee = 0.28 + 1.75 * Math.pow(Math.max(0, (c + 0.45) / 1.45), 1.35);
      const calf = pivot(thigh, 0, -0.46, M.rz(-knee));
      put(6 + o, calf);
      put(7 + o, pivot(calf, 0, -0.91, M.rz(0.1 - 0.75 * Math.max(0, -sw))));
      const arm = M.chain(torso, M.move(0, 0.53, z * 0.2), M.rx(-z * 0.16), M.rz(-0.12 - 0.95 * sw), M.move(0, -0.53, -z * 0.2));
      put(3 + o, arm);
      put(4 + o, pivot(arm, 0, 0.25, M.chain(M.rz(1.55 - 0.35 * sw), M.rx(z * 0.25))));
    }
    return out;
  };

  // --- Drawing ---
  const LIGHT = `
    uniform float uFade; uniform vec3 uKey; varying float vA; varying float vCut;
    float lit(vec3 n, vec3 v){
      float f=dot(n,v), rim=pow(1.-abs(f),2.4), key=max(0.,dot(n,normalize(uKey)));
      return (.1+.8*rim+.85*key*key)*(f<0.?.35:1.);
    }`;
  const FRAG = `
    uniform vec4 uRect; uniform float uOut; uniform vec3 uTint; uniform float uKind; varying float vA; varying float vCut;
    void main(){
      float a=vA;
      if(uKind>.5){ vec2 q=gl_PointCoord-.5; a*=smoothstep(.5,.12,length(q)); }
      vec2 c=gl_FragCoord.xy; float in_=step(uRect.x,c.x)*step(c.x,uRect.z)*step(uRect.y,c.y)*step(c.y,uRect.w);
      gl_FragColor=vec4(mix(vec3(1.),uTint,vCut)*a*mix(uOut,1.,in_),1.);
    }`;
  const make = (gl, mesh, vs, stride, attrs) => {
    const pr = CB.program(gl, LIGHT + vs, FRAG);
    const vb = CB.buffer(gl, mesh.data), lb = CB.buffer(gl, mesh.lines, gl.ELEMENT_ARRAY_BUFFER), fb = CB.buffer(gl, mesh.faces, gl.ELEMENT_ARRAY_BUFFER);
    return (set, k) => {
      gl.useProgram(pr.p);
      for (const [n, size, off] of attrs) CB.attr(gl, pr.a[n], vb, size, stride, off);
      set(pr.u);
      gl.uniform1f(pr.u.uKind, 0);
      gl.uniform1f(pr.u.uFace, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fb);
      // First the surface goes into the depth buffer only, so near lines can hide far ones.
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.colorMask(false, false, false, false);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      gl.drawElements(gl.TRIANGLES, mesh.faces.length, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.depthMask(false);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthFunc(gl.LEQUAL);
      gl.uniform1f(pr.u.uFade, k.faces);
      gl.drawElements(gl.TRIANGLES, mesh.faces.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(pr.u.uFace, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lb);
      gl.uniform1f(pr.u.uFade, k.lines);
      gl.drawElements(gl.LINES, mesh.lines.length, gl.UNSIGNED_SHORT, 0);
      gl.depthFunc(gl.GREATER);
      gl.uniform1f(pr.u.uFade, k.lines * k.behind);
      gl.drawElements(gl.LINES, mesh.lines.length, gl.UNSIGNED_SHORT, 0);
      gl.depthFunc(gl.LEQUAL);
      gl.uniform1f(pr.u.uFade, k.points); gl.uniform1f(pr.u.uKind, 1);
      gl.drawArrays(gl.POINTS, 0, mesh.count);
      gl.disable(gl.DEPTH_TEST);
    };
  };
  CB.drawBust = (gl, mesh) => make(gl, mesh, `
    attribute vec3 p; attribute vec3 n; attribute float r; attribute float k;
    uniform mat4 uView, uProj; uniform vec3 uTurn; uniform float uJaw, uTime, uSize, uFace;
    mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
    void main(){
      vec3 q=p, m=n;
      if(k<.5){
        float j=smoothstep(-.47,-.56,q.y)*smoothstep(.0,.5,q.z)*step(-1.2,q.y);
        mat3 J=rx(uJaw*j); vec3 h=vec3(0.,-.2,-.05); q=J*(q-h)+h; m=J*m;
        q+=m*.012*sin(uTime*1.4)*smoothstep(-1.2,-2.,q.y);
      }
      if(k<1.5){
        float w=smoothstep(-1.75,-.75,q.y); vec3 h=vec3(0.,-1.2,-.25);
        mat3 R=ry(uTurn.x*w)*rx(uTurn.y*w)*rz(uTurn.z*w); q=R*(q-h)+h; m=R*m;
      }
      vec4 e=uView*vec4(q,1.); vec3 en=mat3(uView)*m;
      vA=lit(en,normalize(-e.xyz))*uFade*smoothstep(-2.75,-1.7,p.y);
      if(uFace>.5) vA*=smoothstep(.55,1.,r+.35);
      vCut=0.;
      gl_Position=uProj*e; gl_PointSize=uSize*(.6+r*1.2)*(6./-e.z);
    }`, 8, [['p', 3, 0], ['n', 3, 3], ['r', 1, 6], ['k', 1, 7]]);
  CB.drawRunner = (gl, mesh) => make(gl, mesh, `
    attribute vec3 p; attribute vec3 n; attribute float r; attribute vec3 w;
    uniform mat4 uView, uProj, uBone[13]; uniform float uSize, uFace;
    void main(){
      mat4 b=uBone[int(w.x+.5)]*(1.-w.z)+uBone[int(w.y+.5)]*w.z;
      vec4 e=uView*(b*vec4(p,1.)); vec3 en=normalize(mat3(uView)*(mat3(b)*n));
      vA=lit(en,normalize(-e.xyz))*uFade;
      if(uFace>.5) vA*=.4+.6*r;
      vCut=0.;
      gl_Position=uProj*e; gl_PointSize=uSize*(.6+r*1.2)*(4./-e.z);
    }`, 10, [['p', 3, 0], ['n', 3, 3], ['r', 1, 6], ['w', 3, 7]]);
}

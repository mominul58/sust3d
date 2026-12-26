// Trees: pictures of real 3D trees seen from five heights (fast, two triangles each),
// swapped for full 3D trees close to the camera. Baked with EZ-Tree (MIT).
import * as THREE from 'three';
const BASE = new URL('./assets/', import.meta.url).href;
const META = [[5.25, 7.211], [5.5, 6.452], [6.5, 7.086], [4.52, 5.377]]; // half height, half frame (m)
const MAN = [[[0, 1958, 6354], [44036, 13440, 20160]], [[299396, 2223, 7200], [349364, 15360, 23040]], [[641204, 1589, 5400], [677428, 10200, 15300]], [[871228, 343, 1296], [879308, 448, 1152]]];
const load = (f, srgb = true, rep = false) => new THREE.TextureLoader().loadAsync(BASE + f).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
export const loadGrass = () => load('grass.webp', true, true);

// soft leaf edges without punching holes in the page behind the canvas
const SOFT = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const CALM = 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74)*vec3(1.04,.93,.86);';
const U = { nearC: { value: new THREE.Vector3(1e9, 0, 0) }, nearR: { value: 0 }, uM: { value: META.map(m => new THREE.Vector2(...m)) }, sunD: { value: new THREE.Vector3(0, 1, 0) } };
const HEAD = `attribute vec4 iP; attribute vec4 iC; uniform vec3 nearC; uniform float nearR; uniform vec2 uM[4]; uniform vec3 sunD; uniform float sw; uniform float uLight;
varying vec4 vF; varying float vMix; varying vec3 vRt; varying vec3 vFw; varying float vFl; varying vec3 vTint;
`;
const BODY = `
 float kd=floor(iC.w+.01), fl=fract(iC.w+.01)>.25?-1.:1.; vec2 mm=uM[int(kd)]; float s=iP.w; vec3 cen=iP.xyz+vec3(0.,mm.x*s,0.);
 vec3 dv=uLight>.5?normalize(sunD):normalize(cameraPosition-cen); dv=normalize(dv+vec3(1e-4,0.,1e-4));
 vRt=normalize(vec3(dv.z,0.,-dv.x)); vFw=normalize(vec3(dv.x,0.,dv.z)); vec3 u2=cross(dv,vRt);
 vec3 transformed=cen+(vRt*position.x+u2*position.y)*2.*mm.y*s;
 float hh=max(0.,position.y+.2); transformed.x+=sin(sw+iP.x*.07+iP.z*.05)*hh*.22; transformed.z+=cos(sw*.8+iP.z*.06)*hh*.16;
 if(distance(iP.xz,nearC.xz)<nearR) transformed=vec3(0.,-900.,0.);
 float e=clamp(asin(clamp(dv.y,0.,1.))/1.5708,0.,1.)*4., f0=floor(min(e,3.999)); vMix=smoothstep(.25,.75,e-f0);
 float ux=(kd+position.x*fl*.985+.5)/4., uy=.5-position.y*.985; vF=vec4(ux,1.-(f0+uy)/5.,ux,1.-(f0+1.+uy)/5.); vFl=fl; vTint=iC.rgb;`;
const FRAG = 'uniform sampler2D tA; uniform sampler2D tN; varying vec4 vF; varying float vMix; varying vec3 vRt; varying vec3 vFw; varying float vFl; varying vec3 vTint;\n';

export async function makeTrees(list, { sway, phone, tints, rnd }) {
  const [tA, tN] = await Promise.all([load('trees.webp'), load('trees-normal.webp', false)]);
  const group = new THREE.Group(), CS = 330, chunk = {};
  for (const t of list) (chunk[Math.floor(t.x / CS) + ',' + Math.floor(t.y / CS)] ||= []).push(t);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .42, ...SOFT });
  const patch = (light) => s => {
    Object.assign(s.uniforms, U, { sw: sway, tA: { value: tA }, tN: { value: tN }, uLight: { value: light } });
    s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', BODY).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#if defined( USE_SHADOWMAP ) || defined( USE_ENVMAP )\n worldPosition.xyz += normalize(sunD)*mm.y*s*.95;\n#endif');
    s.fragmentShader = FRAG + s.fragmentShader.replace('#include <map_fragment>', 'vec4 q0=texture2D(tA,vF.xy,-.6), q1=texture2D(tA,vF.zw,-.6); vec4 qq=vec4(mix(q0.rgb,q1.rgb,vMix),mix(q0.a,q1.a,vMix)); diffuseColor=vec4(qq.rgb*vTint,qq.a);' + CALM)
      .replace('#include <normal_fragment_maps>', 'vec3 nn=mix(texture2D(tN,vF.xy).rgb,texture2D(tN,vF.zw).rgb,vMix)*2.-1.; nn.x*=vFl; normal=normalize((viewMatrix*vec4(nn.x*vRt+vec3(0.,nn.y+.12,0.)+nn.z*vFw,0.)).xyz);');
  };
  mat.onBeforeCompile = patch(0);
  const dep = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, alphaTest: .42 }); dep.onBeforeCompile = patch(1);
  const quad = new THREE.PlaneGeometry(1, 1);
  for (const k in chunk) {
    const A = chunk[k], g = new THREE.InstancedBufferGeometry(), P = new Float32Array(A.length * 4), Q = new Float32Array(A.length * 4), bb = new THREE.Box3(), c = new THREE.Color();
    g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('normal', quad.attributes.normal); g.setAttribute('uv', quad.attributes.uv); g.instanceCount = A.length;
    A.forEach((t, i) => { P.set([t.x, t.z, -t.y, t.s], i * 4); const T = tints[t.k]; c.set(T[rnd() * T.length | 0]).multiplyScalar(.82 + rnd() * .34); t.c = c.clone(); t.f = rnd() < .5 ? .5 : 0; Q.set([c.r, c.g, c.b, t.k + t.f], i * 4); bb.expandByPoint(new THREE.Vector3(t.x, t.z, -t.y)); });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(Q, 4)); bb.expandByScalar(16); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dep; m.castShadow = m.receiveShadow = true; group.add(m);
  }
  // full 3D trees near the camera
  let near = null; const lastC = new THREE.Vector3(1e9, 0, 0), yaw = new Map(), cap = phone ? 7 : 26, RMAX = phone ? 30 : 62;
  const loadNear = async () => {
    const [buf, leaf, frond, bark] = await Promise.all([fetch(BASE + 'trees.bin').then(r => r.arrayBuffer()), load('leaf.webp'), load('frond.webp'), load('bark.webp', true, true)]);
    near = MAN.map((parts, k) => parts.map(([o, n, m], j) => {
      const g = new THREE.BufferGeometry(); let p = o; const pos = new Int16Array(buf, p, n * 3); p += n * 6; const uv = new Int16Array(buf, p, n * 2); p += n * 4; const ix = new Uint16Array(buf, p, m); p += m * 2; const nor = new Int8Array(buf, p, n * 3); p += n * 3; const cl = new Uint8Array(buf, p, n * 3);
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos, v => v / 1000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nor, v => v / 100), 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(uv, v => v / 2000), 2)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(cl, v => v / 200), 3)); g.setIndex(new THREE.BufferAttribute(ix.slice(), 1));
      const M = new THREE.MeshLambertMaterial({ map: j ? (k === 3 ? frond : leaf) : bark, vertexColors: true, side: j ? THREE.DoubleSide : THREE.FrontSide, alphaTest: j ? .4 : 0, ...(j ? SOFT : {}) });
      if (j) M.onBeforeCompile = s => { s.uniforms.sw = sway; s.vertexShader = 'uniform float sw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x+=sin(sw*1.4+position.x*1.7+position.y)*.035; transformed.y+=sin(sw*1.9+position.z*2.1)*.03;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\n' + CALM); };
      const im = new THREE.InstancedMesh(g, M, cap); im.count = 0; im.castShadow = true; im.receiveShadow = !j; im.frustumCulled = false; group.add(im); return im;
    })); lastC.x = 1e9;
  };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), one = new THREE.Color(1, 1, 1);
  return {
    group, loadNear, sun: d => U.sunD.value.copy(d),
    // returns true when the set of close trees changed (shadows need a redraw)
    update(cam, height) {
      if (!near) return false; const R0 = THREE.MathUtils.clamp((75 - height) * 1.6, 0, RMAX); if (cam.distanceTo(lastC) < 2.5 && Math.abs(R0 - lastC.r) < 8) return false; lastC.copy(cam); lastC.r = R0;
      let A = []; if (R0 > 3) for (const t of list) { const d = Math.hypot(t.x - cam.x, -t.y - cam.z); if (d < R0) A.push([d, t]); } A.sort((a, b) => a[0] - b[0]); let R = R0; if (A.length > cap) { R = A[cap][0]; A = A.slice(0, cap); }
      U.nearC.value.copy(cam); U.nearR.value = R; const n = [0, 0, 0, 0], keep = new Set();
      for (const [, t] of A) { let y = yaw.get(t); if (y === undefined) yaw.set(t, y = Math.atan2(cam.x - t.x, cam.z + t.y)); keep.add(t); M4.compose(new THREE.Vector3(t.x, t.z, -t.y), Q.setFromAxisAngle(UP, y), new THREE.Vector3(t.s, t.s, t.s)); near[t.k].forEach((im, j) => { im.setMatrixAt(n[t.k], M4); im.setColorAt(n[t.k], j ? t.c : one); }); n[t.k]++; }
      for (const t of yaw.keys()) if (!keep.has(t)) yaw.delete(t); near.forEach((p, k) => p.forEach(im => { im.count = n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; })); return true;
    }
  };
}

// Blades of grass that follow the camera at walking height
export function makeTufts({ mask, ground, heights, grid, bounds, sway, phone }) {
  const N = phone ? 2600 : 11000, W = phone ? 34 : 56, c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = 18 + Math.random() * 92, h = 46 + Math.random() * 74, b = (Math.random() - .5) * 46, v = 130 + Math.random() * 110 | 0, q = g.createLinearGradient(0, 128, 0, 128 - h); q.addColorStop(0, `rgb(${v * .55 | 0},${v * .55 | 0},${v * .55 | 0})`); q.addColorStop(1, `rgb(${v},${v},${v})`); g.strokeStyle = q; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 130); g.quadraticCurveTo(x + b * .2, 128 - h * .6, x + b, 128 - h); g.stroke(); }
  const t = new THREE.CanvasTexture(c), geo = new THREE.InstancedBufferGeometry(), p = [], u = [], ix = []; for (let k = 0; k < 2; k++) { const a = k * 1.57, o = p.length / 3; for (const [x, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { p.push(x * Math.cos(a), y, x * Math.sin(a)); u.push(x + .5, y); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); geo.setIndex(ix); geo.instanceCount = N; geo.setAttribute('io', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, (_, i) => i % 4 < 2 ? Math.random() * W : Math.random()), 4));
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, ...SOFT });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { sw: sway, mk: { value: mask }, gt: { value: ground }, ht: { value: heights }, gd: { value: new THREE.Vector3(...grid) }, bo: { value: new THREE.Vector4(...bounds) } });
    s.vertexShader = 'attribute vec4 io; uniform float sw; uniform sampler2D mk; uniform sampler2D gt; uniform sampler2D ht; uniform vec3 gd; uniform vec4 bo; varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', `float W=${W.toFixed(1)}; vec2 w=cameraPosition.xz+mod(io.xy-cameraPosition.xz,W)-W*.5; vec2 uvg=vec2((w.x-bo.x)/(bo.z-bo.x),(-w.y-bo.y)/(bo.w-bo.y)); float a=io.z*6.283, k=texture2D(mk,uvg).r; float d=distance(w,cameraPosition.xz); k*=smoothstep(W*.5,W*.36,d)*step(.5,k);
 vec2 gg=vec2((w.x-bo.x)/gd.z,(bo.w+w.y)/gd.z); float hy=texture2D(ht,(gg+.5)/gd.xy).r*255./8.; vec3 q=position*vec3(.55,.3+.34*io.w,.55); q.x+=sin(sw*1.7+w.x)*.05*position.y; vec3 transformed=vec3(w.x+(q.x*cos(a)-q.z*sin(a))*k,hy+q.y*k-.02,w.y+(q.x*sin(a)+q.z*cos(a))*k); if(k<.02) transformed=vec3(0.,-900.,0.); vG=texture2D(gt,uvg).rgb;`);
    s.fragmentShader = 'varying vec3 vG;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 bl=texture2D(map,vMapUv); diffuseColor=vec4(vG*(.35+1.05*bl.r),bl.a);'); };
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; return mesh;
}

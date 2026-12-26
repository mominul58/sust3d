// Walking people. Bodies and clothes shaped from MakeHuman's base mesh (CC0), eight steps per walk cycle.
import * as THREE from 'three';
const BASE = new URL('./assets/', import.meta.url).href, CYCLE = 1.42; // metres per two steps
const MAN = [[[0, 2222, 12600, 34088], [140744, 361, 1857, 5160]], [[163232, 2249, 12597, 34192], [305376, 372, 1854, 5196]], [[328428, 2289, 12600, 34356], [472656, 388, 1860, 5272]]];
const SHIRT = ['#7f93ad', '#c9c6ba', '#4e5d6e', '#8c4a45', '#5f7a66', '#b9a37c', '#39424f', '#a9b8c4', '#6b5a78', '#d6d3c8'], KURTA = ['#e6e2d6', '#c9d2d8', '#8fa0a8', '#d8c9a8', '#6f7f86'], KAMEEZ = ['#9c3d56', '#3f6f7c', '#c28a3c', '#5b4a7c', '#a8584a', '#3f7a5c', '#c77f94', '#34466e'], DARK = ['#2b3240', '#3a3a3c', '#54503f', '#232832', '#4a4038'], PALE = ['#dcd8cc', '#c8c4b8', '#e8e4da'], SCARF = ['#1d1b1e', '#cbb48c', '#8c5564', '#d9d2c2', '#3a4a62', '#6a4a3a'];
export async function makePeople(n, rnd, phone) {
  const buf = await fetch(BASE + 'people.bin?v=4').then(r => r.arrayBuffer()), group = new THREE.Group(), q = new THREE.Color(), pick = a => new THREE.Color(a[rnd() * a.length | 0]);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), dep = new THREE.MeshDepthMaterial();
  const blend = s => { s.vertexShader = 'attribute vec3 p2; attribute float iF;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=mix(position,p2,iF);'); };
  mat.onBeforeCompile = s => { blend(s); s.vertexShader = 'attribute float ty; attribute vec3 iA; attribute vec3 iB; attribute vec3 iS;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor.rgb=color*(ty<.5?vec3(1.):ty<1.5?iA:ty<2.5?iB:iS);'); };
  dep.onBeforeCompile = blend;
  const meshes = MAN.map(lods => lods.map(([o, nv, ni, bl]) => {
    const ix = new THREE.BufferAttribute(new Uint16Array(buf, o, ni).slice(), 1), c = new Uint8Array(buf, o + ni * 2, nv * 4), P = new Int16Array(buf, o + bl, nv * 24), C = new Float32Array(nv * 3), Y = new Float32Array(nv);
    for (let i = 0; i < nv; i++) { q.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, THREE.SRGBColorSpace); C.set([q.r, q.g, q.b], i * 3); Y[i] = c[i * 4 + 3]; }
    const cA = new THREE.BufferAttribute(C, 3), yA = new THREE.BufferAttribute(Y, 1), F = Array.from({ length: 8 }, (_, f) => new THREE.BufferAttribute(Float32Array.from(P.subarray(f * nv * 3, (f + 1) * nv * 3), v => v / 1000), 3));
    return F.map((p, f) => { const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', p); g.setAttribute('p2', F[(f + 1) % 8]); g.setAttribute('color', cA); g.setAttribute('ty', yA); g.computeVertexNormals(); for (const [k, s] of [['iA', 3], ['iB', 3], ['iS', 3], ['iF', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.InstancedMesh(g, mat, n); m.customDepthMaterial = dep; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; group.add(m); return m; });
  }));
  const who = Array.from({ length: n }, () => { const r = rnd(), k = r < .55 ? 0 : r < .7 ? 1 : 2; return { k, a: pick(k === 0 ? SHIRT : k === 1 ? KURTA : KAMEEZ), b: pick(k === 0 ? DARK : k === 1 ? PALE : rnd() < .5 ? DARK : PALE), s: pick(SCARF), h: .93 + rnd() * .11, p: rnd() * 8 }; });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), near = phone ? 14 : 34;
  // at(i) -> [x, y, z, heading, distance walked]
  return { group, update(cam, at) {
    for (const a of meshes) for (const b of a) for (const m of b) m.count = 0;
    for (let i = 0; i < n; i++) { const w = who[i], [x, y, z, a, d] = at(i), ph = ((d / (CYCLE * w.h) * 8 + w.p) % 8 + 8) % 8, f = Math.floor(ph) % 8; V.set(x, z, -y); const m = meshes[w.k][V.distanceToSquared(cam) < near * near ? 0 : 1][f], j = m.count++; m.setMatrixAt(j, M4.compose(V, Q.setFromAxisAngle(UP, a), S.setScalar(w.h))); const g = m.geometry.attributes; g.iA.setXYZ(j, w.a.r, w.a.g, w.a.b); g.iB.setXYZ(j, w.b.r, w.b.g, w.b.b); g.iS.setXYZ(j, w.s.r, w.s.g, w.s.b); g.iF.setX(j, ph - Math.floor(ph)); }
    for (const a of meshes) for (const b of a) for (const m of b) if (m.count) { m.instanceMatrix.needsUpdate = true; for (const k of ['iA', 'iB', 'iS', 'iF']) m.geometry.attributes[k].needsUpdate = true; }
  } };
}

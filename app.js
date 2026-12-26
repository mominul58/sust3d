// SUST 3D campus. Geometry: campus-data.js. Buildings (names, floors, looks): buildings.js.
import * as THREE from 'three';
import { MapControls } from './lib/MapControls.js';

const C = window.CAMPUS, B = window.BUILDINGS;
const $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const phone = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const step = (t, p) => new Promise(r => { $('lBar').style.width = p + '%'; setTimeout(r, 0); });
const FLOOR = 3.3;

/* ---------- words ---------- */
const T = {
  en: { title: 'SUST 3D', sub: 'Shahjalal University of Science and Technology, Sylhet', places: 'Places', day: 'Day', eve: 'Evening', night: 'Night', rain: 'Rain', walk: 'Walk', tour: 'Tour', names: 'Names', photo: 'Photo', about: 'About', by: 'by Md. Mominul Islam', walkhere: 'Walk here', yourphoto: 'Your photo', hold: 'Press and hold the picture to save or share it.', save: 'Save', abouth: 'About this map', search: 'Search halls, buildings, food…', none: 'No place matches. Try a shorter word.', floors: 'floors', floor: 'floor', area: 'm² footprint', est: 'The floor count is an estimate.', tipMap: phone ? 'Drag to move. Two fingers to turn and zoom. Tap a building.' : 'Drag to move, right-drag to turn, scroll to zoom. Click a building.', tipWalk: phone ? 'Use the stick to walk. Drag to look around.' : 'W A S D or arrow keys to walk. Drag to look around.', tipTour: 'Touch the map to stop the tour.' },
  bn: { title: 'সাস্ট থ্রিডি', sub: 'শাহজালাল বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়, সিলেট', places: 'জায়গা', day: 'দিন', eve: 'বিকেল', night: 'রাত', rain: 'বৃষ্টি', walk: 'হাঁটুন', tour: 'ট্যুর', names: 'নাম', photo: 'ছবি', about: 'তথ্য', by: 'তৈরি: মোঃ মমিনুল ইসলাম', walkhere: 'এখানে হাঁটুন', yourphoto: 'আপনার ছবি', hold: 'সেভ বা শেয়ার করতে ছবিটি চেপে ধরুন।', save: 'সেভ', abouth: 'এই ম্যাপ সম্পর্কে', search: 'হল, ভবন, খাবারের দোকান খুঁজুন…', none: 'কিছু পাওয়া যায়নি। ছোট শব্দ দিয়ে দেখুন।', floors: 'তলা', floor: 'তলা', area: 'বর্গমিটার জায়গা', est: 'তলার সংখ্যাটি আনুমানিক।', tipMap: phone ? 'টেনে সরান। দুই আঙুলে ঘোরান ও জুম করুন। ভবনে চাপ দিন।' : 'টেনে সরান, ডান বোতামে ঘোরান, স্ক্রলে জুম। ভবনে ক্লিক করুন।', tipWalk: phone ? 'স্টিক দিয়ে হাঁটুন। টেনে চারপাশ দেখুন।' : 'W A S D বা তীর চিহ্ন দিয়ে হাঁটুন। টেনে চারপাশ দেখুন।', tipTour: 'ট্যুর থামাতে ম্যাপে চাপ দিন।' }
};
const CAT = { academic: ['Academic', 'একাডেমিক'], admin: ['Administration', 'প্রশাসন'], hall: ['Hall', 'হল'], residence: ['Residence', 'আবাসন'], food: ['Food', 'খাবার'], service: ['Service', 'সেবা'], culture: ['Culture', 'সংস্কৃতি'], sport: ['Sport', 'খেলাধুলা'], faith: ['Mosque', 'মসজিদ'], place: ['Landmark', 'দর্শনীয় স্থান'], other: ['Building', 'ভবন'] };
const ABOUT = {
  en: `<p>A 3D model of the SUST campus by Md. Mominul Islam, Department of GEE, SUST. This is a personal project, not an official university map.</p>
<h3>Taken from map data</h3><p>Building outlines, roads, lakes, canals, fields and most names come from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL), December 2026.</p>
<h3>Taken from photos</h3><p>The brick of Academic Building D, the white Central Library, the Shaheed Minar and the main gate follow public photos on Wikimedia Commons, in simplified form.</p>
<h3>Estimated or symbolic</h3><p>Most floor counts, wall colours and windows. Hill heights: the tilas are in roughly the right places, but their shape is not surveyed. Trees, people, vehicles and houses outside the campus. Chetona ’71 is a simple stand-in for the real sculpture.</p>`,
  bn: `<p>সাস্ট ক্যাম্পাসের থ্রিডি মডেল। তৈরি করেছেন মোঃ মমিনুল ইসলাম, জিইই বিভাগ, সাস্ট। এটি ব্যক্তিগত উদ্যোগ, বিশ্ববিদ্যালয়ের অফিশিয়াল ম্যাপ নয়।</p>
<h3>ম্যাপ ডেটা থেকে নেওয়া</h3><p>ভবনের সীমানা, রাস্তা, লেক, খাল, মাঠ ও বেশির ভাগ নাম <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL) থেকে, ডিসেম্বর ২০২৬।</p>
<h3>ছবি দেখে তৈরি</h3><p>ডি বিল্ডিংয়ের ইট, সাদা কেন্দ্রীয় গ্রন্থাগার, শহীদ মিনার ও প্রধান ফটক উইকিমিডিয়া কমন্সের ছবি দেখে সরলভাবে বানানো।</p>
<h3>আনুমানিক বা প্রতীকী</h3><p>বেশির ভাগ ভবনের তলার সংখ্যা, দেয়ালের রং ও জানালা। টিলার অবস্থান মোটামুটি ঠিক, তবে উচ্চতা ও আকৃতি জরিপ করা নয়। গাছ, মানুষ, যানবাহন ও ক্যাম্পাসের বাইরের ঘরবাড়ি। চেতনা ’৭১ আসল ভাস্কর্যের একটি সরল রূপ।</p>`
};
let lang = store.get('sust3d-lang') === 'bn' ? 'bn' : 'en';
const t = k => T[lang][k];
const num = n => lang === 'bn' ? n.toLocaleString('bn-BD') : n.toLocaleString('en-US');

/* ---------- renderer ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('lText').textContent = '3D needs WebGL, which this browser has turned off. Please open the page in Chrome, Safari or Firefox.'; $('lBar').parentNode.remove(); throw e; }
let ratio = Math.min(devicePixelRatio, phone ? 1.75 : 2);
renderer.setPixelRatio(ratio);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xbfd9e6, 900, 4200);
const camera = new THREE.PerspectiveCamera(46, 1, 2, 9000);
const controls = new MapControls(camera, $('c'));
Object.assign(controls, { enableDamping: true, dampingFactor: .08, maxPolarAngle: 1.47, minDistance: 28, maxDistance: 2300, zoomSpeed: 1.1, rotateSpeed: .7 });
const maxAni = Math.min(8, renderer.capabilities.getMaxAnisotropy());

/* ---------- terrain ---------- */
const [gw, gh, gs] = C.grid, [bx0, by0, bx1, by1] = C.bounds;
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const HB = bytes(C.height);
function hAt(x, y) { // metres, x east, y north
  const gx = (x - bx0) / gs, gy = (by1 - y) / gs;
  if (gx < 0 || gy < 0 || gx >= gw - 1 || gy >= gh - 1) return 0;
  const i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = j * gw + i;
  return (HB[k] * (1 - u) * (1 - v) + HB[k + 1] * u * (1 - v) + HB[k + gw] * (1 - u) * v + HB[k + gw + 1] * u * v) / 8;
}
const pts = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };
const area2 = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return s; };
const wind = (r, ccw) => (area2(r) < 0) === ccw ? r.slice().reverse() : r;
const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/* ---------- geometry bag ---------- */
class Bag {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, z, -y); this.n.push(nx, nz, -ny); this.u.push(u, v); this.c.push(c.r, c.g, c.b); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // vertical wall from a to b (outward side on the right of a->b), z0..z1
  wall(a, b, z0, z1, u0, u1, v0, v1, c, flip) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, s = flip ? -1 : 1, nx = dy / l * s, ny = -dx / l * s;
    const q = [this.v(a[0], a[1], z0, nx, ny, 0, u0, v0, c), this.v(b[0], b[1], z0, nx, ny, 0, u1, v0, c), this.v(b[0], b[1], z1, nx, ny, 0, u1, v1, c), this.v(a[0], a[1], z1, nx, ny, 0, u0, v1, c)];
    flip ? this.quad(q[3], q[2], q[1], q[0]) : this.quad(...q);
  }
  flat(rings, z, c, s = .1) {
    const o = wind(rings[0], true), h = rings.slice(1).map(r => wind(r, false)), V = r => r.map(p => new THREE.Vector2(p[0], p[1]));
    const all = [o, ...h].flat(), base = this.p.length / 3;
    for (const p of all) this.v(p[0], p[1], z, 0, 0, 1, p[0] * s, p[1] * s, c);
    for (const f of THREE.ShapeUtils.triangulateShape(V(o), h.map(V))) this.i.push(base + f[0], base + f[1], base + f[2]);
  }
  box(x, y, z0, w, d, h, ang, c, u = 0, vv = 0) {
    const ca = Math.cos(ang), sa = Math.sin(ang), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * ca - b * d / 2 * sa, y + a * w / 2 * sa + b * d / 2 * ca]);
    for (let i = 0; i < 4; i++) this.wall(k[i], k[(i + 1) % 4], z0, z0 + h, u, u, vv, vv, c);
    const q = k.map(p => this.v(p[0], p[1], z0 + h, 0, 0, 1, 0, 0, c)); this.quad(...q); return k;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
const col = h => new THREE.Color(h);
const add = (geo, mat, cast, recv, order) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = !!recv; if (order) m.renderOrder = order; m.matrixAutoUpdate = false; scene.add(m); return m; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, rep, srgb = true) => { const x = new THREE.CanvasTexture(c); if (rep) x.wrapS = x.wrapT = THREE.RepeatWrapping; if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = maxAni; return x; };

/* ---------- facades: 8 bays x 8 floors per texture ---------- */
const lit = []; // materials that glow at night
function facade(st) {
  const S = 128, N = 8, [c, g] = canvas(S * N, S * N), [e, h] = canvas(S * N, S * N);
  const base = { brick: '#bd9070', white: '#eeebe2', cream: '#efe2c6', glass: '#e4e7e4', shed: '#b9c0bf', mosque: '#f5f3ea', town: '#ffffff' }[st];
  g.fillStyle = base; g.fillRect(0, 0, S * N, S * N); h.fillStyle = '#000'; h.fillRect(0, 0, S * N, S * N);
  if (st === 'brick') for (let y = 0; y < S * N; y += 4) { g.fillStyle = `rgba(${y % 8 ? '90,45,25' : '255,215,180'},${.05 + rnd() * .09})`; g.fillRect(0, y, S * N, 2); }
  else for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(90,80,60,${rnd() * .035})`; g.fillRect(rnd() * S * N, rnd() * S * N, 4 + rnd() * 16, 30 + rnd() * 160); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * S, y = j * S, on = rnd() < .5, warm = ['#ffd58a', '#ffe9bd', '#fff4da', '#ffc76a'][rnd() * 4 | 0];
    const win = (a, b, w, hh, nx = 2, ny = 1) => {
      const gr = g.createLinearGradient(0, y + b, 0, y + b + hh); gr.addColorStop(0, '#33505a'); gr.addColorStop(1, '#5f7f88');
      g.fillStyle = gr; g.fillRect(x + a, y + b, w, hh);
      g.strokeStyle = st === 'brick' ? '#dfe6e2' : '#f7f7f2'; g.lineWidth = 3; g.strokeRect(x + a, y + b, w, hh); g.beginPath();
      for (let q = 1; q < nx; q++) { g.moveTo(x + a + w * q / nx, y + b); g.lineTo(x + a + w * q / nx, y + b + hh); }
      for (let q = 1; q < ny; q++) { g.moveTo(x + a, y + b + hh * q / ny); g.lineTo(x + a + w, y + b + hh * q / ny); } g.stroke();
      if (on) { h.fillStyle = warm; h.globalAlpha = .6 + rnd() * .4; h.fillRect(x + a + 2, y + b + 2, w - 4, hh - 4); h.globalAlpha = 1; }
    };
    if (st === 'brick') { win(26, 34, 84, 50, 4, 2); g.fillStyle = '#d8b799'; g.fillRect(x, y + S - 6, S, 6); g.fillStyle = '#f4f1e8'; g.fillRect(x, y, 9, S); g.fillRect(x + S - 3, y, 3, S); }
    else if (st === 'white') { win(0, 40, S, 40, 3, 1); g.fillStyle = 'rgba(60,60,50,.22)'; g.fillRect(x, y + 32, S, 8); g.fillStyle = '#d9d5c8'; g.fillRect(x, y + S - 5, S, 5); }
    else if (st === 'glass') { win(6, 10, S - 12, S - 34, 3, 2); g.fillStyle = '#c9cfcc'; g.fillRect(x, y + S - 16, S, 16); }
    else if (st === 'shed') { g.fillStyle = 'rgba(60,70,72,.22)'; for (let q = 0; q < S; q += 8) g.fillRect(x + q, y, 3, S); }
    else if (st === 'mosque') { g.fillStyle = '#2f6b57'; g.beginPath(); g.moveTo(x + 38, y + 104); g.lineTo(x + 38, y + 52); g.quadraticCurveTo(x + 40, y + 28, x + 64, y + 16); g.quadraticCurveTo(x + 88, y + 28, x + 90, y + 52); g.lineTo(x + 90, y + 104); g.fill(); g.strokeStyle = '#d9c48a'; g.lineWidth = 4; g.stroke(); if (on) { h.fillStyle = '#c8ffd9'; h.fillRect(x + 42, y + 52, 44, 50); } }
    else if (st === 'cream') { win(24, 36, 80, 52, 3, 2); g.fillStyle = '#c96f4a'; g.fillRect(x, y + S - 9, S, 9); g.fillStyle = 'rgba(70,50,30,.25)'; g.fillRect(x + 16, y + 30, 96, 7); }
    else { win(30, 40, 66, 46, 2, 1); g.fillStyle = 'rgba(70,70,70,.16)'; g.fillRect(x, y + S - 6, S, 6); }
  }
  const m = new THREE.MeshLambertMaterial({ map: tex(c, 1), emissiveMap: tex(e, 1), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
  if (st !== 'shed') lit.push(m); return m;
}

/* ---------- build ---------- */
const pick = [], hit = []; // invisible prisms for tapping
const labels = [], water = {}, movers = [];
const sway = { value: 0 };
async function build() {
  await step('', 12);
  // ground texture
  const TW = phone ? 1024 : 2048, TH = Math.round(TW * (by1 - by0) / (bx1 - bx0)), [gc, g] = canvas(TW, TH), sx = TW / (bx1 - bx0), px = (x, y) => [(x - bx0) * sx, (by1 - y) * sx];
  g.fillStyle = '#8d9f68'; g.fillRect(0, 0, TW, TH);
  const patch = ['#99a76a', '#849a60', '#a9ac72', '#92a366', '#7e9560', '#b3ae7a'];
  for (let k = 0; k < 420; k++) { g.save(); g.translate(rnd() * TW, rnd() * TH); g.rotate((rnd() < .5 ? .12 : 1.64) + rnd() * .1); g.globalAlpha = .55; g.fillStyle = patch[rnd() * 6 | 0]; g.fillRect(0, 0, TW * (.02 + rnd() * .04), TW * (.015 + rnd() * .03)); g.restore(); }
  const path = r => { g.beginPath(); pts(r).forEach((p, i) => { const q = px(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); };
  C.campus.forEach(r => { path(r[0]); g.fillStyle = '#7d9759'; g.fill(); g.save(); g.clip(); for (let k = 0; k < 900; k++) { const [x, y] = [rnd() * TW, rnd() * TH], R = TW * (.004 + rnd() * .022), q = g.createRadialGradient(x, y, 0, x, y, R); const c = ['108,138,74', '146,166,102', '92,122,68', '162,168,110'][rnd() * 4 | 0]; q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); } g.restore(); });
  // worn, sandy verges beside roads
  g.globalAlpha = .3; g.strokeStyle = '#b9a878'; g.lineWidth = 7 * sx; g.lineJoin = 'round'; for (const r of C.road) for (const q of r) { path(q); g.stroke(); } g.globalAlpha = 1;
  const [dc, dg] = canvas(256, 256); dg.fillStyle = '#808080'; dg.fillRect(0, 0, 256, 256); for (let k = 0; k < 9000; k++) { const s = 90 + rnd() * 76 | 0; dg.fillStyle = `rgb(${s},${s},${s})`; dg.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 3); }
  const detail = tex(dc, 1, false);
  const gmat = new THREE.MeshLambertMaterial({ map: tex(gc) });
  gmat.onBeforeCompile = s => { s.uniforms.dt = { value: detail }; s.fragmentShader = 'uniform sampler2D dt;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= .55 + .9*mix(texture2D(dt,vMapUv*vec2(150.,172.)).r, texture2D(dt,vMapUv*vec2(23.,27.)).r,.5);'); };
  const gg = new THREE.PlaneGeometry(1, 1, gw - 1, gh - 1), gp = gg.attributes.position, gu = gg.attributes.uv;
  for (let j = 0, k = 0; j < gh; j++) for (let i = 0; i < gw; i++, k++) { const x = bx0 + i * gs, y = by1 - j * gs; gp.setXYZ(k, x, HB[k] / 8, -y); gu.setXY(k, (x - bx0) / (bx1 - bx0), 1 - (by1 - y) / (by1 - by0)); }
  gg.computeVertexNormals(); gg.computeBoundingSphere(); add(gg, gmat, false, true);
  const far = new THREE.Mesh(new THREE.CircleGeometry(8000, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x8a9c66 })); far.position.y = -1.2; scene.add(far);

  await step('', 26);
  // flat layers
  const layer = (polys, z, c, o, uv = .1) => { const b = new Bag(); for (const r of polys) b.flat(r.map(q => Array.isArray(q[0]) ? q : pts(q)), z, col(c), uv); const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: null, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 4 }); return add(b.geo(), m, false, true, o); };
  const [ac, ag] = canvas(256, 256); ag.fillStyle = '#e6e6e6'; ag.fillRect(0, 0, 256, 256); for (let k = 0; k < 7000; k++) { const s = 200 + rnd() * 55 | 0; ag.fillStyle = `rgb(${s},${s},${s})`; ag.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
  const asphalt = tex(ac, 1);
  const kerb = layer(C.road, .06, '#b8ad93', 1); kerb.visible = false;
  layer(C.road, .12, '#6f7274', 2).material.map = asphalt; layer(C.hwy, .08, '#64676a', 1).material.map = asphalt;
  layer([C.walk[0]], .1, '#c9b7a2', 1).material.map = asphalt; layer([C.walk[1]], .1, '#b79f7c', 1).material.map = asphalt; // pedestrian roads: paved, unpaved
  layer(C.field, .1, '#92b065', 2); layer([[C.sub]], .1, '#b3b0a6', 2);
  const circle = (x, y, r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.2832), y + r * Math.sin(i / n * 6.2832)]);
  const [rx, ry] = C.round; layer([[circle(rx, ry, 16.3)]], .25, '#cfc9bb', 3); layer([[circle(rx, ry, 15.7)]], .32, '#82a75a', 4); layer([[circle(rx, ry, 5)]], .4, '#c4573b', 5);
  ['#5b9a78', '#5b9a78', '#b8694c', '#55918a'].forEach((c, i) => layer([[C.pitch[i]]], .12, c, 2));
  // court lines, field strip
  const L = new Bag(), W = col('#ffffff'), line = (a, b, w, z = .2) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; L.quad(L.v(a[0] - nx, a[1] - ny, z, 0, 0, 1, 0, 0, W), L.v(b[0] - nx, b[1] - ny, z, 0, 0, 1, 0, 0, W), L.v(b[0] + nx, b[1] + ny, z, 0, 0, 1, 0, 0, W), L.v(a[0] + nx, a[1] + ny, z, 0, 0, 1, 0, 0, W)); };
  for (const p of C.pitch) { const q = pts(p), cx = q.reduce((s, a) => s + a[0], 0) / 4, cy = q.reduce((s, a) => s + a[1], 0) / 4, k = q.map(a => [cx + (a[0] - cx) * .88, cy + (a[1] - cy) * .88]); k.forEach((a, i) => line(a, k[(i + 1) % 4], .35)); line([(k[0][0] + k[1][0]) / 2, (k[0][1] + k[1][1]) / 2], [(k[2][0] + k[3][0]) / 2, (k[2][1] + k[3][1]) / 2], .35); }
  const along = (P, d) => { for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l || i === P.length - 2) { const u = Math.min(1, d / l), dx = (P[i + 1][0] - P[i][0]) / l, dy = (P[i + 1][1] - P[i][1]) / l; return [P[i][0] + dx * l * u, P[i][1] + dy * l * u, dx, dy]; } d -= l; } };
  const len = P => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  const K = C.kilo, KL = len(K);
  for (let d = 8; d < KL - 8; d += 9) { const a = along(K, d), b = along(K, d + 4); line(a, b, .3, .26); }
  add(L.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }), false, true, 5);
  const F = pts(C.field[0][0]), fx = F.reduce((s, a) => s + a[0], 0) / F.length, fy = F.reduce((s, a) => s + a[1], 0) / F.length;
  layer([[[[fx - 1.7, fy - 11], [fx + 1.7, fy - 11], [fx + 1.7, fy + 11], [fx - 1.7, fy + 11]]]], .16, '#d3bd86', 3);
  // water
  { const [c, w] = canvas(256, 256), im = w.createImageData(256, 256), f = (x, y) => Math.sin(x * .0982 + Math.sin(y * .0491) * 2) + Math.sin(y * .1473 + Math.sin(x * .0736) * 1.6) * .8 + Math.sin((x + y) * .1227) * .6;
    for (let y = 0, k = 0; y < 256; y++) for (let x = 0; x < 256; x++, k += 4) { const a = f(x + 1, y) - f(x - 1, y), b = f(x, y + 1) - f(x, y - 1); im.data[k] = 128 + a * 90; im.data[k + 1] = 128 + b * 90; im.data[k + 2] = 235; im.data[k + 3] = 255; } w.putImageData(im, 0, 0);
    const b = new Bag(); for (const r of C.water) b.flat(r.map(pts), .08, W, .035);
    water.n = tex(c, 1, false); water.m = new THREE.MeshStandardMaterial({ color: 0x2f6f73, roughness: .16, metalness: .1, normalMap: water.n, normalScale: new THREE.Vector2(.22, .22), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); add(b.geo(), water.m, false, true, 1); }

  await step('', 42);
  // campus buildings
  const W8 = {}, face = st => W8[st] || (W8[st] = { b: new Bag(), m: facade(st) }), roof = new Bag(), trim = new Bag();
  const RC = { brick: '#b9b2a4', white: '#d5d2c8', cream: '#c9c3b5', glass: '#bfc4c2', shed: '#8fa3a8', mosque: '#dfe3d8' }, TC = { brick: '#a98363', white: '#e7e3d8', cream: '#dfcda8', glass: '#d5dad8', shed: '#7f9297', mosque: '#ffffff' };
  const offset = (r, d) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; let e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]]; const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1, n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const q = m[0] * m[0] + m[1] * m[1], k = q < .5 ? 1 : 2 / q; return [p[0] + m[0] * k * d, p[1] + m[1] * k * d]; });
  B.forEach((o, id) => {
    const Hh = o.fl * FLOOR + (o.st === 'shed' ? 2.5 : .5), F8 = face(o.st), tone = col('#ffffff').multiplyScalar(.94 + rnd() * .08), tc = col(TC[o.st]), rc = col(RC[o.st]);
    let sxx = 0, syy = 0, sn = 0; o.h = Hh;
    o.rings = o.parts.map(rs => rs.map((r, i) => wind(r, i === 0)));
    for (const rs of o.rings) {
      const ph = new Bag(); let uo = rnd() * 8 | 0;
      for (const r of rs) {
        const off = offset(r, o.st === 'brick' ? .75 : .3), top = Hh + (o.st === 'shed' ? .2 : 1.05), low = Hh - (o.st === 'brick' ? .45 : 0);
        for (let i = 0; i < r.length; i++) {
          const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = l > 2 ? Math.max(1, Math.round(l / 3.7)) : 0, v0 = -.5 / FLOOR / 8 * 0;
          F8.b.wall(a, b, 0, Hh, n ? uo / 8 : .11 / 8, n ? (uo + n) / 8 : .11 / 8, v0, Hh / FLOOR / 8, tone); uo += n;
          const c = off[i], d = off[(i + 1) % r.length];
          trim.wall(c, d, low, top, 0, 0, 0, 0, tc); trim.wall(a, b, Hh, top, 0, 0, 0, 0, tc, true);
          trim.quad(trim.v(c[0], c[1], top, 0, 0, 1, 0, 0, tc), trim.v(d[0], d[1], top, 0, 0, 1, 0, 0, tc), trim.v(b[0], b[1], top, 0, 0, 1, 0, 0, tc), trim.v(a[0], a[1], top, 0, 0, 1, 0, 0, tc));
          trim.quad(trim.v(a[0], a[1], low, 0, 0, -1, 0, 0, tc), trim.v(b[0], b[1], low, 0, 0, -1, 0, 0, tc), trim.v(d[0], d[1], low, 0, 0, -1, 0, 0, tc), trim.v(c[0], c[1], low, 0, 0, -1, 0, 0, tc));
          ph.wall(a, b, 0, Hh + 1, 0, 0, 0, 0, tc);
        }
      }
      roof.flat(rs, Hh + .02, rc); ph.flat(rs, Hh + 1, rc);
      const m = new THREE.Mesh(ph.geo()); m.userData.b = id; pick.push(m);
      const bb = rs[0].reduce((q, p) => [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])], [1e9, 1e9, -1e9, -1e9]); hit.push({ bb, rs });
      const A = Math.abs(area2(rs[0])) / 2; sxx += (bb[0] + bb[2]) / 2 * A; syy += (bb[1] + bb[3]) / 2 * A; sn += A;
      const free = (x, y) => inside(rs[0], x, y) && !rs.slice(1).some(h => inside(h, x, y));
      // stair heads and water tanks on the roofs
      if (!['shed', 'mosque'].includes(o.st) && A > 160) for (let k = 0, want = Math.min(7, 1 + A / 420 | 0), tr = 0; k < want && tr < 90; tr++) {
        const x = bb[0] + rnd() * (bb[2] - bb[0]), y = bb[1] + rnd() * (bb[3] - bb[1]); if (![[0, 0], [3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]].every(q => free(x + q[0], y + q[1]))) continue;
        if (k % 3 === 0) roof.box(x, y, Hh, 4.2, 3.6, 2.7, .3, tc); else for (let q = 0; q < 2; q++) { const cc = circle(x + q * 1.9 - 1, y, .85, 8); for (let i = 0; i < 8; i++) roof.wall(cc[i], cc[(i + 1) % 8], Hh, Hh + 1.9, 0, 0, 0, 0, col('#25282a')); roof.flat([cc], Hh + 1.9, col('#33373a')); } k++;
      }
      if (o.st === 'mosque') { const R = Math.min(bb[2] - bb[0], bb[3] - bb[1]) * .24, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, dm = add(new THREE.SphereGeometry(R, 24, 14, 0, 6.2832, 0, 1.75).scale(1, 1.12, 1).translate(cx, Hh + R * .25, -cy), new THREE.MeshStandardMaterial({ color: 0x2f8a63, roughness: .35 }), true, true); hit.dome = dm; roof.box(cx, cy, Hh + R * 1.3, .3, .3, 2.2, 0, col('#e8c65a')); const [qx, qy] = rs[0][0]; roof.box(qx, qy, 0, 2.4, 2.4, Hh + 11, .2, col('#f3f1e6')); add(new THREE.SphereGeometry(1.7, 12, 8).translate(qx, Hh + 12, -qy), dm.material, true); }
    }
    o.x = sxx / sn; o.y = syy / sn;
    if (o.rings.length === 1 && !inside(o.rings[0][0], o.x, o.y)) { /* L and ring shapes: keep the box centre */ }
    if (o.id === 'library') { const r = o.rings[0][0]; for (const k of [0, 5]) roof.box((r[k][0] * 5 + o.x) / 6, (r[k][1] * 5 + o.y) / 6, 0, 8, 7.5, Hh + 4.6, 0, col('#e9e6db')); }
  });
  for (const k in W8) if (k !== 'town') add(W8[k].b.geo(), W8[k].m, true, true);
  await step('', 58);

  // homes around the campus
  const tw = face('town'), walls = ['#e8dcc3', '#d9e2dc', '#e6cdb8', '#cfd9e2', '#ece7dc', '#d8c5a8', '#c7d6c0', '#e9d28f'].map(col), tin = ['#8a979c', '#a4553c', '#6d8794', '#97a3a5', '#7a4a3a', '#5b7f77'].map(col);
  for (let k = 0; k < C.town.length; k += 5) {
    const [x, y, w, d, a] = C.town.slice(k, k + 5), an = a * Math.PI / 180, A = w * d, flat = A > 130 && rnd() < .75, fl = flat ? 1 + (rnd() * (A > 260 ? 4 : 3) | 0) : 1, h = fl * FLOOR + .3, c = walls[rnd() * 8 | 0], ca = Math.cos(an), sa = Math.sin(an), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2 * ca - j * d / 2 * sa, y + i * w / 2 * sa + j * d / 2 * ca]), uo = rnd() * 8 | 0;
    for (let i = 0; i < 4; i++) { const l = i % 2 ? d : w, n = Math.max(1, Math.round(l / 3.8)); tw.b.wall(q[i], q[(i + 1) % 4], 0, h, uo / 8, (uo + n) / 8, 0, h / FLOOR / 8, c); }
    if (flat) { roof.flat([q], h, col('#c2bdb0')); if (rnd() < .5) roof.box(x, y, h, 3.4, 3, 2.4, an, c); }
    else { // gable
      const L2 = w >= d, rh = Math.min(w, d) * .3, m1 = L2 ? [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2] : [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], m0 = L2 ? [(q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2] : [(q[3][0] + q[2][0]) / 2, (q[3][1] + q[2][1]) / 2], tc = tin[rnd() * 6 | 0];
      const sl = (a, b, m, n) => { const u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u) || 1, nx = u[1] / l, ny = -u[0] / l, s = [nx * .55, ny * .55, .83]; roof.quad(roof.v(a[0] + nx * .4, a[1] + ny * .4, h - .15, ...s, 0, 0, tc), roof.v(b[0] + nx * .4, b[1] + ny * .4, h - .15, ...s, 0, 0, tc), roof.v(m[0], m[1], h + rh, ...s, 0, 0, tc), roof.v(n[0], n[1], h + rh, ...s, 0, 0, tc)); };
      const tri = (a, b, m) => { const u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u) || 1, s = [u[1] / l, -u[0] / l, 0]; roof.i.push(roof.v(a[0], a[1], h, ...s, 0, 0, c), roof.v(b[0], b[1], h, ...s, 0, 0, c), roof.v(m[0], m[1], h + rh, ...s, 0, 0, c)); };
      if (L2) { sl(q[0], q[1], m1, m0); sl(q[2], q[3], m0, m1); tri(q[1], q[2], m1); tri(q[3], q[0], m0); } else { sl(q[1], q[2], m0, m1); sl(q[3], q[0], m1, m0); tri(q[0], q[1], m1); tri(q[2], q[3], m0); }
    }
  }
  add(tw.b.geo(), tw.m, true, true);
  await step('', 70);

  /* landmarks */
  const S = new Bag(), white = col('#f7f6f1'), brick = col('#a35544'), brick2 = col('#b56a56'), conc = col('#cfcabd');
  // Shaheed Minar on its hill
  { const [mx, my] = C.minar, z = hAt(mx, my), P = C.stair, e = P[P.length - 1], an = Math.atan2(my - e[1], mx - e[0]), fw = [Math.cos(an), Math.sin(an)], rt = [-fw[1], fw[0]];
    const disc = (r, z0, z1, c) => { const cc = circle(mx, my, r, 48); for (let i = 0; i < 48; i++) S.wall(cc[i], cc[(i + 1) % 48], z0, z1, 0, 0, 0, 0, c); S.flat([cc], z1, c); };
    disc(14.5, z - 3, z + .5, brick2); disc(7.6, z, z + 1.3, brick);
    for (let i = 4; i < 44; i++) { const a = an + Math.PI + i / 48 * 6.2832; S.box(mx + 14 * Math.cos(a), my + 14 * Math.sin(a), z + .5, 1.95, .5, 1, a + 1.5708, brick); }
    const frame = (o, w, h, back) => { const cx = mx + rt[0] * o + fw[0] * back, cy = my + rt[1] * o + fw[1] * back, b = z + 1.3; for (const s of [-1, 1]) S.box(cx + rt[0] * s * w / 2, cy + rt[1] * s * w / 2, b, .5, .55, h, an + 1.5708, white); S.box(cx, cy, b + h - .5, w, .55, .5, an + 1.5708, white); S.box(cx, cy, b + h * .62, w, .4, .35, an + 1.5708, white); };
    frame(0, 2.7, 8.4, 1.2); frame(-3.3, 2, 5.6, .5); frame(3.3, 2, 5.6, .5);
    const sun = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .22, 32), new THREE.MeshLambertMaterial({ color: 0xc8171e })); sun.rotation.set(Math.PI / 2, 0, 0); const sg = new THREE.Group(); sg.add(sun); sg.position.set(mx + fw[0] * .7, z + 4.6, -(my + fw[1] * .7)); sg.rotation.y = an - Math.PI / 2; sun.castShadow = true; scene.add(sg);
    const TL = len(P); let zz = 0; for (let d = 0; d < TL; d += .8) { const [x, y, dx, dy] = along(P, d), a = Math.atan2(dy, dx); zz = Math.max(zz, Math.min(z + .3, Math.max(...[-2.8, 0, 2.8].flatMap(q => [hAt(x - dy * q, y + dx * q), hAt(x - dy * q + dx, y + dx * q + dy)])) + .3)); S.box(x, y, zz - 1.4, .9, 5.2, 1.4, a, Math.round(d / .8) % 2 ? brick : brick2); for (const s of [-1, 1]) S.box(x - dy * 2.8 * s, y + dx * 2.8 * s, zz - 1.2, .85, .45, 1.9, a, brick); }
    const a = [e, [mx - fw[0] * 13, my - fw[1] * 13]], l = len(a); for (let d = 0; d < l; d += .8) { const q = along(a, d); S.box(q[0], q[1], z - 2, .9, 5.2, 2.4, an, brick2); } }
  // main gate
  { const [gx, gy] = C.gate; for (const s of [-1, 1]) { const prof = s > 0 ? [[10, 0], [25, 0], [25, 2.4], [8.4, 11]] : [[-12.5, 0], [-8.6, 9], [-24, 2.2], [-24, 0]].reverse(), Y = [gy - 4, gy + 4], P3 = (p, y) => [gx + p[0], y, p[1]];
      const f = (a, b, c, d, n) => S.quad(...[a, b, c, d].map(q => S.v(...q, ...n, 0, 0, conc)));
      const pr = s > 0 ? prof : [[-24, 0], [-12.5, 0], [-8.6, 9], [-24, 2.2]];
      f(...pr.map(p => P3(p, Y[0])), [0, -1, 0]); f(...pr.slice().reverse().map(p => P3(p, Y[1])), [0, 1, 0]);
      for (let i = 0; i < 4; i++) { const a = pr[i], b = pr[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; f(P3(a, Y[0]), P3(a, Y[1]), P3(b, Y[1]), P3(b, Y[0]), [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]); }
      S.box(gx + s * 36, gy - 1, 0, 23, .7, 2.5, 0, col('#9c2f26')); }
    const sign = (txt, w, h, c, x, y, z, bg) => { const [k, q] = canvas(1024, 1024 * h / w | 0); if (bg) { q.fillStyle = bg; q.fillRect(0, 0, k.width, k.height); } q.fillStyle = c; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `800 ${k.height * .86}px "Anek Bangla",sans-serif`; q.fillText(txt, 512, k.height * .54, 1000); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex(k), transparent: !bg, side: THREE.DoubleSide, alphaTest: bg ? 0 : .3 })); m.position.set(x, z, -y); scene.add(m); };
    sign('SUST', 13, 4.6, '#f08a1c', gx - 36, gy - 4.2, 2.4); sign('Shahjalal University of Science and Technology', 21, 1.1, '#ffffff', gx + 36, gy - 1.42, 1.5, '#9c2f26'); }
  // Chetona '71 stand-in
  { const [x, y] = C.chetona, br = col('#5b4a35'); [[4.6, .5], [3.6, 1], [2.6, 1.5]].forEach(([r, z]) => { const cc = circle(x, y, r, 28); for (let i = 0; i < 28; i++) S.wall(cc[i], cc[(i + 1) % 28], 0, z, 0, 0, 0, 0, brick2); S.flat([cc], z, brick); });
    for (const s of [-1, 1]) { const X = x + s * .75; S.box(X, y, 1.5, .85, .6, 1.7, .1 * s, br); S.box(X, y, 3.2, 1.05, .6, 1.3, .1 * s, br); S.box(X, y, 4.55, .5, .5, .6, 0, br); } S.box(x - 1.5, y, 3.9, .28, .28, 2.4, 0, br); S.box(x + .75, y - .5, 3.6, .9, .25, .6, 0, br); }
  // Muktomoncho stage
  { const [x, y] = C.mukto; for (let k = 0; k < 3; k++) { const cc = circle(x, y, 7 - k * 1.6, 28); for (let i = 0; i < 28; i++) S.wall(cc[i], cc[(i + 1) % 28], 0, .4 + k * .35, 0, 0, 0, 0, conc); S.flat([cc], .4 + k * .35, conc); } }
  // low parapets where the canal passes under the road
  for (const [px0, py0] of [[1470, 2187], [1492, 2192]]) { const x = (px0 - 1350) * .5416, y = (2505 - py0) * .5416; S.box(x, y, 0, .35, 7, .9, -.33, white); }
  add(S.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true, true);
  add(roof.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), true, true); add(trim.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);

  await step('', 82);
  /* trees */
  const merge = L => { const p = [], n = [], c = [], ix = []; let o = 0; for (const [g0, cc, rad] of L) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); if (rad) { const v = new THREE.Vector3(P.getX(i) - rad[0], (P.getY(i) - rad[1]) * 1.2 + .25, P.getZ(i) - rad[2]).normalize(); n.push(v.x, v.y, v.z); const s = .72 + .38 * THREE.MathUtils.clamp((P.getY(i) - rad[1]) / rad[3] * .5 + .5, 0, 1); c.push(cc.r * s, cc.g * s, cc.b * s); } else { n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(cc.r, cc.g, cc.b); } ix.push(o++); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const bark = col('#8a7156').multiplyScalar(2.6), leaf = col('#ffffff'), blob = (r, x, y, z, d, sy = .85) => { const g = new THREE.IcosahedronGeometry(r, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), k = 1 + .13 * Math.sin(v.x * 3.1 + v.y * 5.3 + v.z * 4.1 + x); P.setXYZ(i, v.x * k + x, v.y * k * sy + y, v.z * k + z); } return [g, leaf, [x, y, z, r]]; }, trunk = (a, b, h, s = 5) => [new THREE.CylinderGeometry(a, b, h, s, 1, true).translate(0, h / 2, 0), bark], hi = phone ? 0 : 1;
  const frond = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832, g = new THREE.PlaneGeometry(3.4, .8, 3, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 1.7, z = P.getY(i) * (1 - x / 4.6), y = .75 * Math.sin(x * .95) - x * x * .14; P.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y + 8.4, x * Math.sin(a) + z * Math.cos(a)); } g.computeVertexNormals(); frond.push([g, leaf, [0, 6.5, 0, 3]]); }
  const kinds = [merge([trunk(.2, .32, 3.2), blob(2.9, 0, 5.1, 0, hi), blob(2, 1.7, 4.3, .7, 0), blob(1.9, -1.4, 4.5, -1, 0)]), merge([trunk(.14, .22, 8.4), ...frond]), merge([trunk(.12, .2, 4), blob(1.7, 0, 6.1, 0, hi, 1.75), blob(1.2, .7, 4.4, .3, 0, 1.2)])];
  const leafs = [['#5a7f45', '#6c8c4c', '#4c7141', '#7f9a55', '#41643d'], ['#6d8f4e', '#7c9a58'], ['#4b6d48', '#5a7a4e', '#446244']].map(a => a.map(col));
  const tmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  tmat.onBeforeCompile = s => { s.uniforms.sw = sway; s.vertexShader = 'uniform float sw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float hh=max(0.,position.y-2.); transformed.x+=sin(sw+instanceMatrix[3][0]*.07+position.z*.3)*hh*.018; transformed.z+=cos(sw*.8+instanceMatrix[3][2]*.06)*hh*.014;\n#endif'); };
  const raw = bytes(C.trees), TR = new Int16Array(raw.buffer), chunk = {}, CS = 330, keep = phone ? .62 : 1;
  const put = (x, y, k, s) => { const key = k + ',' + Math.floor(x / CS) + ',' + Math.floor(y / CS); (chunk[key] ||= []).push([x, y, s]); };
  const clear = (x, y) => (Math.abs(x - C.gate[0]) < 52 && y > C.gate[1] - 60 && y < C.gate[1] + 7) || C.hwy.some(r => { r.b ||= pts(r[0]); return inside(r.b, x, y); });
  for (let i = 0; i < TR.length; i += 3) if (rnd() < keep && !clear(TR[i] / 10, TR[i + 1] / 10)) put(TR[i] / 10, TR[i + 1] / 10, TR[i + 2], .72 + rnd() * .62);
  for (let d = 14; d < KL - 30; d += 11) for (const s of [-1, 1]) { const [x, y, dx, dy] = along(K, d); put(x - dy * s * 11.3, y + dx * s * 11.3, d % 3 < 1 ? 1 : 0, .62 + rnd() * .2); }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), tc = new THREE.Color();
  for (const key in chunk) { const k = +key[0], A = chunk[key], im = new THREE.InstancedMesh(kinds[k], tmat, A.length); A.forEach(([x, y, s], i) => { M4.compose(new THREE.Vector3(x, hAt(x, y) - .15, -y), Q.setFromAxisAngle(UP, rnd() * 6.28), new THREE.Vector3(s, s * (.88 + rnd() * .28), s)); im.setMatrixAt(i, M4); const L = leafs[k]; tc.copy(L[rnd() * L.length | 0]).multiplyScalar(.85 + rnd() * .3); im.setColorAt(i, tc); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }
  // tea rows and roundabout flowers
  { const bush = new THREE.IcosahedronGeometry(.95, 0).scale(1, .62, 1), P = pts(C.tea), xs = P.map(p => p[0]), ys = P.map(p => p[1]), A = []; for (let y = Math.min(...ys); y < Math.max(...ys); y += 2.5) for (let x = Math.min(...xs); x < Math.max(...xs); x += 1.6) if (inside(P, x, y)) A.push([x + rnd() * .4, y + rnd() * .3, '#5f8a45']);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; A.push([rx + 11.5 * Math.cos(a), ry + 11.5 * Math.sin(a), i % 2 ? '#e0533f' : '#f2b53a']); }
    const im = new THREE.InstancedMesh(bush, new THREE.MeshLambertMaterial(), A.length); A.forEach(([x, y, c], i) => { M4.makeTranslation(x, hAt(x, y) + .45, -y); im.setMatrixAt(i, M4); im.setColorAt(i, tc.set(c)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }

  await step('', 92);
  /* lamps, people, vehicles */
  const spots = []; for (let d = 20; d < KL - 10; d += 38) for (const s of [-1, 1]) { const [x, y, dx, dy] = along(K, d); spots.push([x - dy * s * 9.4, y + dx * s * 9.4, dy * s, -dx * s]); }
  for (const P of C.paths) for (let d = 18, L2 = len(P), s = 1; d < L2; d += 34, s = P === C.paths[3] ? 1 : -s) { const [x, y, dx, dy] = along(P, d); spots.push([x - dy * s * 5, y + dx * s * 5, dy * s, -dx * s]); }
  { const b = new Bag(), dk = col('#3b4346'); for (const [x, y, nx, ny] of spots) { b.box(x, y, 0, .2, .2, 7, 0, dk); b.box(x + nx * 1, y + ny * 1, 6.9, 2.4, .16, .14, Math.atan2(ny, nx), dk); } add(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    const [c, q] = canvas(128, 128), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(.25, 'rgba(255,205,120,.5)'); r.addColorStop(1, 'rgba(255,180,80,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); const gt = tex(c);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(([x, y, nx, ny]) => [x + nx * 2, 6.8, -(y + ny * 2)]), 3)); night.glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: gt, size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); night.glow.visible = false; scene.add(night.glow);
    night.pool = new THREE.InstancedMesh(new THREE.CircleGeometry(10, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -32 }), spots.length); spots.forEach(([x, y, nx, ny], i) => { M4.makeTranslation(x + nx * 3, .3, -(y + ny * 3)); night.pool.setMatrixAt(i, M4); }); night.pool.renderOrder = 8; night.pool.visible = false; scene.add(night.pool); }
  const ways = [K, ...C.paths].map(P => ({ P, L: len(P) }));
  { const g = merge([[new THREE.CylinderGeometry(.24, .2, .85, 6).translate(0, .42, 0), col('#39404a')], [new THREE.CylinderGeometry(.23, .29, .68, 6).translate(0, 1.16, 0), leaf], [new THREE.IcosahedronGeometry(.17, 0).translate(0, 1.68, 0), col('#5a3b28')]]), n = phone ? 90 : 170, im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), n), cs = ['#d43d3d', '#2f6fc0', '#f0f0ec', '#e6b434', '#2a8f6a', '#8b4aa8', '#ef8f9f', '#333b48'];
    const A = Array.from({ length: n }, (_, i) => { im.setColorAt(i, tc.set(cs[rnd() * 8 | 0])); const w = ways[i % ways.length]; return { w, d: rnd() * w.L, v: (.9 + rnd() * .6) * (rnd() < .5 ? -1 : 1), o: w.P === C.paths[3] ? .3 + rnd() * 1.6 : (w.P === K ? 7.3 : 3) + rnd() * 1.2, s: rnd() < .5 ? -1 : 1 }; }); im.castShadow = true; im.frustumCulled = false; scene.add(im);
    movers.push(dt => { A.forEach((m, i) => { m.d += m.v * dt; if (m.d < 0 || m.d > m.w.L) { m.v = -m.v; m.d = THREE.MathUtils.clamp(m.d, 0, m.w.L); } const [x, y, dx, dy] = along(m.w.P, m.d); M4.compose(new THREE.Vector3(x - dy * m.o * m.s, .12 + Math.abs(Math.sin(m.d * 2.4)) * .05, -(y + dx * m.o * m.s)), Q.setFromAxisAngle(UP, Math.atan2(dy, dx)), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M4); }); im.instanceMatrix.needsUpdate = true; }); }
  { const car = (kind) => { const b = new Bag(), g = col('#22303a'), k = col('#1c1c1e'); if (kind === 'bus') { b.box(0, 0, .5, 10.5, 2.5, 1.1, 0, col('#c22f2b')); b.box(0, 0, 1.6, 10.45, 2.45, .95, 0, g); b.box(0, 0, 2.55, 10.5, 2.5, .5, 0, col('#f4f2ec')); } else { b.box(0, 0, .35, 2.6, 1.35, .8, 0, col('#1f8a4c')); b.box(-.15, 0, 1.15, 1.9, 1.25, .5, 0, g); b.box(-.15, 0, 1.65, 2.1, 1.35, .18, 0, col('#176b3b')); } const L = kind === 'bus' ? 3.4 : .8, ww = kind === 'bus' ? 1.1 : .55; for (const s of [-1, 1]) for (const t2 of [-1, 1]) b.box(s * L, t2 * ww, 0, .8, .35, .8, 0, k); return new THREE.Mesh(b.geo(), vm); }, vm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const V = ['bus', 'bus', 'cng', 'cng', 'cng', 'cng', 'cng'].map((k, i) => { const m = car(k); m.castShadow = true; scene.add(m); return { m, w: i < 5 ? ways[0] : ways[1 + i % 2], d: i * 97 % 700, v: k === 'bus' ? 7 : 6 + rnd() * 2, dir: i % 2 ? 1 : -1 }; });
    movers.push(dt => V.forEach(o => { o.d += o.v * o.dir * dt; if (o.d < 3 || o.d > o.w.L - 3) { o.dir = -o.dir; o.d = THREE.MathUtils.clamp(o.d, 3, o.w.L - 3); } const [x, y, dx, dy] = along(o.w.P, o.d), s = o.dir * (o.w.P === K ? 3.6 : 1.5); o.m.position.set(x - dy * s, .14, -(y + dx * s)); o.m.rotation.y = Math.atan2(dy, dx) + (o.dir < 0 ? Math.PI : 0); })); }
  movers.forEach(f => f(0));
  await step('', 97);
}
const night = {};

/* ---------- sky and light ---------- */
const hemi = new THREE.HemisphereLight(0xffffff, 0x88aa66, 1), sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.2; scene.add(hemi, sun, sun.target);
const skyU = { top: { value: col(0) }, hor: { value: col(0) }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: col(0) }, st: { value: 0 }, cl: { value: 0 }, tm: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(8500, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,sd,sc;uniform float st,cl,tm;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(v,sd),0.);c+=sc*(pow(s,900.)*6.+pow(s,24.)*.35+pow(s,5.)*.12);
if(v.y>.015){vec2 q=v.xz/(v.y+.12);float k=smoothstep(.52-cl*.25,.82,fb(q*1.5+tm*.006));c=mix(c,mix(hor*1.12,vec3(1.)*length(hor),.45),k*(.55+cl*.4)*smoothstep(.015,.2,v.y));
if(st>0.){vec2 g=floor(v.xz/(v.y+.3)*170.);c+=st*step(.9975,h(g))*(1.-k)*h(g+4.);}}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); let envRT;
const TIMES = {
  day: { az: 215, el: 47, sun: '#fff2dc', si: 3.1, sky: '#cfe6ff', gr: '#8aa070', hi: 1.75, top: '#2f7fc9', hor: '#c2dff0', fog: '#bedbe8', ex: .92, lit: 0, st: 0 },
  eve: { az: 262, el: 9, sun: '#ffb066', si: 3.3, sky: '#c9b4cf', gr: '#8f8468', hi: 2.0, top: '#47699f', hor: '#ffc08a', fog: '#e8bd98', ex: .95, lit: .55, st: 0 },
  night: { az: 140, el: 42, sun: '#9db8e8', si: .75, sky: '#41598c', gr: '#26352f', hi: 1.5, top: '#0a1533', hor: '#1d2f52', fog: '#16243f', ex: 1.05, lit: 1.35, st: 1 }
};
let time = 'day', rain = false;
function light() {
  const o = TIMES[time], a = o.az * Math.PI / 180, e = o.el * Math.PI / 180, dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), g = rain ? .45 : 1, grey = col(time === 'night' ? '#141c2b' : '#8fa0a8');
  sun.userData.dir = dir; sun.color.set(o.sun); sun.intensity = o.si * (rain ? .28 : 1); hemi.color.set(o.sky); hemi.groundColor.set(o.gr); hemi.intensity = o.hi * (rain ? .9 : 1);
  skyU.top.value.set(o.top); skyU.hor.value.set(o.hor); skyU.sc.value.set(o.sun).multiplyScalar(rain ? 0 : time === 'night' ? .35 : 1); skyU.sd.value.copy(dir); skyU.st.value = rain ? 0 : o.st; skyU.cl.value = rain ? 1 : .15; scene.fog.color.set(o.fog); scene.fog.near = rain ? 120 : time === 'day' ? 800 : 350; scene.fog.far = rain ? 1900 : time === 'day' ? 3600 : 2700;
  if (rain) { skyU.top.value.lerp(grey, .75); skyU.hor.value.lerp(grey, .7); scene.fog.color.lerp(grey, .75); }
  renderer.toneMappingExposure = o.ex; for (const m of lit) m.emissiveIntensity = Math.max(o.lit, rain ? .35 : 0);
  const n = time !== 'day'; if (night.glow) { night.glow.visible = n; night.pool.visible = n; night.glow.material.opacity = time === 'night' ? 1 : .6; night.pool.material.opacity = time === 'night' ? .5 : .15; }
  envScene.add(sky); const rt = pm.fromScene(envScene, 0, 1, 9000); scene.add(sky); if (envRT) envRT.dispose(); envRT = rt; if (water.m) { water.m.envMap = rt.texture; water.m.envMapIntensity = time === 'night' ? 1.5 : 1; water.m.color.set(time === 'night' ? '#1d3f5c' : '#2f6f73'); water.m.needsUpdate = true; }
  shadow(true);
}
const sh = { x: 1e9, z: 0, r: 1 };
function shadow(force) {
  const walk = mode === 'walk', c = walk ? camera.position : controls.target, d = walk ? 60 : camera.position.distanceTo(controls.target), r = THREE.MathUtils.clamp(d * .95, 110, 900);
  if (!force && Math.hypot(c.x - sh.x, c.z - sh.z) < sh.r * .16 && r / sh.r < 1.25 && r / sh.r > .7) return;
  sh.x = c.x; sh.z = c.z; sh.r = r; const s = sun.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 10; s.far = 4000; s.updateProjectionMatrix(); sun.shadow.normalBias = r / 500;
  sun.target.position.set(c.x, 0, c.z); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 1800); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
}
// rain
const RN = phone ? 1400 : 3000, rp = new Float32Array(RN * 6), rs = Array.from({ length: RN }, () => [rnd() * 90 - 45, rnd() * 50, rnd() * 90 - 45]);
const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const drops = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcfe0ea, transparent: true, opacity: .42, fog: false })); drops.frustumCulled = false; drops.visible = false; scene.add(drops);

/* ---------- places and labels ---------- */
const places = [];
const LM = [['gate', 'Main Gate', 'প্রধান ফটক', C.gate, 12, 3], ['kilo', 'Kilo Road', 'এক কিলো', C.kilo[3], 3, 3], ['round', 'University Roundabout', 'গোলচত্বর', C.round, 4, 2], ['minar', 'Shaheed Minar', 'শহীদ মিনার', C.minar, 12, 3], ['chetona', 'Chetona ’71', 'চেতনা ’৭১', C.chetona, 7, 2], ['mukto', 'Muktomoncho', 'মুক্তমঞ্চ', C.mukto, 3, 1], ['lake', 'SUST Lake', 'সাস্ট লেক', [140, 28], 2, 2], ['field', 'Central Field', 'কেন্দ্রীয় মাঠ', null, 2, 2], ['tea', 'FET Tea Research garden', 'এফইটি চা বাগান', null, 3, 1], ['tila', 'The tilas (hills)', 'টিলা', null, 6, 1]];
const NOTE = { minar: ['On a hill, at the top of a long flight of brick steps.', 'টিলার ওপরে, ইটের লম্বা সিঁড়ি বেয়ে উঠতে হয়।'], kilo: ['The long approach from the highway, with water on both sides.', 'মহাসড়ক থেকে ক্যাম্পাসে ঢোকার দীর্ঘ রাস্তা, দুই পাশে পানি।'], chetona: ['Shown here as a simple stand-in for the real sculpture.', 'এখানে আসল ভাস্কর্যের সরল রূপ দেখানো হয়েছে।'], tila: ['Position is approximate. Heights are not surveyed.', 'অবস্থান আনুমানিক, উচ্চতা জরিপ করা নয়।'] };
function setupPlaces() {
  const mid = r => { const p = pts(r); return [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length]; };
  for (const [id, en, bn, at, h, pr] of LM) { const a = at || (id === 'field' ? mid(C.field[0][0]) : id === 'tea' ? mid(C.tea) : [-190, 640]); places.push({ id, en, bn, x: a[0], y: a[1], z: hAt(...a) + h, cat: 'place', pr, note: (NOTE[id] || ['', ''])[0], nbn: (NOTE[id] || ['', ''])[1] }); }
  B.forEach((o, i) => { o.z = o.h + 4; o.pr = o.cat === 'other' ? -1 : o.id === 'library' ? 3 : o.cat === 'hall' ? 2 : ['academic', 'admin', 'culture'].includes(o.cat) ? 1 : 0; places.push(o); });
  for (const p of places) if (p.pr >= 0) { const e = document.createElement('div'); e.className = 'lb' + (p.pr === 3 ? ' big' : ''); e.style.visibility = 'hidden'; $('labels').append(e); labels.push({ p, e, w: 0, on: false }); }
  labels.sort((a, b) => b.p.pr - a.p.pr);
}
let names = true; const v3 = new THREE.Vector3();
function drawLabels() {
  const W = innerWidth, H = innerHeight, used = [], sheet = document.querySelector('.sheet:not([hidden])'), cap = phone ? 11 : 24; let n = 0;
  for (const l of labels) {
    const p = l.p; v3.set(p.x, p.z, -p.y); const d = v3.distanceTo(camera.position); v3.project(camera); let ok = names && n < cap && v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1 && d < [420, 900, 1700, 4000][p.pr] && !(mode === 'walk' && d > 260);
    if (ok) { const x = (v3.x * .5 + .5) * W, y = (.5 - v3.y * .5) * H, w = l.w / 2 + 5; if (y < 96 || (y < 128 && x - w < 300) || y > H - 150 || x < w || x > W - w) ok = false; else if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 29)) ok = false; else { used.push([x, y, w]); n++; l.e.style.transform = `translate(${x - l.w / 2 | 0}px,${y - 14 | 0}px)`; } }
    if (ok !== l.on) { l.on = ok; l.e.style.visibility = ok ? 'visible' : 'hidden'; }
  }
}

/* ---------- moving the camera ---------- */
let mode = 'map', fly = null, tour = null, idle = !calm; const look = { yaw: 0, pitch: 0 }, keys = {}, joy = { x: 0, y: 0 };
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
function flyTo(x, y, dist, az, el, ms = 1800, done) {
  const tgt = new THREE.Vector3(x, hAt(x, y) + 3, -y), a = az * Math.PI / 180, e = el * Math.PI / 180, pos = tgt.clone().add(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(dist));
  if (calm) ms = 1; fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt, k: 0, ms, lift: Math.min(260, camera.position.distanceTo(pos) * .16), done }; controls.enabled = false; idle = false;
}
const azNow = () => Math.atan2(camera.position.x - controls.target.x, -(camera.position.z - controls.target.z)) * 180 / Math.PI;
function home(ms) { flyTo(innerWidth < 760 ? 60 : 90, innerWidth < 760 ? 210 : 190, innerWidth < 760 ? 1050 : 820, 197, 33, ms); }
function blocked(x, y) { for (const { bb, rs } of hit) if (x > bb[0] - .6 && x < bb[2] + .6 && y > bb[1] - .6 && y < bb[3] + .6 && inside(rs[0], x, y) && !rs.slice(1).some(h => inside(h, x, y))) return true; return C.water.some(r => { r.b ||= pts(r[0]); return inside(r.b, x, y); }); }
function setWalk(on, x, y, yaw) {
  if (on) { stopTour(); fly = null; idle = false; if (x === undefined) { x = controls.target.x; y = -controls.target.z; yaw = azNow() + 180; } const tight = (u, v) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].some(q => blocked(u + q[0], v + q[1])); { const x0 = x, y0 = y; for (let r = 0, a = 0; tight(x, y) && r < 200; a += 1.1, r += .7) { x = x0 + r * Math.cos(a); y = y0 + r * Math.sin(a); } }
    mode = 'walk'; controls.enabled = false; look.yaw = yaw * Math.PI / 180; look.pitch = 0; camera.position.set(x, hAt(x, y) + 1.75, -y); camera.near = .25; camera.fov = 62; tip(t('tipWalk')); shut(); }
  else if (mode === 'walk') { mode = 'map'; camera.near = 2; camera.fov = 46; const p = camera.position.clone(); controls.target.set(p.x, p.y, p.z); camera.position.add(new THREE.Vector3(-Math.sin(look.yaw) * 4, 2, Math.cos(look.yaw) * 4)); flyTo(p.x, -p.z, 260, look.yaw * 180 / Math.PI + 180, 36, 1300); }
  camera.updateProjectionMatrix(); $('stick').hidden = !(on && phone); $('bWalk').setAttribute('aria-pressed', on); shadow(true);
}
const STOPS = [['gate', 120, 190, 20], ['kilo', 230, 160, 24], ['round', 210, 185, 30], ['library', 130, 215, 26], ['acad-d', 150, 230, 28], ['chetona', 60, 200, 18], ['lake', 230, 130, 30], ['iict', 170, 95, 26], ['minar', 75, 235, 22], ['auditorium', 170, 160, 28], ['field', 300, 215, 32], ['shahparan', 230, 190, 32], ['mujtaba', 220, 160, 32], ['tea', 130, 200, 26], ['ayesha', 230, 150, 34], ['sirajunnesa', 200, 205, 34]];
function stopTour() { if (!tour) return; clearTimeout(tour.h); tour = null; $('bTour').setAttribute('aria-pressed', false); }
function runTour() { setWalk(false); stopTour(); tour = { i: 0 }; $('bTour').setAttribute('aria-pressed', true); tip(t('tipTour')); const next = () => { if (!tour) return; const [id, d, az, el] = STOPS[tour.i % STOPS.length], p = places.find(q => q.id === id); shut(); flyTo(p.x, p.y, d * (innerWidth < 760 ? 1.3 : 1), az, el, tour.i ? 3600 : 2600, () => { if (!tour) return; card(p, true); idle = !calm; tour.h = setTimeout(next, 4600); }); tour.i++; }; next(); }

/* ---------- panels ---------- */
let cur = null;
const shut = () => { document.querySelectorAll('.sheet').forEach(s => s.hidden = true); $('bar').hidden = false; cur = null; };
const open = id => { shut(); $(id).hidden = false; if (innerWidth < 900 && id !== 'info') $('bar').hidden = true; };
function card(p, keep) {
  if (!keep) stopTour(); open('info'); cur = p; const bn = lang === 'bn'; $('iName').textContent = bn ? p.bn : p.en; $('iOther').textContent = (bn ? p.en : p.bn) + ' · ' + CAT[p.cat][+bn];
  const f = $('iFacts'); f.textContent = ''; const fact = (a, b) => { const d = document.createElement('div'), s = document.createElement('b'), q = document.createElement('span'); s.textContent = a; q.textContent = b; d.append(s, q); f.append(d); };
  if (p.fl) { fact((p.src ? '' : '~') + num(p.fl), p.fl === 1 ? t('floor') : t('floors')); fact(num(p.area), t('area')); }
  $('iNote').textContent = bn ? p.nbn : p.note; $('iNote').hidden = !$('iNote').textContent; $('iEst').textContent = t('est'); $('iEst').hidden = !p.fl || !!p.src; $('iWalk').hidden = !!keep; if (innerWidth < 900) $('bar').hidden = true;
}
function visit(p) { setWalk(false); card(p); const s = p.fl ? Math.sqrt(p.area) : 40; flyTo(p.x, p.y, THREE.MathUtils.clamp(s * 3.2 + (p.h || 0) * 2, 80, 420) * (innerWidth < 760 ? 1.35 : 1), azNow(), 34); }
function list() {
  const q = $('q').value.trim().toLowerCase(), ul = $('list'); ul.textContent = ''; const bn = lang === 'bn', A = places.filter(p => p.cat !== 'other' && (!q || (p.en + ' ' + p.bn + ' ' + CAT[p.cat].join(' ')).toLowerCase().includes(q))).sort((a, b) => (b.cat === 'place') - (a.cat === 'place') || (b.id === 'library') - (a.id === 'library') || a.cat.localeCompare(b.cat));
  for (const p of A) { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('span'), s = document.createElement('small'); n.textContent = bn ? p.bn : p.en; s.textContent = CAT[p.cat][+bn]; b.append(n, s); b.onclick = () => visit(p); li.append(b); ul.append(li); }
  if (!A.length) { const li = document.createElement('li'); li.textContent = t('none'); ul.append(li); }
}
let tipT; function tip(s) { const e = $('tip'); e.textContent = s; e.classList.toggle('w', mode === 'walk'); e.hidden = false; e.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.hidden = true, 500); }, 5200); }
function setLang(l) {
  lang = l; store.set('sust3d-lang', l); document.documentElement.lang = l; document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t)); document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l)); $('q').placeholder = t('search'); $('aText').innerHTML = ABOUT[l];
  for (const L of labels) { L.e.textContent = l === 'bn' ? L.p.bn : L.p.en; } for (const L of labels) L.w = L.e.offsetWidth; if (!$('places').hidden) list(); if (cur) card(cur, !!tour);
}
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { stopTour(); shut(); });
document.querySelectorAll('[data-time]').forEach(b => b.onclick = () => { time = b.dataset.time; document.querySelectorAll('[data-time]').forEach(o => o.setAttribute('aria-pressed', o === b)); light(); });
$('bRain').onclick = e => { rain = !rain; e.currentTarget.setAttribute('aria-pressed', rain); drops.visible = rain; light(); };
$('bNames').onclick = e => { names = !names; e.currentTarget.setAttribute('aria-pressed', names); };
$('bWalk').onclick = () => setWalk(mode !== 'walk'); $('bTour').onclick = () => tour ? (stopTour(), shut()) : runTour();
$('bPlaces').onclick = () => { stopTour(); if ($('places').hidden) { open('places'); $('q').value = ''; list(); } else shut(); }; $('q').oninput = list; $('bAbout').onclick = () => { stopTour(); open('about'); };
$('iWalk').onclick = () => { const p = cur, d = (p.fl ? Math.sqrt(p.area) * .75 : 16) + 10, a = azNow() * Math.PI / 180; let x = p.x + Math.sin(a) * d, y = p.y + Math.cos(a) * d; for (let k = 0; k < 40 && blocked(x, y); k++) { x += Math.sin(a) * 2; y += Math.cos(a) * 2; } setWalk(true, x, y, azNow() + 180); };
$('bShot').onclick = () => { renderer.render(scene, camera); const s = renderer.domElement, [c, g] = canvas(s.width, s.height), f = Math.max(18, s.width * .022); g.drawImage(s, 0, 0); g.font = `700 ${f}px "Anek Bangla",sans-serif`; g.textAlign = 'right'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = f / 2; g.fillText('SUST 3D · © OpenStreetMap contributors', s.width - f * .8, s.height - f * .8); const u = c.toDataURL('image/jpeg', .9); $('sImg').src = u; $('sSave').href = u; $('sSave').hidden = /claude/.test(location.hostname) || !!window.claude; open('shot'); };

/* pointer: tap to pick, drag to look in walk mode */
const cv = $('c'); let down = null; const ray = new THREE.Raycaster();
cv.addEventListener('pointerdown', e => { cv.focus({ preventScroll: true }); down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: 0, id: e.pointerId }; idle = false; if (tour) { stopTour(); shut(); } if (fly) { fly = null; controls.enabled = mode === 'map'; } }, true);
cv.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.m += Math.abs(dx) + Math.abs(dy); down.lx = e.clientX; down.ly = e.clientY; if (mode === 'walk') { look.yaw -= dx * .0045; look.pitch = THREE.MathUtils.clamp(look.pitch + dy * .004, -1.2, 1.2); } });
cv.addEventListener('pointerup', e => {
  const d = down; down = null; if (!d || d.m > 9) return; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const h = ray.intersectObjects(pick, false)[0]; let best = null, bd = 26;
  for (const p of places) if (!p.fl) { v3.set(p.x, p.z - 3, -p.y).project(camera); const q = Math.hypot((v3.x * .5 + .5) * innerWidth - e.clientX, (.5 - v3.y * .5) * innerHeight - e.clientY); if (v3.z < 1 && q < bd) { bd = q; best = p; } }
  if (h && mode === 'walk' && h.distance > 150) return; const p = best || (h && B[h.object.userData.b]); if (p) card(p); else if (!$('info').hidden) shut();
});
cv.addEventListener('wheel', () => { idle = false; stopTour(); if (fly) { fly = null; controls.enabled = mode === 'map'; } }, { passive: true, capture: true });
const st = $('stick'), knob = st.firstElementChild, sj = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - 62) / 46, y = (e.clientY - r.top - 62) / 46; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; knob.style.transform = `translate(${joy.x * 38}px,${joy.y * 38}px)`; };
st.onpointerdown = e => { st.setPointerCapture(e.pointerId); sj(e); }; st.onpointermove = e => { if (st.hasPointerCapture(e.pointerId)) sj(e); }; st.onpointerup = st.onpointercancel = () => { joy.x = joy.y = 0; knob.style.transform = ''; };
addEventListener('keydown', e => { if (e.target.matches('input')) return; keys[e.code] = 1; if (e.code === 'Escape') { if (!document.querySelector('.sheet:not([hidden])') && mode === 'walk') setWalk(false); stopTour(); shut(); } }); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', size);

/* ---------- loop ---------- */
let lift = 0, last = 0, slow = 0, frames = 0;
function tick(now, once) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!calm) { sway.value += dt * 1.3; skyU.tm.value += dt; if (water.n) { water.n.offset.x += dt * .012; water.n.offset.y += dt * .007; } movers.forEach(f => f(dt)); }
  if (fly) { fly.k = Math.min(1, fly.k + dt * 1000 / fly.ms); const k = ease(fly.k); camera.position.lerpVectors(fly.p0, fly.p1, k); camera.position.y += Math.sin(Math.PI * k) * fly.lift; controls.target.lerpVectors(fly.t0, fly.t1, k); camera.lookAt(controls.target); if (fly.k === 1) { const d = fly.done; fly = null; controls.enabled = mode === 'map'; controls.update(); d && d(); } }
  else if (mode === 'walk') {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x, v = (keys.ShiftLeft ? 14 : 6.5) * dt; look.yaw += ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 1.8;
    const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), p = camera.position; let x = p.x, y = -p.z; const nx = x + (sy * f + cy * s) * v, ny = y + (cy * f - sy * s) * v, stuck = blocked(x, y); if (stuck || !blocked(nx, y)) x = nx; if (stuck || !blocked(x, ny)) y = ny; x = THREE.MathUtils.clamp(x, bx0 + 20, bx1 - 20); y = THREE.MathUtils.clamp(y, by0 + 20, by1 - 20);
    p.set(x, THREE.MathUtils.lerp(p.y, hAt(x, y) + 1.75, Math.min(1, dt * 10)), -y); camera.lookAt(p.x + sy * Math.cos(look.pitch), p.y + Math.sin(look.pitch), p.z - cy * Math.cos(look.pitch));
  } else {
    if (idle) { const o = camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * .035); camera.position.copy(controls.target).add(o); }
    const T0 = controls.target; T0.x = THREE.MathUtils.clamp(T0.x, bx0 + 150, bx1 - 150); T0.z = THREE.MathUtils.clamp(T0.z, -by1 + 150, -by0 - 60); T0.y = THREE.MathUtils.lerp(T0.y, hAt(T0.x, -T0.z) + 2, .1); controls.update(); const g = hAt(camera.position.x, -camera.position.z) + 6; if (camera.position.y < g) camera.position.y = g;
  }
  sky.position.set(camera.position.x, 0, camera.position.z);
  { const w = innerWidth, h = innerHeight, want = innerWidth < 900 && !$('info').hidden && mode === 'map' ? h * .2 : 0; if (Math.abs(want - lift) > .5 || lift) { lift += (want - lift) * Math.min(1, dt * 5); if (Math.abs(lift) < .5 && !want) { lift = 0; camera.clearViewOffset(); } else camera.setViewOffset(w, h, 0, lift, w, h); } }
  if (rain) { const p = camera.position; for (let i = 0; i < RN; i++) { const r = rs[i]; r[1] -= dt * 42; if (r[1] < 0) r[1] += 50; const x = p.x + r[0], y = p.y - 22 + r[1], z = p.z + r[2]; rp.set([x, y, z, x + .06, y + .9, z], i * 6); } rg.attributes.position.needsUpdate = true; }
  shadow(); renderer.render(scene, camera); drawLabels();
  if (!once) { frames++; if (dt > .034) slow++; if (frames === 90) { if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio * .8); renderer.setPixelRatio(ratio); size(); } frames = slow = 0; } requestAnimationFrame(tick); }
}

build().then(async () => {
  try { await Promise.race([document.fonts.load('600 14px "Anek Bangla"', 'SUST সাস্ট'), new Promise(r => setTimeout(r, 1500))]); } catch { /* system font */ }
  setupPlaces(); size(); setLang(lang); light(); home(1); const h = fly; camera.position.copy(h.p1); controls.target.copy(h.t1); fly = null; controls.enabled = true; controls.update(); idle = !calm; shadow(true);
  if (window.__TEST) { window.__sust = { tick, flyTo, setWalk, light, places, visit, renderer, camera, set: (a, b) => { time = a; rain = b; drops.visible = b; light(); } }; tick(0, true); } else requestAnimationFrame(tick);
  $('lBar').style.width = '100%'; $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 750); tip(t('tipMap'));
}).catch(e => { console.error(e); $('lText').textContent = 'The map could not be built in this browser. Please reload the page.'; });

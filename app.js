// SUST 3D campus. Geometry: campus-data.js. Buildings (names, floors, looks): buildings.js.
import * as THREE from 'three';
import { MapControls } from './lib/MapControls.js';
import { makePeople } from './people.js?v=4';
import { buildLandmarks } from './landmarks.js?v=6';
import { makeTrees, makeTufts, loadGrass } from './trees.js';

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
<h3>Taken from photos</h3><p>The brick of Academic Building D, the white Central Library, and the Shaheed Minar follow public photos on Wikimedia Commons. The main gate, the roundabout and the Kilo Road walkway follow reference pictures, and the boundary wall follows a campus boundary shapefile. All are simplified.</p>
<h3>Estimated or symbolic</h3><p>Most floor counts, wall colours and windows. Hill heights: the tilas are in roughly the right places, but their shape is not surveyed. Tree positions, people, vehicles and houses outside the campus. Tree shapes come from <a href="https://github.com/dgreenheck/ez-tree" target="_blank" rel="noopener">EZ-Tree</a> and people from <a href="https://github.com/makehumancommunity/makehuman" target="_blank" rel="noopener">MakeHuman</a>. Chetona ’71 is a simple stand-in for the real sculpture.</p>`,
  bn: `<p>সাস্ট ক্যাম্পাসের থ্রিডি মডেল। তৈরি করেছেন মোঃ মমিনুল ইসলাম, জিইই বিভাগ, সাস্ট। এটি ব্যক্তিগত উদ্যোগ, বিশ্ববিদ্যালয়ের অফিশিয়াল ম্যাপ নয়।</p>
<h3>ম্যাপ ডেটা থেকে নেওয়া</h3><p>ভবনের সীমানা, রাস্তা, লেক, খাল, মাঠ ও বেশির ভাগ নাম <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL) থেকে, ডিসেম্বর ২০২৬।</p>
<h3>ছবি দেখে তৈরি</h3><p>ডি বিল্ডিংয়ের ইট, সাদা কেন্দ্রীয় গ্রন্থাগার ও শহীদ মিনার উইকিমিডিয়া কমন্সের ছবি দেখে বানানো। প্রধান ফটক, গোলচত্বর ও এক কিলোর ওয়াকওয়ে রেফারেন্স ছবি দেখে, আর সীমানাপ্রাচীর ক্যাম্পাসের সীমানা শেপফাইল থেকে নেওয়া। সবই সরলীকৃত।</p>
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
  wall(a, b, z0, z1, u0, u1, v0, v1, c, flip, foot) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, s = flip ? -1 : 1, nx = dy / l * s, ny = -dx / l * s;
    const c0 = foot ? foot : c, q = [this.v(a[0], a[1], z0, nx, ny, 0, u0, v0, c0), this.v(b[0], b[1], z0, nx, ny, 0, u1, v0, c0), this.v(b[0], b[1], z1, nx, ny, 0, u1, v1, c), this.v(a[0], a[1], z1, nx, ny, 0, u0, v1, c)];
    flip ? this.quad(q[3], q[2], q[1], q[0]) : this.quad(...q);
  }
  flat(rings, z, c, s = .045) {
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

/* ---------- facades: 8 bays x 4 floors per texture, with depth and shine maps ---------- */
const lit = []; // materials that glow at night
const BAYS = 8, STOREYS = 4, px8 = v => Math.max(0, Math.min(255, v | 0));
function normalFrom(c, k) { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, [o, g] = canvas(w, h), im = g.createImageData(w, h), H = (x, y) => d[(((y + h) % h) * w + (x + w) % w) * 4]; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const a = (H(x - 1, y) - H(x + 1, y)) * k, b = (H(x, y + 1) - H(x, y - 1)) * k, l = 1 / Math.sqrt(a * a + b * b + 1); im.data[i] = (a * l * .5 + .5) * 255; im.data[i + 1] = (b * l * .5 + .5) * 255; im.data[i + 2] = (l * .5 + .5) * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return tex(o, 1, false); }
function facade(st) {
  const q = phone ? .5 : 1, S = 256, W = S * BAYS, H = S * STOREYS, mk = (k = 1) => { const [c, g] = canvas(W * q * k, H * q * k); g.scale(q * k, q * k); return [c, g]; };
  const [c, g] = mk(), [e, h] = mk(.25), [hc, b] = mk(), [oc, o] = mk(.5), R = (x, f, ...r) => { x.fillStyle = f; x.fillRect(...r); };
  const base = { brick: '#a9775a', white: '#e4e1d8', cream: '#e3d6bb', glass: '#d9dcd9', shed: '#a9b0af', mosque: '#ecebe2', town: '#f1efe9' }[st];
  R(g, base, 0, 0, W, H); R(h, '#000', 0, 0, W, H); R(b, 'rgb(170,170,170)', 0, 0, W, H); R(o, 'rgb(0,225,0)', 0, 0, W, H);
  if (st === 'brick') { // courses with mortar
    const bh = 8, bw = 26; R(g, '#a99684', 0, 0, W, H); R(b, 'rgb(150,150,150)', 0, 0, W, H);
    for (let y = 0, r = 0; y < H; y += bh, r++) for (let x = r % 2 ? -bw / 2 : 0; x < W; x += bw) { const v = rnd(); g.fillStyle = `hsl(${17 + v * 9},${30 + rnd() * 16}%,${42 + rnd() * 15}%)`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); b.fillStyle = `rgb(${px8(172 + v * 12)},0,0)`; b.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
  } else if (st !== 'shed') for (let k = 0; k < 2600; k++) { const v = rnd(); R(g, `rgba(${v < .5 ? '70,62,48' : '255,255,250'},${.015 + rnd() * .03})`, rnd() * W, rnd() * H, 6 + rnd() * 40, 4 + rnd() * 30); }
  for (let j = 0; j < STOREYS; j++) for (let i = 0; i < BAYS; i++) {
    const x = i * S, y = j * S, on = rnd() < .5, warm = ['#ffd08a', '#ffe4b5', '#fff1d6', '#ffc070'][rnd() * 4 | 0];
    const win = (a, t, w, hh, nx, ny, grill) => {
      const X = x + a, Y = y + t; R(g, 'rgba(30,24,18,.5)', X - 5, Y - 5, w + 10, hh + 10); R(b, 'rgb(70,0,0)', X - 5, Y - 5, w + 10, hh + 10);
      for (let u = 0; u < nx; u++) for (let v = 0; v < ny; v++) { const pw = w / nx, ph = hh / ny, open = rnd() < .13, cur = rnd() < .3, gr = g.createLinearGradient(0, Y, 0, Y + hh); gr.addColorStop(0, open ? '#14181a' : '#5e7480'); gr.addColorStop(1, open ? '#1d2224' : cur ? '#8d8a7c' : '#33434b'); g.fillStyle = gr; g.fillRect(X + u * pw, Y + v * ph, pw, ph); R(o, open ? 'rgb(0,200,0)' : 'rgb(0,28,150)', X + u * pw, Y + v * ph, pw, ph); }
      const fr = st === 'brick' ? '#c9cbc4' : st === 'glass' ? '#6d777a' : '#d8d5ca'; for (const [z, f] of [[g, fr], [b, 'rgb(120,0,0)'], [o, 'rgb(0,150,40)']]) { z.strokeStyle = f; z.lineWidth = 5; z.strokeRect(X, Y, w, hh); z.lineWidth = 4; z.beginPath(); for (let u = 1; u < nx; u++) { z.moveTo(X + w * u / nx, Y); z.lineTo(X + w * u / nx, Y + hh); } for (let v = 1; v < ny; v++) { z.moveTo(X, Y + hh * v / ny); z.lineTo(X + w, Y + hh * v / ny); } z.stroke(); }
      if (grill) { g.strokeStyle = 'rgba(40,44,46,.75)'; g.lineWidth = 1.6; g.beginPath(); for (let u = 9; u < w; u += 11) { g.moveTo(X + u, Y); g.lineTo(X + u, Y + hh); } g.moveTo(X, Y + hh * .5); g.lineTo(X + w, Y + hh * .5); g.stroke(); }
      R(g, 'rgba(0,0,0,.42)', X, Y, w, 11); R(g, '#cfcabd', X - 9, Y + hh + 3, w + 18, 8); R(b, 'rgb(230,0,0)', X - 9, Y + hh + 3, w + 18, 8);
      for (let k = 0; k < 7; k++) { const sx = X - 6 + rnd() * (w + 12), sl = 18 + rnd() * 60, gr = g.createLinearGradient(0, Y + hh + 11, 0, Y + hh + 11 + sl); gr.addColorStop(0, 'rgba(48,42,32,.24)'); gr.addColorStop(1, 'rgba(48,42,32,0)'); g.fillStyle = gr; g.fillRect(sx, Y + hh + 11, 3 + rnd() * 9, sl); }
      if (on) { h.fillStyle = warm; for (let u = 0; u < nx; u++) if (rnd() < .85) { h.globalAlpha = .45 + rnd() * .55; h.fillRect(X + w * u / nx + 3, Y + 5, w / nx - 6, hh - 10); } h.globalAlpha = 1; }
    };
    if (st === 'brick') { win(42, 78, 172, 104, 4, 2, true); R(g, 'rgba(210,200,186,.9)', x, y + S - 13, S, 13); R(b, 'rgb(205,0,0)', x, y + S - 13, S, 13); }
    else if (st === 'white') { win(0, 84, S, 92, 4, 1); }
    else if (st === 'glass') { win(8, 14, S - 16, S - 62, 3, 2); }
    else if (st === 'shed') { for (let u = 0; u < S; u += 14) { R(g, 'rgba(40,48,50,.3)', x + u, y, 6, S); R(b, 'rgb(110,0,0)', x + u, y, 6, S); } if (i % 2) R(g, 'rgba(120,70,40,.12)', x + rnd() * 90, y, 90, S); }
    else if (st === 'mosque') { for (const [z, f, k] of [[g, '#2b4a42', 0], [b, 'rgb(60,0,0)', 0], [o, 'rgb(0,40,120)', 0], [h, on ? '#cfffe0' : '#000', 0]]) { z.fillStyle = f; z.beginPath(); z.moveTo(x + 76, y + 212); z.lineTo(x + 76, y + 104); z.quadraticCurveTo(x + 80, y + 56, x + 128, y + 32); z.quadraticCurveTo(x + 176, y + 56, x + 180, y + 104); z.lineTo(x + 180, y + 212); z.fill(); } g.strokeStyle = '#cdb67a'; g.lineWidth = 7; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#d9d3bd'; g.beginPath(); for (let u = 1; u < 4; u++) { g.moveTo(x + 76 + 26 * u, y + 60); g.lineTo(x + 76 + 26 * u, y + 212); } g.moveTo(x + 76, y + 130); g.lineTo(x + 180, y + 130); g.stroke(); }
    else { win(st === 'town' ? 62 : 48, 84, st === 'town' ? 128 : 160, 100, st === 'town' ? 2 : 3, 1, true); R(g, st === 'cream' ? 'rgba(150,92,66,.85)' : 'rgba(110,104,94,.4)', x, y + S - 12, S, 12); R(b, 'rgb(205,0,0)', x, y + S - 12, S, 12); }
  }
  // rain streaks over whole floors
  for (let k = 0; k < 90; k++) { const X = rnd() * W, Y = rnd() * H, l = 90 + rnd() * 330, gr = g.createLinearGradient(0, Y, 0, Y + l); gr.addColorStop(0, `rgba(44,42,34,${.05 + rnd() * .11})`); gr.addColorStop(1, 'rgba(44,42,34,0)'); g.fillStyle = gr; g.fillRect(X, Y, 5 + rnd() * 34, l); }
  const orm = tex(oc, 1, false), m = new THREE.MeshStandardMaterial({ map: tex(c, 1), normalMap: normalFrom(hc, phone ? .02 : .013), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, emissiveMap: tex(e, 1), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, envMapIntensity: 1 });
  if (st !== 'shed') lit.push(m); return m;
}
function concrete(a, bcol) { const [c, g] = canvas(512, 512); g.fillStyle = a; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 900; k++) { const x = rnd() * 512, y = rnd() * 512, r = 10 + rnd() * 90, d = rnd() < .62, q = g.createRadialGradient(x, y, 0, x, y, r), f = d ? '38,36,30' : bcol; q.addColorStop(0, `rgba(${f},${.012 + rnd() * .035})`); q.addColorStop(1, `rgba(${f},0)`); g.fillStyle = q; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -r && x + dx < 512 + r && y + dy > -r && y + dy < 512 + r) { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } } for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .09})`; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); } return tex(c, 1); }

/* ---------- build ---------- */
const pick = [], hit = []; // invisible prisms for tapping
const labels = [], water = {}, movers = []; let trees, tufts, crowd, loadCrowd;
const sway = { value: 0 };
async function build() {
  await step('', 12);
  // ground texture
  const grassT = await loadGrass();
  const TW = phone ? 1024 : 2048, TH = Math.round(TW * (by1 - by0) / (bx1 - bx0)), [gc, g] = canvas(TW, TH), sx = TW / (bx1 - bx0), px = (x, y) => [(x - bx0) * sx, (by1 - y) * sx];
  g.fillStyle = '#7c8850'; g.fillRect(0, 0, TW, TH);
  const patch = ['#87904f', '#6f8047', '#9a9660', '#7d8b4c', '#6a7a45', '#a59d6a'];
  for (let k = 0; k < 420; k++) { g.save(); g.translate(rnd() * TW, rnd() * TH); g.rotate((rnd() < .5 ? .12 : 1.64) + rnd() * .1); g.globalAlpha = .55; g.fillStyle = patch[rnd() * 6 | 0]; g.fillRect(0, 0, TW * (.02 + rnd() * .04), TW * (.015 + rnd() * .03)); g.restore(); }
  const path = r => { g.beginPath(); pts(r).forEach((p, i) => { const q = px(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); };
  C.campus.forEach(r => { path(r[0]); g.fillStyle = '#6a7f42'; g.fill(); g.save(); g.clip(); for (let k = 0; k < 900; k++) { const [x, y] = [rnd() * TW, rnd() * TH], R = TW * (.004 + rnd() * .022), q = g.createRadialGradient(x, y, 0, x, y, R); const c = ['86,108,50', '128,138,74', '70,94,44', '148,142,86'][rnd() * 4 | 0]; q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); } g.restore(); });
  // worn, sandy verges beside roads
  g.globalAlpha = .3; g.strokeStyle = '#b9a878'; g.lineWidth = 7 * sx; g.lineJoin = 'round'; for (const r of C.road) for (const q of r) { path(q); g.stroke(); } g.globalAlpha = 1;
  // soft dark patches under trees and beside walls
  const blot = (x, y, r, a) => { const [u, v] = px(x, y), R = r * sx, q = g.createRadialGradient(u, v, 0, u, v, R); q.addColorStop(0, `rgba(30,38,14,${a})`); q.addColorStop(1, 'rgba(30,38,14,0)'); g.fillStyle = q; g.fillRect(u - R, v - R, 2 * R, 2 * R); };
  { const T0 = new Int16Array(bytes(C.trees).buffer); for (let i = 0; i < T0.length; i += 3) blot(T0[i] / 10, T0[i + 1] / 10, 6.2, .34); }
  g.lineJoin = 'round'; for (const [w, a] of [[9, .1], [5, .14], [2.5, .2]]) { g.strokeStyle = `rgba(28,30,16,${a})`; g.lineWidth = w * sx; for (const o of B) for (const rs of o.parts) { path(rs[0].flat()); g.stroke(); } }
  const [mc, mg] = canvas(TW, TH); { mg.fillStyle = '#fff'; mg.fillRect(0, 0, TW, TH); const cut = (r, w) => { mg.beginPath(); r.forEach((p, i) => { const q = px(...p); i ? mg.lineTo(...q) : mg.moveTo(...q); }); mg.closePath(); mg.fillStyle = mg.strokeStyle = '#000'; mg.fill(); if (w) { mg.lineWidth = w * sx; mg.stroke(); } }, un = (r) => { mg.beginPath(); r.forEach((p, i) => { const q = px(...p); i ? mg.lineTo(...q) : mg.moveTo(...q); }); mg.fillStyle = '#fff'; mg.fill(); };
    for (const L of [C.road, C.hwy, C.water]) for (const r of L) { cut(pts(r[0]), 1.4); r.slice(1).forEach(h => un(pts(h))); } for (const r of C.walk) cut(pts(r[0]), 1.2); for (const r of C.pitch) cut(pts(r), 1); cut(pts(C.field[0][0]), 0); cut(pts(C.sub), 1); for (const o of B) for (const rs of o.parts) cut(rs[0], 1.6); const [ax, ay] = C.round; cut(Array.from({ length: 24 }, (_, i) => [ax + 17 * Math.cos(i / 3.82), ay + 17 * Math.sin(i / 3.82)]), 0); { const strip = (P, w) => { const l = [], r = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / k * w, ny = (b[0] - a[0]) / k * w; l.push([p[0] + nx, p[1] + ny]); r.unshift([p[0] - nx, p[1] - ny]); }); return l.concat(r); }, sa = Math.sin(C.gateA), ca = Math.cos(C.gateA), U = (u, v) => [C.gate[0] + sa * u + ca * v, C.gate[1] - ca * u + sa * v];
      cut(strip(C.walkW, 1.5), .5); cut(strip([U(-29, -19), U(-20, -13.5), U(-12.2, -8.2), U(-12, 0), U(-11.4, 8), C.walkW[C.walkW.length - 1]], 1.9), .5); cut(strip([U(25, -21), U(17, -14), U(12.2, -10.6), U(12.9, -1), U(12.4, 10), U(11.6, 26)], 1.9), .5); cut([U(-23, -4), U(22, -4), U(22, 3), U(-23, 3)], 0); cut([[-34, -46], [-14, -46], [-14, -16], [-34, -16]], 0); }
    const [mx, my] = C.minar; cut(Array.from({ length: 24 }, (_, i) => [mx + 15 * Math.cos(i / 3.82), my + 15 * Math.sin(i / 3.82)]), 0); }
  const [dc, dg] = canvas(256, 256); dg.fillStyle = '#808080'; dg.fillRect(0, 0, 256, 256); for (let k = 0; k < 9000; k++) { const s = 90 + rnd() * 76 | 0; dg.fillStyle = `rgb(${s},${s},${s})`; dg.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 3); }
  const detail = tex(dc, 1, false);
  const groundT = tex(gc), gmat = new THREE.MeshLambertMaterial({ map: groundT });
  gmat.onBeforeCompile = s => { s.uniforms.dt = { value: detail }; s.uniforms.gr = { value: grassT }; s.fragmentShader = 'uniform sampler2D dt; uniform sampler2D gr;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 vec2 wm=vMapUv*vec2(${(bx1 - bx0).toFixed(1)},${(by1 - by0).toFixed(1)}); float n1=texture2D(dt,wm/61.).r, n2=texture2D(dt,wm/17.).r; vec3 g1=texture2D(gr,wm/5.3).rgb/vec3(.055,.064,.026)*.5, g2=texture2D(gr,mat2(.8,.6,-.6,.8)*wm/23.).rgb/vec3(.055,.064,.026)*.5;
 vec3 gg=mix(g1,g2,.45); diffuseColor.rgb*=mix(vec3(1.),gg,.8)*(.72+.56*n1)*(.86+.28*n2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.2,.11)*gg*.8,smoothstep(.56,.72,n1*.6+n2*.4)*.38);`); };
  const gg = new THREE.PlaneGeometry(1, 1, gw - 1, gh - 1), gp = gg.attributes.position, gu = gg.attributes.uv;
  for (let j = 0, k = 0; j < gh; j++) for (let i = 0; i < gw; i++, k++) { const x = bx0 + i * gs, y = by1 - j * gs; gp.setXYZ(k, x, HB[k] / 8, -y); gu.setXY(k, (x - bx0) / (bx1 - bx0), 1 - (by1 - y) / (by1 - by0)); }
  gg.computeVertexNormals(); gg.computeBoundingSphere(); add(gg, gmat, false, true);
  const far = new THREE.Mesh(new THREE.CircleGeometry(8000, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x66753c })); far.position.y = -1.2; scene.add(far);

  const hT = new THREE.DataTexture(new Uint8Array(HB), gw, gh, THREE.RedFormat); hT.magFilter = hT.minFilter = THREE.LinearFilter; hT.unpackAlignment = 1; hT.needsUpdate = true; const mT = tex(mc, 0, false);
  tufts = makeTufts({ mask: mT, ground: groundT, heights: hT, grid: C.grid, bounds: C.bounds, sway, phone }); scene.add(tufts);
  await step('', 26);
  // flat layers
  const layer = (polys, z, c, o, uv = .21) => { const b = new Bag(); for (const r of polys) b.flat(r.map(q => Array.isArray(q[0]) ? q : pts(q)), z, col(c), uv); const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: null, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 4 }); return add(b.geo(), m, false, true, o); };
  const [ac, ag] = canvas(256, 256); ag.fillStyle = '#e6e6e6'; ag.fillRect(0, 0, 256, 256); for (let k = 0; k < 7000; k++) { const s = 200 + rnd() * 55 | 0; ag.fillStyle = `rgb(${s},${s},${s})`; ag.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
  for (let k = 0; k < 26; k++) { ag.strokeStyle = `rgba(20,20,22,${.05 + rnd() * .14})`; ag.lineWidth = .8 + rnd(); ag.beginPath(); let x = rnd() * 256, y = rnd() * 256; ag.moveTo(x, y); for (let q = 0; q < 6; q++) ag.lineTo(x += rnd() * 30 - 15, y += rnd() * 30 - 15); ag.stroke(); } for (let k = 0; k < 14; k++) { const x = rnd() * 256, y = rnd() * 256, r = 14 + rnd() * 46, q = ag.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rnd() < .5 ? '40,38,36' : '235,228,210'},.07)`); q.addColorStop(1, 'rgba(120,120,120,0)'); ag.fillStyle = q; ag.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const asphalt = tex(ac, 1);
  const kerb = layer(C.road, .06, '#b8ad93', 1); kerb.visible = false;
  layer(C.road, .12, '#827d75', 2).material.map = asphalt; layer(C.hwy, .08, '#827d75', 1).material.map = asphalt;
  layer([C.walk[0]], .1, '#c9b7a2', 1).material.map = asphalt; layer([C.walk[1]], .1, '#b79f7c', 1).material.map = asphalt; // pedestrian roads: paved, unpaved
  layer(C.field, .1, '#61743a', 2); layer([[C.sub]], .1, '#b3b0a6', 2);
  const circle = (x, y, r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.2832), y + r * Math.sin(i / n * 6.2832)]);
  const [rx, ry] = C.round;
  [null, '#4d7d62', '#99583f', '#477871'].forEach((c, i) => c && layer([[C.pitch[i]]], .12, c, 2));
  { // the ground by the roundabout is a bare, sandy field
    const q = pts(C.pitch[0]), cx = q.reduce((t, p) => t + p[0], 0) / 4, cy = q.reduce((t, p) => t + p[1], 0) / 4, blob = k => Array.from({ length: 44 }, (_, i) => { const a = i / 44 * 6.2832, r = k * (1 + .09 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 7)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .86]; }); layer([[blob(20)]], .1, '#93905c', 2).material.map = asphalt; layer([[blob(16.5)]], .13, '#c9ab74', 3).material.map = asphalt; layer([[Array.from({ length: 30 }, (_, i) => [43 + 11 * Math.cos(i / 4.775), 2.5 + 11.5 * Math.sin(i / 4.775)])]], .09, '#a98d62', 2).material.map = asphalt; }
  // court lines, field strip
  const L = new Bag(), W = col('#ffffff'), line = (a, b, w, z = .2) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; L.quad(L.v(a[0] - nx, a[1] - ny, z, 0, 0, 1, 0, 0, W), L.v(b[0] - nx, b[1] - ny, z, 0, 0, 1, 0, 0, W), L.v(b[0] + nx, b[1] + ny, z, 0, 0, 1, 0, 0, W), L.v(a[0] + nx, a[1] + ny, z, 0, 0, 1, 0, 0, W)); };
  for (const p of C.pitch.slice(1)) { const q = pts(p), cx = q.reduce((s, a) => s + a[0], 0) / 4, cy = q.reduce((s, a) => s + a[1], 0) / 4, k = q.map(a => [cx + (a[0] - cx) * .88, cy + (a[1] - cy) * .88]); k.forEach((a, i) => line(a, k[(i + 1) % 4], .35)); line([(k[0][0] + k[1][0]) / 2, (k[0][1] + k[1][1]) / 2], [(k[2][0] + k[3][0]) / 2, (k[2][1] + k[3][1]) / 2], .35); }
  const along = (P, d) => { for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l || i === P.length - 2) { const u = Math.min(1, d / l), dx = (P[i + 1][0] - P[i][0]) / l, dy = (P[i + 1][1] - P[i][1]) / l; return [P[i][0] + dx * l * u, P[i][1] + dy * l * u, dx, dy]; } d -= l; } };
  const len = P => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  const K = C.kilo, KL = len(K);
  
  add(L.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }), false, true, 5);
  const F = pts(C.field[0][0]), fx = F.reduce((s, a) => s + a[0], 0) / F.length, fy = F.reduce((s, a) => s + a[1], 0) / F.length;
  layer([[[[fx - 1.7, fy - 11], [fx + 1.7, fy - 11], [fx + 1.7, fy + 11], [fx - 1.7, fy + 11]]]], .16, '#d3bd86', 3);
  // water
  { const [c, w] = canvas(256, 256), im = w.createImageData(256, 256), f = (x, y) => Math.sin(x * .0982 + Math.sin(y * .0491) * 2) + Math.sin(y * .1473 + Math.sin(x * .0736) * 1.6) * .8 + Math.sin((x + y) * .1227) * .6;
    for (let y = 0, k = 0; y < 256; y++) for (let x = 0; x < 256; x++, k += 4) { const a = f(x + 1, y) - f(x - 1, y), b = f(x, y + 1) - f(x, y - 1); im.data[k] = 128 + a * 90; im.data[k + 1] = 128 + b * 90; im.data[k + 2] = 235; im.data[k + 3] = 255; } w.putImageData(im, 0, 0);
    const b = new Bag(); for (const r of C.water) b.flat(r.map(pts), .08, W, .085);
    water.n = tex(c, 1, false); water.m = new THREE.MeshStandardMaterial({ color: 0x3a5344, roughness: .2, metalness: .05, normalMap: water.n, normalScale: new THREE.Vector2(.13, .13), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); add(b.geo(), water.m, false, true, 1); }

  await step('', 42);
  // campus buildings
  const W8 = {}, face = st => W8[st] || (W8[st] = { b: new Bag(), m: facade(st) }), roof = new Bag(), trim = new Bag();
  const RC = { brick: '#7f786e', white: '#b5b2a8', cream: '#a8a397', glass: '#a3a7a5', shed: '#7f9094', mosque: '#dfe3d8' }, TC = { brick: '#8c6f5b', white: '#e7e3d8', cream: '#cdbf9f', glass: '#d5dad8', shed: '#7f9297', mosque: '#ffffff' };
  const offset = (r, d) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; let e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]]; const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1, n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const q = m[0] * m[0] + m[1] * m[1], k = q < .5 ? 1 : 2 / q; return [p[0] + m[0] * k * d, p[1] + m[1] * k * d]; });
  B.forEach((o, id) => {
    const Hh = o.fl * FLOOR + (o.st === 'shed' ? 2.5 : .5), F8 = face(o.st), tone = col('#ffffff').multiplyScalar(.94 + rnd() * .08), tc = col(o.rc || TC[o.st]), rc = col(o.rc || RC[o.st]), foot = tone.clone().multiply(col('#a39a86')), dk = tc.clone().multiplyScalar(.55), pil = col(o.st === 'brick' ? '#dedacd' : o.st === 'glass' ? '#c4cac8' : '#ebe8de');
    let sxx = 0, syy = 0, sn = 0; o.h = Hh;
    o.rings = o.parts.map(rs => rs.map((r, i) => wind(r, i === 0)));
    for (const rs of o.rings) {
      const ph = new Bag(); let uo = rnd() * 8 | 0;
      for (const r of rs) {
        const off = offset(r, o.st === 'brick' ? .75 : .3), top = Hh + (o.st === 'shed' ? .2 : 1.05), low = Hh - (o.st === 'brick' ? .45 : 0);
        for (let i = 0; i < r.length; i++) {
          const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = l > 2 ? Math.max(1, Math.round(l / 3.7)) : 0;
          F8.b.wall(a, b, 0, Hh, n ? uo / BAYS : .05 / BAYS, n ? (uo + n) / BAYS : .05 / BAYS, 0, Hh / FLOOR / STOREYS, tone, false, foot); 
          { // relief that catches light: pilasters, sunshades, spandrels, fins
            const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, nx = dy, ny = -dx, at = (d, o2) => [a[0] + dx * d + nx * o2, a[1] + dy * d + ny * o2];
            const strip = (d0, d1, z0, z1, dep, cc) => { const p0 = at(d0, 0), p1 = at(d1, 0), q0 = at(d0, dep), q1 = at(d1, dep), L = d1 - d0; trim.wall(q0, q1, z0, z1, 0, L * .12, z0 * .12, z1 * .12, cc); trim.wall(p0, q0, z0, z1, 0, .1, 0, .1, cc); trim.wall(q1, p1, z0, z1, 0, .1, 0, .1, cc); trim.quad(trim.v(q0[0], q0[1], z1, 0, 0, 1, 0, 0, cc), trim.v(q1[0], q1[1], z1, 0, 0, 1, L * .12, 0, cc), trim.v(p1[0], p1[1], z1, 0, 0, 1, L * .12, .1, cc), trim.v(p0[0], p0[1], z1, 0, 0, 1, 0, .1, cc)); trim.quad(trim.v(p0[0], p0[1], z0, 0, 0, -1, 0, 0, dk), trim.v(p1[0], p1[1], z0, 0, 0, -1, 0, 0, dk), trim.v(q1[0], q1[1], z0, 0, 0, -1, 0, 0, dk), trim.v(q0[0], q0[1], z0, 0, 0, -1, 0, 0, dk)); };
            if (n && !(phone && o.cat === 'other')) { const bw = l / n;
              if (o.st === 'brick') for (let k = 0; k <= n; k++) strip(Math.max(0, k * bw - .17), Math.min(l, k * bw + .17), 0, low, .2, pil);
              else if (o.st === 'glass') for (let k = 0; k <= n; k++) strip(Math.max(0, k * bw - .08), Math.min(l, k * bw + .08), .2, Hh, .42, pil);
              else if (o.st === 'white') for (let f = 0; f <= o.fl; f++) strip(0, l, f ? f * FLOOR - .96 : 0, Math.min(Hh, f * FLOOR + .98), .32, pil);
              else if (o.st === 'cream') for (let f = 0; f < o.fl; f++) for (let k = 0; k < n; k++) strip(k * bw + bw * .13, k * bw + bw * .87, f * FLOOR + 2.32, f * FLOOR + 2.42, .55, tc); } }
          uo += n;
          const c = off[i], d = off[(i + 1) % r.length];
          trim.wall(c, d, low, top, 0, l * .12, 0, (top - low) * .12, tc); trim.wall(a, b, Hh, top, 0, l * .12, 0, .1, tc, true);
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
    if (o.id === 'library') { const r = o.rings[0][0]; for (const k of [0, 5, 10]) { const X = (r[k][0] * 4 + o.x) / 5, Y = (r[k][1] * 4 + o.y) / 5; roof.box(X, Y, 0, 8.4, 8, Hh + 5, 0, col('#e9e6db')); roof.box(X, Y, Hh + 5, 7.6, 7.2, .12, 0, col('#5d5953')); } { const k = 4.4, a = [[-k, -k], [k, -k], [k, k], [-k, k]].map(q => [o.x + q[0], o.y + q[1] + 5]); a.forEach((p, i) => { const q = a[(i + 1) % 4], m = [(p[0] + q[0]) / 2 - o.x, (p[1] + q[1]) / 2 - o.y - 5], n = [m[0] / k * .7, m[1] / k * .7, .7], c = col('#e4ddc6'); roof.i.push(roof.v(p[0], p[1], Hh + .1, ...n, 0, 0, c), roof.v(q[0], q[1], Hh + .1, ...n, .3, 0, c), roof.v(o.x, o.y + 5, Hh + 3.2, ...n, .15, .2, c)); }); } }
  });
  for (const k in W8) if (k !== 'town') add(W8[k].b.geo(), W8[k].m, true, true);
  await step('', 58);

  // homes around the campus
  const tw = face('town'), walls = ['#d8cbb0', '#c5cec8', '#cfb49c', '#b9c4cd', '#dcd6ca', '#c0ab8c', '#b3c0a8', '#d3bc7c'].map(col), tin = ['#8a979c', '#a4553c', '#6d8794', '#97a3a5', '#7a4a3a', '#5b7f77'].map(col);
  for (let k = 0; k < C.town.length; k += 5) {
    const [x, y, w, d, a] = C.town.slice(k, k + 5), an = a * Math.PI / 180, A = w * d, flat = A > 130 && rnd() < .75, fl = flat ? 1 + (rnd() * (A > 260 ? 4 : 3) | 0) : 1, h = fl * FLOOR + .3, c = walls[rnd() * 8 | 0], ca = Math.cos(an), sa = Math.sin(an), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2 * ca - j * d / 2 * sa, y + i * w / 2 * sa + j * d / 2 * ca]), uo = rnd() * 8 | 0;
    for (let i = 0; i < 4; i++) { const l = i % 2 ? d : w, n = Math.max(1, Math.round(l / 3.8)); tw.b.wall(q[i], q[(i + 1) % 4], 0, h, uo / BAYS, (uo + n) / BAYS, 0, h / FLOOR / STOREYS, c, false, c.clone().multiply(col('#a39a86'))); }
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
  const vm = new THREE.MeshLambertMaterial({ vertexColors: true }), car = (kind, paint) => { const b = new Bag(), g = col('#22303a'), k = col('#1c1c1e'); const wheel = (x, y, r) => { for (let i = 0; i < 14; i++) { const p = i / 14 * 6.2832, q = (i + 1) / 14 * 6.2832, P = (a, w) => [x + Math.cos(a) * r, y + w, r + Math.sin(a) * r]; for (const w of [-.13, .13]) { const v = [[x, y + w, r], P(p, w), P(q, w)].map(t => b.v(...t, 0, Math.sign(w), 0, 0, 0, k)); w < 0 ? b.i.push(v[0], v[1], v[2]) : b.i.push(v[0], v[2], v[1]); } const e = [P(p, -.13), P(p, .13), P(q, .13), P(q, -.13)].map(t => b.v(...t, Math.cos(p), 0, Math.sin(p), 0, 0, k)); b.quad(e[0], e[3], e[2], e[1]); } };
      if (kind === 'bus') { const red = col(paint ? paint[0] : '#a32a26'), cr = col(paint ? '#d5d2c8' : '#e2ded2'), top = col(paint ? paint[1] : '#e2ded2'), gl = col('#1d272d'); b.box(0, 0, .42, 10.4, 2.42, 1.0, 0, red); b.box(0, 0, 1.42, 10.42, 2.44, .1, 0, cr); b.box(0, 0, 1.52, 10.3, 2.34, .92, 0, gl); for (let q = 0; q < 8; q++) b.box(-5.05 + q * 1.4, 0, 1.52, .13, 2.42, .92, 0, cr); b.box(0, 0, 2.44, 10.4, 2.42, .34, 0, cr); b.box(0, 0, 2.78, 9.9, 2.1, .12, 0, top); b.box(5.2, 0, .5, .12, 2.3, .28, 0, k); for (const s of [-1, 1]) { b.box(5.21, s * .9, .85, .1, .34, .2, 0, col('#fff3cf')); b.box(-5.2, s * .95, .85, .08, .26, .24, 0, col('#d8261c')); for (const x of [-3.3, 3.3]) wheel(x, s * 1.12, .48); } }
      else { const gn = col('#1f7043'), dg = col('#17522f'); b.box(-.35, 0, .38, 1.7, 1.28, .62, 0, gn); b.box(.72, 0, .42, .55, .95, .6, 0, gn); b.box(1.08, 0, .5, .25, .55, .5, 0, dg); for (const [x, y] of [[-1.12, .58], [-1.12, -.58], [.1, .6], [.1, -.6], [.78, .48], [.78, -.48]]) b.box(x, y, 1, .07, .07, .75, 0, dg); b.box(-1.12, 0, 1, .06, 1.2, .74, 0, dg); b.box(-.45, 0, .95, 1.1, 1.15, .1, 0, k); b.box(-.98, 0, 1.0, .1, 1.1, .5, 0, k); b.box(-.18, 0, 1.74, 2.1, 1.32, .12, 0, dg); b.box(1.2, 0, .85, .06, .2, .2, 0, col('#fff3cf')); for (const s of [-1, 1]) wheel(-.78, s * .6, .27); wheel(.98, 0, .27); }
      return new THREE.Mesh(b.geo(), vm); };
  try { await Promise.race([Promise.all([document.fonts.load('700 40px "Anek Bangla"', 'শাহজালাল SUST'), document.fonts.load('800 40px "Anek Bangla"', 'SUST'), document.fonts.load('700 40px Tinos', 'SUST')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* fallback fonts */ }
  const logo = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = new URL('./assets/logo.webp', import.meta.url).href; });
  const LMK = buildLandmarks({ Bag, C, B, col, add, canvas, tex, hAt, along, len, K, KL, grassT, lit, rnd, phone, inside, pts, circle, car, scene, logo });
  // Chetona '71 stand-in
  { const [x, y] = C.chetona, br = col('#5b4a35'); [[4.6, .5], [3.6, 1], [2.6, 1.5]].forEach(([r, z]) => { const cc = circle(x, y, r, 28); for (let i = 0; i < 28; i++) S.wall(cc[i], cc[(i + 1) % 28], 0, z, 0, 0, 0, 0, brick2); S.flat([cc], z, brick); });
    for (const s of [-1, 1]) { const X = x + s * .75; S.box(X, y, 1.5, .85, .6, 1.7, .1 * s, br); S.box(X, y, 3.2, 1.05, .6, 1.3, .1 * s, br); S.box(X, y, 4.55, .5, .5, .6, 0, br); } S.box(x - 1.5, y, 3.9, .28, .28, 2.4, 0, br); S.box(x + .75, y - .5, 3.6, .9, .25, .6, 0, br); }
  // Muktomoncho stage
  { const [x, y] = C.mukto; for (let k = 0; k < 3; k++) { const cc = circle(x, y, 7 - k * 1.6, 28); for (let i = 0; i < 28; i++) S.wall(cc[i], cc[(i + 1) % 28], 0, .4 + k * .35, 0, 0, 0, 0, conc); S.flat([cc], .4 + k * .35, conc); } }
  // low parapets where the canal passes under the road
  for (const [px0, py0] of [[1470, 2187], [1492, 2192]]) { const x = (px0 - 1350) * .5416, y = (2505 - py0) * .5416; S.box(x, y, 0, .35, 7, .9, -.33, white); }
  add(S.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: concrete('#efece6', '255,250,240') }), true, true);
  add(roof.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, map: concrete('#e2dfd6', '255,252,240') }), true, true); add(trim.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, map: concrete('#f0eee8', '255,255,250') }), true, true);

  await step('', 82);
  /* trees */
  const merge = L => { const p = [], n = [], c = [], ix = []; let o = 0; for (const [g0, cc, rad] of L) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); if (rad) { const v = new THREE.Vector3(P.getX(i) - rad[0], (P.getY(i) - rad[1]) * 1.2 + .25, P.getZ(i) - rad[2]).normalize(); n.push(v.x, v.y, v.z); const s = .72 + .38 * THREE.MathUtils.clamp((P.getY(i) - rad[1]) / rad[3] * .5 + .5, 0, 1); c.push(cc.r * s, cc.g * s, cc.b * s); } else { n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(cc.r, cc.g, cc.b); } ix.push(o++); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const leaf = col('#ffffff'), raw = bytes(C.trees), TR = new Int16Array(raw.buffer), keep = phone ? .85 : 1, TL0 = [];
  const CP = pts(C.campus[0][0]);
  const put = (x, y, k, s) => TL0.push({ x, y, z: hAt(x, y) - .12, k, s });
  const off = (x, y) => C.paths.some((P, q) => P.slice(1).some((b, i) => { const a = P[i], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < (q === 3 ? 8.5 : 5.5); }));
  const kd = (x, y) => { if (y > K[0][1] + 6 || y < C.gate[1] - 4) return 99; let m = 99; for (let i = 0; i < K.length - 1; i++) { const a = K[i], b = K[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)); } return m; };
  const clear = (x, y) => off(x, y) || LMK.nearWall(x, y) || kd(x, y) < 12.4 || Math.hypot(x - rx, y - ry) < 19 || (x > 33 && x < 53 && y > -9 && y < 14) || (x > -34 && x < -14 && y > -46 && y < -15) || (Math.abs(x - C.gate[0]) < 40 && y > C.gate[1] - 60 && y < C.gate[1] + 14) || C.hwy.some(r => { r.b ||= pts(r[0]); return inside(r.b, x, y); });
  for (let i = 0; i < TR.length; i += 3) { const x = TR[i] / 10, y = TR[i + 1] / 10, k = TR[i + 2]; if (rnd() < keep && !clear(x, y)) put(x, y, k === 1 ? 3 : k === 2 ? 2 : rnd() < .5 ? 0 : 1, (HB && hAt(x, y) < .5 && inside(CP, x, y) && k !== 1 ? .92 : .74) + rnd() * .6); }
  { const ok = d => C.kiloGaps.some(([a, b]) => d > a + 3 && d < b - 3); // tree rows along Kilo Road
    for (let d = 9; d < KL - 26; d += 7.6) if (ok(d)) { const [x, y, dx, dy] = along(K, d); put(x + dy * 6.9, y - dx * 6.9, (rnd(), 1), 1.12 + rnd() * .22); }
    for (let d = 13; d < KL - 26; d += 9) { const [x, y, dx, dy] = along(K, d), X = x - dy * 7.4, Y = y + dx * 7.4; if (C.verge.some(r => { r.b ||= pts(r[0]); return inside(r.b, X, Y); })) put(X, Y, d % 4 < 1 ? 3 : rnd() < .5 ? 0 : 1, .8 + rnd() * .3); } }
  trees = await makeTrees(TL0, { sway, phone, rnd, tints: [['#fbe4cf', '#ecdcb4', '#ddd3b4', '#ffe6ae'], ['#f3dfcc', '#dcd4bc', '#cdcbb0'], ['#eee3c4', '#d8d3b8', '#f7e4b8'], ['#ece0c8', '#e6d8b4']] }); scene.add(trees.group);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), tc = new THREE.Color();
  // tea rows and roundabout flowers
  { const bush = new THREE.IcosahedronGeometry(.95, 1), P = pts(C.tea), xs = P.map(p => p[0]), ys = P.map(p => p[1]), A = []; for (let y = Math.min(...ys); y < Math.max(...ys); y += 2.5) for (let x = Math.min(...xs); x < Math.max(...xs); x += 1.6) if (inside(P, x, y)) A.push([x + rnd() * .4, y + rnd() * .3, '#4c6b30']);
    { const p = bush.attributes.position, n = bush.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .16 * Math.sin(x * 9 + z * 7) * Math.cos(y * 8 + x * 5), l = Math.hypot(x, y, z); p.setXYZ(i, x * k, y * k, z * k); n.setXYZ(i, x / l + Math.sin(z * 14) * .35, y / l + .2, z / l + Math.sin(x * 15) * .35); } }
    A.push(...LMK.bushes);
    const im = new THREE.InstancedMesh(bush, new THREE.MeshLambertMaterial(), A.length); A.forEach(([x, y, c, z, r], i) => { r ? M4.compose(new THREE.Vector3(x, z, -y), Q.setFromAxisAngle(UP, rnd() * 6.28), new THREE.Vector3(r, r * .95, r)) : M4.makeScale(1, .62, 1).setPosition(x, hAt(x, y) + .45, -y); im.setMatrixAt(i, M4); im.setColorAt(i, tc.set(c).multiplyScalar(.85 + rnd() * .3)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }

  await step('', 92);
  /* lamps, people, vehicles */
  const spots = []; for (let d = 20; d < KL - 14; d += 38) for (const s of [-1, 1]) { const [x, y, dx, dy] = along(K, d); spots.push([x - dy * s * 6.25, y + dx * s * 6.25, dy * s, -dx * s]); }
  for (const P of C.paths) for (let d = 18, L2 = len(P), s = 1; d < L2; d += 34, s = P === C.paths[3] ? 1 : -s) { const [x, y, dx, dy] = along(P, d); spots.push([x - dy * s * 5, y + dx * s * 5, dy * s, -dx * s]); }
  { const b = new Bag(), dk = col('#3b4346'); for (const [x, y, nx, ny] of spots) { b.box(x, y, 0, .2, .2, 7, 0, dk); b.box(x + nx * 1, y + ny * 1, 6.9, 2.4, .16, .14, Math.atan2(ny, nx), dk); } add(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    const [c, q] = canvas(128, 128), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(.25, 'rgba(255,205,120,.5)'); r.addColorStop(1, 'rgba(255,180,80,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); const gt = tex(c);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(([x, y, nx, ny]) => [x + nx * 2, 6.8, -(y + ny * 2)]), 3)); night.glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: gt, size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); night.glow.visible = false; scene.add(night.glow);
    night.pool = new THREE.InstancedMesh(new THREE.CircleGeometry(10, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -32 }), spots.length); spots.forEach(([x, y, nx, ny], i) => { M4.makeTranslation(x + nx * 3, .3, -(y + ny * 3)); night.pool.setMatrixAt(i, M4); }); night.pool.renderOrder = 8; night.pool.visible = false; scene.add(night.pool); }
  const ways = [K, ...C.paths].map(P => ({ P, L: len(P) }));
  { const n = phone ? 90 : 170, A = Array.from({ length: n }, (_, i) => { const w = ways[i % ways.length]; return { w, d: rnd() * w.L, t: 0, v: (1 + rnd() * .45) * (rnd() < .5 ? -1 : 1), o: w.P === C.paths[3] ? .3 + rnd() * 1.8 : (w.P === K ? LMK.off - .95 : 3) + rnd() * (w.P === K ? 1.7 : 1.2), s: w.P === K ? -1 : rnd() < .5 ? -1 : 1 }; });
    const at = i => { const m = A[i], [x, y, dx, dy] = along(m.w.P, m.d); return [x - dy * m.o * m.s, y + dx * m.o * m.s, m.w.P === K ? .2 : .13, Math.atan2(dy, dx) + (m.v < 0 ? Math.PI : 0), m.t]; };
    movers.push(dt => { for (const m of A) { m.d += m.v * dt; m.t += Math.abs(m.v) * dt; const m1 = m.w.P === K ? LMK.wEnd : m.w.L; if (m.d < 0 || m.d > m1) { m.v = -m.v; m.d = THREE.MathUtils.clamp(m.d, 0, m1); } } if (crowd) crowd.update(camera.position, at); });
    loadCrowd = () => makePeople(n, rnd, phone).then(c => { crowd = c; scene.add(c.group); c.update(camera.position, at); }); }
  {
    const V = ['bus', 'bus', 'cng', 'cng', 'cng', 'cng', 'cng'].map((k, i) => { const m = car(k); m.castShadow = true; scene.add(m); return { m, w: i < 5 ? ways[0] : ways[1 + i % 2], d: i * 97 % 700, v: k === 'bus' ? 7 : 6 + rnd() * 2, dir: i % 2 ? 1 : -1 }; });
    movers.push(dt => V.forEach(o => { o.d += o.v * o.dir * dt; const e1 = o.w.L - (o.w.P === K ? 24 : 3); if (o.d < 3 || o.d > e1) { o.dir = -o.dir; o.d = THREE.MathUtils.clamp(o.d, 3, e1); } const [x, y, dx, dy] = along(o.w.P, o.d), s = o.dir * (o.w.P === K ? 3.4 : 1.5); o.m.position.set(x - dy * s, .14, -(y + dx * s)); o.m.rotation.y = Math.atan2(dy, dx) + (o.dir < 0 ? Math.PI : 0); })); }
  movers.forEach(f => f(0));
  await step('', 97);
}
const night = {};

/* ---------- sky and light ---------- */
const hemi = new THREE.HemisphereLight(0xffffff, 0x88aa66, 1), sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.bias = -.0006; sun.shadow.radius = 2.2; sun.shadow.normalBias = 1.2; scene.add(hemi, sun, sun.target);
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
  day: { az: 215, el: 47, sun: '#fff2dc', si: 3.7, sky: '#bcd4ee', gr: '#6f7550', hi: 1.55, top: '#2f74bd', hor: '#cfdfe8', fog: '#c6d6dc', ex: 1.06, lit: 0, st: 0 },
  eve: { az: 262, el: 9, sun: '#ffb066', si: 3.3, sky: '#c9b4cf', gr: '#8f8468', hi: 2.0, top: '#47699f', hor: '#ffc08a', fog: '#e8bd98', ex: .95, lit: .55, st: 0 },
  night: { az: 140, el: 42, sun: '#9db8e8', si: .75, sky: '#41598c', gr: '#26352f', hi: 1.5, top: '#0a1533', hor: '#1d2f52', fog: '#16243f', ex: 1.7, lit: 1.35, st: 1 }
};
let time = 'day', rain = false;
function light() {
  const o = TIMES[time], a = o.az * Math.PI / 180, e = o.el * Math.PI / 180, dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), g = rain ? .45 : 1, grey = col(time === 'night' ? '#141c2b' : '#8fa0a8');
  sun.userData.dir = dir; sun.color.set(o.sun); sun.intensity = o.si * (rain ? .28 : 1); hemi.color.set(o.sky); hemi.groundColor.set(o.gr); hemi.intensity = o.hi * (rain ? .9 : 1);
  skyU.top.value.set(o.top); skyU.hor.value.set(o.hor); skyU.sc.value.set(o.sun).multiplyScalar(rain ? 0 : time === 'night' ? .35 : 1); skyU.sd.value.copy(dir); skyU.st.value = rain ? 0 : o.st; skyU.cl.value = rain ? 1 : .15; scene.fog.color.set(o.fog); scene.fog.near = rain ? 120 : time === 'day' ? 800 : 350; scene.fog.far = rain ? 1900 : time === 'day' ? 3600 : 2700;
  if (rain) { skyU.top.value.lerp(grey, .75); skyU.hor.value.lerp(grey, .7); scene.fog.color.lerp(grey, .75); }
  renderer.toneMappingExposure = o.ex; for (const m of lit) m.emissiveIntensity = Math.max(o.lit, rain ? .35 : 0) * (m.userData.k || 1);
  const n = time !== 'day'; if (night.glow) { night.glow.visible = n; night.pool.visible = n; night.glow.material.opacity = time === 'night' ? 1 : .6; night.pool.material.opacity = time === 'night' ? .5 : .15; }
  envScene.add(sky); const rt = pm.fromScene(envScene, 0, 1, 9000); scene.add(sky); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; scene.environmentIntensity = time === 'night' ? .55 : .42; if (trees) trees.sun(dir); if (water.m) { water.m.envMap = rt.texture; water.m.envMapIntensity = time === 'night' ? 1.3 : .72; water.m.color.set(time === 'night' ? '#16303c' : '#3a5344'); water.m.needsUpdate = true; }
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
const LM = [['gate', 'Main Gate', 'প্রধান ফটক', C.gate, 14, 3], ['kilo', 'Kilo Road', 'এক কিলো', C.kilo[3], 3, 3], ['round', 'University Roundabout', 'গোলচত্বর', C.round, 4, 2], ['minar', 'Shaheed Minar', 'শহীদ মিনার', C.minar, 12, 3], ['chetona', 'Chetona ’71', 'চেতনা ’৭১', C.chetona, 7, 2], ['mukto', 'Muktomoncho', 'মুক্তমঞ্চ', C.mukto, 3, 1], ['lake', 'SUST Lake', 'সাস্ট লেক', [140, 28], 2, 2], ['field', 'Central Field', 'কেন্দ্রীয় মাঠ', null, 2, 2], ['tea', 'FET Tea Research garden', 'এফইটি চা বাগান', null, 3, 1], ['tila', 'The tilas (hills)', 'টিলা', null, 6, 1]];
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
const STOPS = [['gate', innerWidth < innerHeight ? 104 : 62, 183, 13], ['kilo', 230, 160, 24], ['round', innerWidth < innerHeight ? 110 : 85, 200, 38], ['library', 130, 215, 26], ['acad-d', 150, 230, 28], ['chetona', 60, 200, 18], ['lake', 230, 130, 30], ['iict', 170, 95, 26], ['minar', 75, 235, 22], ['auditorium', 170, 160, 28], ['field', 300, 215, 32], ['shahparan', 230, 190, 32], ['mujtaba', 220, 160, 32], ['tea', 130, 200, 26], ['ayesha', 230, 150, 34], ['sirajunnesa', 200, 205, 34]];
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
  { const hh = camera.position.y - hAt(camera.position.x, -camera.position.z); if (trees && trees.update(camera.position, hh)) renderer.shadowMap.needsUpdate = true; if (tufts) tufts.visible = hh < 14; }
  shadow(); renderer.render(scene, camera); drawLabels();
  if (!once) { frames++; if (dt > .034) slow++; if (frames === 90) { if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio * .8); renderer.setPixelRatio(ratio); size(); } frames = slow = 0; } requestAnimationFrame(tick); }
}

build().then(async () => {
  try { await Promise.race([document.fonts.load('600 14px "Anek Bangla"', 'SUST সাস্ট'), new Promise(r => setTimeout(r, 1500))]); } catch { /* system font */ }
  setupPlaces(); size(); setLang(lang); light(); home(1); const h = fly; camera.position.copy(h.p1); controls.target.copy(h.t1); fly = null; controls.enabled = true; controls.update(); idle = !calm; shadow(true);
  if (window.__TEST) { window.__sust = { near: () => Promise.all([trees.loadNear(), loadCrowd()]), hAt, C, tick, flyTo, setWalk, light, places, visit, renderer, camera, set: (a, b) => { time = a; rain = b; drops.visible = b; light(); } }; tick(0, true); } else { requestAnimationFrame(tick); trees.loadNear().catch(() => {}); loadCrowd().catch(() => {}); }
  $('lBar').style.width = '100%'; $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 750); tip(t('tipMap'));
}).catch(e => { console.error(e); $('lText').textContent = 'The map could not be built in this browser. Please reload the page.'; });

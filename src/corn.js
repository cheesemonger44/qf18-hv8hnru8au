// The standing corn, near the camera (the summer map only: docs/country-notes.md).
//
// On 1 July the corn was standing and ripening, the harvest still a few weeks off: "the yellow corn fields
// and the red of poppy patches" (Linfoot, 58th Field Ambulance, 7 July 1916, near Albert); "the crops are
// ripening now" (Richards, 1st Field Ambulance A.I.F., late July 1916). Further off the ground shader paints
// each strip its crop (src/landscape.js, fieldColour); within about 65 m of the camera the corn stands up
// in three dimensions: wheat turning gold, barley riper and nodding, oats still green, poppies and
// cornflowers among them, thickest along the edges. The gusts that run over the painted fields run over this
// corn too, in step (the same noise, moved by the same wind: src/wind.js).
//
// Drawn as clumps: two crossed cards, each a dozen stalks with their ears and leaves drawn into a texture
// made here, about five clumps to the square metre near the camera, fewer and wider further off, in 16 m
// cells built as the camera comes near and dropped as it leaves.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { FIELD, CORN_R } from './landscape.js';
import { H } from './ground.js';
import { inWorks, ruinAt } from './front.js';
import { harassAt } from './harass.js';
import { nearRoad } from './roadplan.js';
import { nearFootpath } from './footpaths.js';
import { nearOldLine } from './oldline.js';
import { onEmplacement } from './emplacements.js';
import { windUniforms } from './wind.js';
import { mulberry, sstep } from './util.js';

const CS = 16;                   // (m) the cells
const STEP = 0.43;               // (m) the clumps' spacing near the camera
const TW = 128, TH = 320, NT = 4;   // the texture: four tiles (wheat, barley, oats, corn with flowers)
// the crops' heights (m), from the ground to the top of the ears: ASSUMED (the old long-strawed varieties)
const CROP_H = [[1.05, 1.3], [0.82, 1.0], [0.95, 1.18]];

// the same noise as the ground shader's (hash12 in src/front.js), for where the poppies grow thickest
const fr = (v) => v - Math.floor(v);
function hash12(x, y) {
  let a = fr(x * 0.1031), b = fr(y * 0.1031), c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return fr((a + b) * c);
}
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash12(ix, iy), b = hash12(ix + 1, iy), c = hash12(ix, iy + 1), d = hash12(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// ---------- the texture: stalks, leaves and ears, drawn ----------
// r: how light; g: how much of it is ear (ripening sooner than the straw and leaves); b: a flower (1 a poppy,
// 0.5 a cornflower). Where nothing is drawn the colour is the tile's average, so that the mipmaps do not
// darken the edges.
function cornTexture() {
  const cv = document.createElement('canvas');
  cv.width = TW * NT; cv.height = TH;
  const g = cv.getContext('2d');
  const rand = mulberry(1916 * 7 + 3);
  const col = (lum, ear = 0, fl = 0) => `rgb(${Math.round(lum * 255)},${Math.round(ear * 255)},${Math.round(fl * 255)})`;
  const stroke = (pts, w, c) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
    g.moveTo(pts[0], pts[1]);
    if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]);
    g.stroke();
  };
  // a leaf: from the stalk, out and up, curving over, narrowing to its tip
  const leaf = (x, y, side, len, lum, ear) => {
    const mx = x + side * len * 0.45, my = y - len * 0.55, tx = x + side * len * (0.75 + rand() * 0.3), ty = y - len * (0.2 + rand() * 0.5);
    g.fillStyle = col(lum, ear);
    g.beginPath(); g.moveTo(x, y - 2);
    g.quadraticCurveTo(mx, my - 2.2, tx, ty);
    g.quadraticCurveTo(mx, my + 2.2, x, y + 2);
    g.fill();
  };
  // a stalk from the ground to (tx, ty), bending a little; its leaves; it returns the direction at the top
  const stalk = (x0, tx, ty, lum, leaves, ear = 0) => {
    const cx = (x0 + tx) / 2 + (rand() - 0.5) * 8, cy = (TH + ty) / 2;
    stroke([x0, TH + 2, cx, cy, tx, ty], 1.9, col(lum, ear));
    for (let k = 0; k < leaves; k++) {
      const t = 0.15 + rand() * 0.45, y = TH + (ty - TH) * t, x = x0 + (tx - x0) * t;
      leaf(x, y, rand() < 0.5 ? -1 : 1, 26 + rand() * 30, lum * (0.72 + rand() * 0.15), 0.15 + rand() * 0.2);
    }
    const dx = tx - cx, dy = ty - cy, l = Math.hypot(dx, dy);
    return [dx / l, dy / l];
  };
  // a wheat ear: spikelets set alternately up the rachis; some with short awns
  const wheatEar = (x, y, d, len, bearded) => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), px = x + d[0] * len * t, py = y + d[1] * len * t, s = i % 2 ? 1 : -1;
      g.fillStyle = col(0.82 + rand() * 0.14, 1);
      g.beginPath(); g.ellipse(px - d[1] * s * 1.1, py + d[0] * s * 1.1, 2.6, 1.8, Math.atan2(d[1], d[0]), 0, 7); g.fill();
      if (bearded) stroke([px, py, px + d[0] * 14 + s * 3, py + d[1] * 14], 0.7, col(0.9, 1));
    }
  };
  // a barley ear, nodding: the ear bent over from the top of the straw, long awns trailing from it
  const barleyEar = (x, y, side) => {
    let px = x, py = y, ang = -Math.PI / 2 + side * (0.6 + rand() * 0.5);
    for (let i = 0; i < 10; i++) {
      ang += side * 0.16;
      px += Math.cos(ang) * 2.6; py += Math.sin(ang) * 2.6;
      g.fillStyle = col(0.86 + rand() * 0.1, 1);
      g.beginPath(); g.ellipse(px, py, 2.2, 3.2, ang, 0, 7); g.fill();
      for (const s of [-1, 1]) stroke([px, py, px + Math.cos(ang - s * 0.25) * 30, py + Math.sin(ang - s * 0.25) * 30 - 4], 0.6, col(0.92, 1));
    }
  };
  // an oat panicle: whorls of fine branches up the top of the stalk, the spikelets hanging from them
  const oatHead = (x, y, d) => {
    for (let i = 0; i < 6; i++) {
      const t = i / 6, bx = x - d[0] * 60 * t, by = y - d[1] * 60 * t + 6;
      for (const s of [-1, 1]) {
        if (rand() < 0.2) continue;
        const ex = bx + s * (10 + rand() * 12) * (1 - t * 0.5), ey = by + 3 + rand() * 6;
        stroke([bx, by, ex, ey - 4], 0.8, col(0.7, 0.8));
        g.fillStyle = col(0.82 + rand() * 0.12, 1);
        g.beginPath(); g.ellipse(ex, ey + 4, 2.1, 5, s * 0.25, 0, 7); g.fill();
      }
    }
  };
  const tile = (k, fn) => { g.save(); g.translate(k * TW, 0); g.beginPath(); g.rect(0, 0, TW, TH); g.clip(); fn(); g.restore(); };
  // the crops' straw is drawn darker at the back of each tile, so that they do not all stand in one plane
  const crop = (kind) => {
    for (let i = 0; i < 17; i++) {
      const x0 = 8 + rand() * (TW - 16), lean = (rand() - 0.5) * 22, ty = 16 + rand() * 34 + (kind === 1 ? 26 : 0);
      const lum = 0.5 + rand() * 0.22;
      const d = stalk(x0, x0 + lean, ty + (kind === 0 ? 30 : 0), lum, kind === 2 ? 2 : 3);
      if (kind === 0) wheatEar(x0 + lean, ty + 30, [-d[0], -d[1]], 30 + rand() * 6, rand() < 0.3);
      else if (kind === 1) barleyEar(x0 + lean, ty, rand() < 0.5 ? -1 : 1);
      else oatHead(x0 + lean, ty + 60, [-d[0], -d[1]]);
    }
  };
  tile(0, () => crop(0));
  tile(1, () => crop(1));
  tile(2, () => crop(2));
  // the wheat with flowers in it: poppies on their hairy stalks, most lower than the ears, and cornflowers
  tile(3, () => {
    for (let i = 0; i < 8; i++) {
      const x0 = 8 + rand() * (TW - 16), lean = (rand() - 0.5) * 20, ty = 20 + rand() * 30;
      const d = stalk(x0, x0 + lean, ty + 30, 0.5 + rand() * 0.2, 2);
      wheatEar(x0 + lean, ty + 30, [-d[0], -d[1]], 30, false);
    }
    for (let i = 0; i < 6; i++) {
      const poppy = i < 4, x0 = 10 + rand() * (TW - 20), x = x0 + (rand() - 0.5) * 16, y = (poppy ? 70 : 90) + rand() * 120;
      stroke([x0, TH + 2, (x0 + x) / 2 + (rand() - 0.5) * 10, (TH + y) / 2, x, y], 1.3, col(0.42));
      if (rand() < 0.5) leaf(x0 + (x - x0) * 0.2, TH - 30 - rand() * 40, rand() < 0.5 ? -1 : 1, 18, 0.4, 0);
      if (poppy) {
        // four petals, cupped, and the dark centre
        g.fillStyle = col(0.85, 0, 1);
        for (let p = 0; p < 4; p++) { const a = p * 1.57 + rand() * 0.4; g.beginPath(); g.ellipse(x + Math.cos(a) * 5, y - 3 + Math.sin(a) * 3, 7.5, 5.5, a, 0, 7); g.fill(); }
        g.fillStyle = col(0.12, 0, 1); g.beginPath(); g.arc(x, y - 3, 2.4, 0, 7); g.fill();
        if (rand() < 0.6) { g.fillStyle = col(0.42); g.beginPath(); g.ellipse(x + 9, y + 18, 2.4, 4, 0.4, 0, 7); g.fill(); }   // (a bud, hanging)
      } else {
        // a cornflower: a ragged ring of florets
        g.fillStyle = col(0.8, 0, 0.5);
        for (let p = 0; p < 9; p++) { const a = p * 0.7; g.beginPath(); g.ellipse(x + Math.cos(a) * 3.6, y + Math.sin(a) * 2.6, 2.4, 1.6, a, 0, 7); g.fill(); }
      }
    }
  });
  // the colour where nothing is drawn: each tile's average, at no opacity
  const img = g.getImageData(0, 0, cv.width, TH), d = img.data;
  for (let k = 0; k < NT; k++) {
    let r = 0, gg = 0, b = 0, n = 0;
    for (let y = 0; y < TH; y++) for (let x = k * TW; x < (k + 1) * TW; x++) { const i = (y * cv.width + x) * 4; if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } }
    for (let y = 0; y < TH; y++) for (let x = k * TW; x < (k + 1) * TW; x++) {
      const i = (y * cv.width + x) * 4;
      if (d[i + 3] === 0) { d[i] = r / n; d[i + 1] = gg / n; d[i + 2] = b / n; }
    }
  }
  const tex = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), cv.width, TH, THREE.RGBAFormat);
  tex.flipY = true;   // (the canvas runs top down)
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// one clump: two cards crossed, each in three rows up its height so that it can bend
function clumpGeometry() {
  const pos = [], uv = [], idx = [], SEG = 3;
  for (let c = 0; c < 2; c++) {
    const a = c * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a), base = pos.length / 3;
    for (let j = 0; j <= SEG; j++) for (let i = 0; i < 2; i++) {
      const s = i - 0.5, h = j / SEG;
      pos.push(dx * s, h, dz * s); uv.push(i, h);
    }
    for (let j = 0; j < SEG; j++) { const r = base + j * 2; idx.push(r, r + 1, r + 2, r + 1, r + 3, r + 2); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

// fields: buildFields() (src/landscape.js); env: for the grass's sun uniforms (src/environment.js)
export function buildCorn(scene, fields, env) {
  const on = !!MAP.summer && !MAP.dry;
  if (!on) return { update() {}, cells: new Map() };
  const tex = cornTexture();
  const base = clumpGeometry();
  const gu = env.grass.material.userData;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windUniforms, { uCornTex: { value: tex }, uSunView: gu.uSunView, uGlow: gu.uGlow });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aOff;   // x, ground height, z, turn
        attribute vec4 aPar;   // height, crop (0 wheat, 1 barley, 2 oats, 3 with flowers), ripeness, pick
        uniform vec2 uWindDir; uniform float uWindStr; uniform float uGustPhase; uniform float uWindTime;
        varying vec2 vCUv; varying float vH; varying vec3 vTint; varying vec3 vEarTint; varying float vGust; varying float vFar;
        float cHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        float cNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(cHash(i), cHash(i + vec2(1.0, 0.0)), f.x), mix(cHash(i + vec2(0.0, 1.0)), cHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <beginnormal_vertex>', `
        // (lit as a field is, mostly from above, the cards' own facing only a little)
        float ct = cos(aOff.w), st = sin(aOff.w);
        vec3 objectNormal = normalize(vec3(0.0, 1.0, 0.0) + 0.3 * vec3(-st, 0.0, ct));`)
      .replace('#include <begin_vertex>', `
        vec3 root = vec3(aOff.x, aOff.y, aOff.z);
        float camD = distance(cameraPosition, root);
        // fewer clumps further off, each wider, so that the crop stays as thick to the eye; none beyond the edge
        float keep = mix(1.0, 0.22, smoothstep(14.0, 44.0, camD)) * (1.0 - smoothstep(${(CORN_R - 14).toFixed(1)}, ${CORN_R.toFixed(1)}, camD));
        float alive = step(aPar.w, keep);
        float h = position.y;
        float wide = 0.5 * mix(1.0, 1.9, smoothstep(14.0, 44.0, camD));
        vec3 p = vec3(position.x * wide, h * aPar.x, position.z * wide);
        p.xz = vec2(ct * p.x - st * p.z, st * p.x + ct * p.z);
        // the wind: the gusts running over the field (as the ground shader's, in src/landscape.js), and each
        // ear nodding on its own
        vec2 wd = normalize(uWindDir + vec2(1e-4)), wq = vec2(dot(root.xz, wd), dot(root.xz, vec2(-wd.y, wd.x)));
        float run = uGustPhase * 3.6, ws = clamp(uWindStr, 0.15, 2.2);
        float g1 = cNoise(vec2((wq.x - run) / 11.0, wq.y / 30.0)), g2 = cNoise(vec2((wq.x - run * 1.2) / 4.0, wq.y / 9.0) + 5.0);
        float gw = (g1 * 0.7 + g2 * 0.3 - 0.5) * ws;
        float nod = sin(uWindTime * 2.3 + root.x * 1.7 + root.z * 1.3 + aPar.w * 40.0);
        float bend = (0.12 * ws + gw * 0.55 + nod * 0.035 * (0.4 + 0.6 * ws)) * h * h * aPar.x;
        p.xz += wd * bend;
        p.y -= bend * bend * 0.45 / max(aPar.x, 0.1);
        vec3 transformed = root + p * alive;
        vGust = gw; vH = h; vFar = smoothstep(8.0, 40.0, camD);
        vCUv = vec2((aPar.y + uv.x) / ${NT.toFixed(1)}, uv.y);
        // the crop's colours, straw and leaf, and ear, as the ground's for the same strip (src/landscape.js)
        int crop = int(aPar.y + 0.5); float rp = aPar.z;
        if (crop == 1) { vEarTint = mix(vec3(0.2, 0.18, 0.085), vec3(0.25, 0.205, 0.095), rp); vTint = mix(vec3(0.13, 0.135, 0.055), vec3(0.2, 0.175, 0.08), rp); }
        else if (crop == 2) { vEarTint = mix(vec3(0.09, 0.11, 0.058), vec3(0.13, 0.135, 0.066), rp); vTint = vec3(0.065, 0.09, 0.04); }
        else { vEarTint = mix(vec3(0.12, 0.125, 0.04), vec3(0.22, 0.175, 0.06), 0.3 + 0.7 * rp); vTint = mix(vec3(0.075, 0.095, 0.03), vec3(0.18, 0.15, 0.055), 0.1 + 0.7 * rp); }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uCornTex; uniform vec3 uSunView; uniform float uGlow;
        varying vec2 vCUv; varying float vH; varying vec3 vTint; varying vec3 vEarTint; varying float vGust; varying float vFar;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        normal = normalize(normalize(vNormal) + uSunView * 0.5);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 tx = texture2D(uCornTex, vCUv);
        // (the mipmaps average the thin straws away: their cover is raised with the level, so they stay)
        vec2 ts = vCUv * vec2(${(TW * NT).toFixed(1)}, ${TH.toFixed(1)});
        float lod = max(0.0, 0.5 * log2(max(dot(dFdx(ts), dFdx(ts)), dot(dFdy(ts), dFdy(ts)))));
        if (tx.a * (1.0 + 0.45 * lod) < 0.5) discard;
        vec3 c = mix(vTint, vEarTint, tx.g) * (0.4 + 0.8 * tx.r);
        if (tx.b > 0.75) c = mix(vec3(0.6, 0.025, 0.015), vec3(0.03, 0.02, 0.02), step(tx.r, 0.3));   // a poppy, its dark heart
        else if (tx.b > 0.3) c = vec3(0.06, 0.1, 0.42);   // a cornflower
        // deeper in the crop, darker: the straw low down is in the shade of the ears above
        c *= mix(0.35, 1.0, smoothstep(0.05, 0.75, vH));
        // (where a gust bows the ears they show their paler side, as the painted fields further off)
        c *= 1.0 + vGust * 0.28;
        diffuseColor.rgb *= c;
        // the ears glowing when looked at towards the sun
        float back = pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0);
        totalEmissiveRadiance += c * vec3(1.5, 1.35, 0.85) * back * smoothstep(0.5, 1.0, vH) * (0.6 + tx.g) * (1.0 - 0.5 * vFar) * uGlow;`);
  };

  const cells = new Map();   // key → { mesh, n, cx, cz } or { empty: true }
  const camC = new THREE.Vector2(Infinity, Infinity);
  const queue = [];
  const R = CORN_R + CS;

  // the clumps of one cell, in a random order (so that drawing fewer of them thins them evenly)
  const build = (ci, cj) => {
    const x0 = ci * CS, z0 = cj * CS;
    // most cells have no corn in them at all: looked at coarsely first
    let any = false;
    for (let a = 0; a <= 4 && !any; a++) for (let b = 0; b <= 4 && !any; b++) if (fields.typeAt(x0 + a * CS / 4, z0 + b * CS / 4) === FIELD.STUBBLE) any = true;
    if (!any) return { empty: true };
    const rand = mulberry((ci * 73856093) ^ (cj * 19349663) ^ 1916);
    const off = [], par = [];
    const nx = Math.round(CS / STEP);
    for (let a = 0; a < nx; a++) for (let b = 0; b < nx; b++) {
      const x = x0 + (a + 0.15 + rand() * 0.7) * STEP, z = z0 + (b + 0.15 + rand() * 0.7) * STEP;
      const pick = rand(), turn = rand() * 6.283, hr = rand(), fl = rand();
      const F = fields.info(x, z);
      if (F.t !== FIELD.STUBBLE || F.head < 3.0 || F.edge < 0.3) continue;
      if (F.edge < 0.9 && rand() < 0.6) continue;   // (thin at the edge of the strip)
      const ru = ruinAt(x, z);
      if (ru > 0.12 && rand() < ru * 3) continue;
      const hv = harassAt(x, z); if (hv > 0.08 && rand() < hv * 2.5) continue;   // (flattened where shells have fallen: src/harass.js)
      if (inWorks(x, z) || nearRoad(x, z) < 1.2 || nearFootpath(x, z) < 0.9 || nearOldLine(x, z) < 10 || onEmplacement(x, z)) continue;
      const crop = F.g2 < 0.58 ? 0 : F.g2 < 0.78 ? 1 : 2, ripe = F.g3;
      // poppies and cornflowers: as the ground shader's (src/landscape.js), thickest at the edges and in patches
      const patchy = sstep(0.55, 0.85, vnoise(x / 38 + F.g * 9, z / 38 + F.g * 9)) * (hash12(F.g * 7.7, 2.2) >= 0.35 ? 1 : 0);
      const pd = 0.012 + 0.3 * patchy + 0.12 * (1 - sstep(0.5, 3.0, F.edge));
      const kind = fl < pd * 0.45 ? 3 : crop;
      const [h0, h1] = CROP_H[crop];
      const h = (h0 + (h1 - h0) * hr) * (F.edge < 1.2 ? 0.88 : 1);
      off.push(x, H(x, z), z, turn);
      par.push(h, kind, ripe, pick);
    }
    const n = off.length / 4;
    if (!n) return { empty: true };
    // (sorted by pick, so that the first so many are an even thinning of the whole cell)
    const order = [...Array(n).keys()].sort((i, j) => par[i * 4 + 3] - par[j * 4 + 3]);
    const O = new Float32Array(n * 4), P = new Float32Array(n * 4);
    order.forEach((s, d) => { O.set(off.slice(s * 4, s * 4 + 4), d * 4); P.set(par.slice(s * 4, s * 4 + 4), d * 4); });
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    for (const k of ['position', 'uv', 'normal']) geo.setAttribute(k, base.attributes[k]);
    geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(O, 4));
    geo.setAttribute('aPar', new THREE.InstancedBufferAttribute(P, 4));
    geo.instanceCount = n;
    const cy = H(x0 + CS / 2, z0 + CS / 2);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + CS / 2, cy + 0.6, z0 + CS / 2), CS * 0.72 + 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    return { mesh, n, cx: x0 + CS / 2, cz: z0 + CS / 2, P };
  };

  return {
    cells,
    update(cam) {
      const gy = H(cam.x, cam.z), high = cam.y - gy > CORN_R * 0.9;
      // the cells wanted: those within reach of the camera (none when it is high above the ground)
      if (!high && camC.distanceTo(new THREE.Vector2(cam.x, cam.z)) > 4) {
        camC.set(cam.x, cam.z);
        const c0 = Math.floor((cam.x - R) / CS), c1 = Math.floor((cam.x + R) / CS);
        const r0 = Math.floor((cam.z - R) / CS), r1 = Math.floor((cam.z + R) / CS);
        queue.length = 0;
        for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) {
          const key = i + ',' + j;
          const d = Math.hypot((i + 0.5) * CS - cam.x, (j + 0.5) * CS - cam.z);
          if (d < CORN_R + CS * 0.75 && !cells.has(key)) queue.push([d, i, j, key]);
        }
        queue.sort((a, b) => b[0] - a[0]);   // (nearest last: popped first)
        // and those left behind dropped
        for (const [key, c] of cells) {
          const [i, j] = key.split(',').map(Number);
          if (Math.hypot((i + 0.5) * CS - cam.x, (j + 0.5) * CS - cam.z) > CORN_R + CS * 2.5) {
            if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
            cells.delete(key);
          }
        }
      }
      // a few cells built each frame, the nearest first
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 6) {
        const [, i, j, key] = queue.pop();
        if (!cells.has(key)) cells.set(key, build(i, j));
      }
      // each cell draws as many of its clumps as the nearest of it needs (src: keep, in the vertex shader)
      for (const c of cells.values()) {
        if (!c.mesh) continue;
        c.mesh.visible = !high;
        if (high) continue;
        const d = Math.max(0, Math.hypot(c.cx - cam.x, c.cz - cam.z) - CS * 0.71);
        const keep = (1 - (1 - 0.22) * sstep(14, 44, d)) * (1 - sstep(CORN_R - 14, CORN_R, d));
        c.mesh.geometry.instanceCount = Math.min(c.n, Math.ceil(c.n * keep * 1.02) + 4);
        c.mesh.visible = keep > 0;
      }
    },
  };
}

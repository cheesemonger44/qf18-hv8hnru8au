// Procedural textures and the shared material library.
// Everything is generated on canvases at start-up so the project has no asset files.
import * as THREE from 'three';

// ---------- tileable value noise ----------
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function vnoise(x, y, period, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const x0 = ((xi % period) + period) % period, y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
  const a = hash(x0, y0, seed), b = hash(x1, y0, seed), c = hash(x0, y1, seed), d = hash(x1, y1, seed);
  const u = smooth(xf), v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, period, octaves = 5, seed = 1) {
  let sum = 0, amp = 0.5, norm = 0, f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise(x * f, y * f, period * f, seed + i * 17);
    norm += amp; amp *= 0.5; f *= 2;
  }
  return sum / norm;
}

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}
function toTex(c, { srgb = true, repeat = 1, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

// Generic pixel painter: fn(u, v) -> [r, g, b] (0..255)
function paint(size, fn) {
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 255] = fn(x / size, y / size, x, y);
      const i = (y * size + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
const clamp255 = (v) => Math.max(0, Math.min(255, v));

// ---------- specific textures ----------

// Gun paint: service-dress grey-green with mottling, chips showing primer/steel, and grime.
// mottle: strength of the broad colour variation and dirt; chips: how much chipped paint (0–1)
function paintedMetal(base, size = 512, seed = 3, { mottle = 1, chips = 1 } = {}) {
  const chipAt = 0.72 + (1 - chips) * 0.12;
  const color = paint(size, (u, v) => {
    const n = fbm(u * 8, v * 8, 8, 5, seed);
    const m = fbm(u * 32, v * 32, 32, 3, seed + 9);
    const chip = fbm(u * 24, v * 24, 24, 4, seed + 31);
    let k = 0.86 + (n - 0.5) * 0.28 * mottle + (m - 0.5) * 0.1;
    let r = base[0] * k, g = base[1] * k, b = base[2] * k;
    if (chip > chipAt) { // chipped to bare/dark metal
      const t = Math.min(1, (chip - chipAt) * 9);
      r = r * (1 - t) + 58 * t; g = g * (1 - t) + 56 * t; b = b * (1 - t) + 52 * t;
    }
    const dirt = fbm(u * 4, v * 4, 4, 4, seed + 50);
    if (dirt > 0.55) { const t = (dirt - 0.55) * 0.9 * mottle; r -= 30 * t; g -= 28 * t; b -= 30 * t; }
    return [clamp255(r), clamp255(g), clamp255(b)];
  });
  const rough = paint(size, (u, v) => {
    const n = fbm(u * 16, v * 16, 16, 4, seed + 4);
    const chip = fbm(u * 24, v * 24, 24, 4, seed + 31);
    let r = 150 + (n - 0.5) * 90;
    if (chip > 0.72) r -= 70; // bare steel is a touch shinier
    return [clamp255(r), clamp255(r), clamp255(r)];
  });
  return { map: toTex(color), roughnessMap: toTex(rough, { srgb: false }) };
}

function brushedMetal(base, size = 256, seed = 7) {
  const color = paint(size, (u, v) => {
    const streak = fbm(u * 2, v * 64, 2, 3, seed);
    const n = fbm(u * 8, v * 8, 8, 4, seed + 5);
    const k = 0.85 + (streak - 0.5) * 0.25 + (n - 0.5) * 0.2;
    return [clamp255(base[0] * k), clamp255(base[1] * k), clamp255(base[2] * k)];
  });
  const rough = paint(size, (u, v) => {
    const n = fbm(u * 6, v * 6, 6, 4, seed + 2);
    const r = 70 + n * 90;
    return [r, r, r];
  });
  return { map: toTex(color), roughnessMap: toTex(rough, { srgb: false }) };
}

function woodGrain(base, size = 512, seed = 11) {
  const color = paint(size, (u, v) => {
    const warp = fbm(u * 4, v * 4, 4, 3, seed) * 3.0;
    const g = Math.sin((u * 40 + warp) * Math.PI);
    const n = fbm(u * 16, v * 2, 16, 4, seed + 3);
    const k = 0.78 + g * 0.08 + (n - 0.5) * 0.3;
    return [clamp255(base[0] * k), clamp255(base[1] * k), clamp255(base[2] * k)];
  });
  return { map: toTex(color) };
}

// Paint worn over wood (wheels, handspike).
function paintedWood(paintC, woodC, size = 512, seed = 13) {
  const color = paint(size, (u, v) => {
    const warp = fbm(u * 4, v * 4, 4, 3, seed) * 3.0;
    const g = Math.sin((u * 46 + warp) * Math.PI);
    const n = fbm(u * 10, v * 10, 10, 4, seed + 3);
    const wear = fbm(u * 18, v * 3, 18, 4, seed + 21);
    let k = 0.85 + (n - 0.5) * 0.25 + g * 0.04;
    let r = paintC[0] * k, gg = paintC[1] * k, b = paintC[2] * k;
    if (wear > 0.68) {
      const t = Math.min(1, (wear - 0.68) * 7);
      const wk = 0.8 + g * 0.12;
      r = r * (1 - t) + woodC[0] * wk * t; gg = gg * (1 - t) + woodC[1] * wk * t; b = b * (1 - t) + woodC[2] * wk * t;
    }
    return [clamp255(r), clamp255(gg), clamp255(b)];
  });
  const rough = paint(size, (u, v) => {
    const n = fbm(u * 12, v * 12, 12, 3, seed + 8);
    const r = 170 + n * 70;
    return [r, r, r];
  });
  return { map: toTex(color), roughnessMap: toTex(rough, { srgb: false }) };
}

// Rifling: dark bore with lands and grooves (18 grooves on the 18-pr) twisting along the length.
function rifling(size = 256) {
  const c = paint(size, (u, v) => {
    const s = (u * 18 + v * 1.3) % 1;
    const land = s < 0.4 ? 1 : 0;
    const n = fbm(u * 20, v * 20, 20, 3, 77);
    const k = 18 + land * 22 + n * 18;
    return [k, k * 0.98, k * 0.95];
  });
  return toTex(c);
}

function screwThread(size = 128) {
  const c = paint(size, (u, v) => {
    const s = (v * 16) % 1;
    const k = 60 + Math.abs(s - 0.5) * 140;
    return [k, k * 0.97, k * 0.92];
  });
  return toTex(c);
}

// Grassy soil for the ground plane.
function groundTexture(size = 1024) {
  const c = paint(size, (u, v) => {
    const n = fbm(u * 6, v * 6, 6, 6, 21);
    const m = fbm(u * 40, v * 40, 40, 3, 22);
    const soil = fbm(u * 10, v * 10, 10, 5, 23);
    let r = 70 + (n - 0.5) * 50 + (m - 0.5) * 30;
    let g = 92 + (n - 0.5) * 60 + (m - 0.5) * 36;
    let b = 40 + (n - 0.5) * 20;
    if (soil > 0.66) { const t = Math.min(1, (soil - 0.66) * 4); r += 22 * t; g += 2 * t; b += 10 * t; }
    return [clamp255(r), clamp255(g), clamp255(b)];
  });
  return toTex(c, { repeat: 1 });
}

// Large-scale tonal variation for the ground (sampled in world space).
function macroTexture(size = 256) {
  const c = paint(size, (u, v) => {
    const n = fbm(u * 5, v * 5, 5, 5, 41);
    const k = 255 * n;
    return [k, k, k];
  });
  return toTex(c, { srgb: false });
}

// Trampled earth patch with soft alpha edge.
function trampleTexture(size = 512) {
  const c = paint(size, (u, v) => {
    const dx = u - 0.5, dy = v - 0.5;
    const d = Math.sqrt(dx * dx + dy * dy) * 2;
    const n = fbm(u * 6, v * 6, 6, 5, 61);
    const mud = fbm(u * 24, v * 24, 24, 4, 62);
    let a = 1 - smooth(Math.min(1, Math.max(0, (d - 0.35 + (n - 0.5) * 0.5) / 0.55)));
    a *= (0.4 + mud * 0.5) * 0.85;
    const r = 52 + mud * 26, g = 46 + mud * 20, b = 30 + mud * 12;
    return [clamp255(r), clamp255(g), clamp255(b), clamp255(a * 255)];
  });
  return toTex(c);
}

// Smoke and dust puffs: four different billows in a 2 × 2 atlas (each particle keeps one). Each is a
// cauliflower of rounded lobes round a core, its edges eaten away by noise; alpha carries the shape, red
// the density within it (darker in the folds between the lobes), which the particle shader lights.
function smokeTexture(size = 256) {
  const half = size / 2;
  const lobes = [];
  for (let k = 0; k < 4; k++) {
    let sd = 101 + k * 37;
    const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const L = [{ x: 0.5, y: 0.52, r: 0.27 }];
    for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = 0.12 + r() * 0.1; L.push({ x: 0.5 + Math.cos(a) * d, y: 0.5 + Math.sin(a) * d * 0.85 - 0.03, r: 0.1 + r() * 0.09 }); }
    lobes.push(L);
  }
  const c = paint(size, (U, V) => {
    const k = (U >= 0.5 ? 1 : 0) + (V >= 0.5 ? 2 : 0), u = (U * 2) % 1, v = (V * 2) % 1;
    let f = 0, fold = 1;
    for (const b of lobes[k]) {
      const d = Math.hypot(u - b.x, v - b.y) / b.r;
      const g = Math.max(0, 1 - d);
      f = Math.max(f, g);
      fold = Math.min(fold, Math.abs(d - 1) + 0.15 * d);   // (near a lobe's edge, inside another: a fold)
    }
    const n = fbm(u * 6 + k * 3, v * 6, 64, 5, 91 + k), n2 = fbm(u * 14, v * 14 + k, 64, 3, 7 + k);
    const edge = Math.hypot(u - 0.5, v - 0.5) * 2;
    let a = smooth(Math.min(1, Math.max(0, f * 1.9 + (n - 0.5) * 0.8 - 0.1))) * (1 - smooth(Math.min(1, Math.max(0, (edge - 0.82) / 0.18))));
    const dens = Math.min(1, Math.max(0.3, 0.75 + (n2 - 0.5) * 0.5 - (1 - Math.min(1, fold * 3)) * 0.25 + f * 0.2));
    return [dens * 255, dens * 255, dens * 255, clamp255(Math.pow(a, 1.2) * 255)];
  });
  return toTex(c, { aniso: 1 });
}

function flashTexture(size = 128) {
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.18, 'rgba(255,220,140,0.95)');
  g.addColorStop(0.45, 'rgba(255,140,40,0.45)');
  g.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return toTex(c, { aniso: 1 });
}

function crateWood(size = 256) {
  return woodGrain([150, 118, 78], size, 17);
}

function stencilText(lines, w = 256, h = 128, bg = null) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = 'rgba(20,18,14,0.82)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    ctx.font = `bold ${l.size || 26}px "Courier New", monospace`;
    ctx.fillText(l.text, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (l.size || 26) * 1.25);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- material library ----------
// A faint sheen where the painted surface turns away from you, as worn, handled paint has: it picks out
// the edges and rounded forms of the gun against each other, which flat paint in the shadow of the pit loses.
const sheen = (mat) => {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float f = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        outgoingLight += diffuseColor.rgb * (0.10 + 0.9 * totalEmissiveRadiance) * pow(f, 2.5) * 0.9; }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'paint-sheen';
  return mat;
};

export function buildMaterials() {
  const GUN = [86, 92, 68];      // grey-green service colour
  const gunPaint = paintedMetal(GUN, 512, 3);
  const gunPaint2 = paintedMetal([88, 92, 72], 512, 8);
  const steel = brushedMetal([150, 150, 148]);
  const brassT = brushedMetal([200, 160, 82], 256, 19);
  const wheelWood = paintedWood([92, 96, 74], [140, 104, 64], 512, 13);
  const crate = crateWood();

  const m = {};
  m.paint = sheen(new THREE.MeshStandardMaterial({ ...gunPaint, color: 0xffffff, metalness: 0.12, roughness: 0.84, envMapIntensity: 0.7 }));
  m.paintB = sheen(new THREE.MeshStandardMaterial({ ...gunPaint2, color: 0xffffff, metalness: 0.15, roughness: 0.82, envMapIntensity: 0.7 }));
  m.paintDS = sheen(m.paint.clone()); m.paintDS.side = THREE.DoubleSide;
  // Flat sheet steel (shields): the broad blotches and patchy roughness of the general paint read as
  // dents and waves across a large flat plate, so plates get an even finish with fine wear only.
  const plateP = paintedMetal(GUN, 512, 21, { mottle: 0.25, chips: 0.45 });
  plateP.map.repeat.set(1.6, 1.6);
  m.plate = sheen(new THREE.MeshStandardMaterial({ map: plateP.map, color: 0xffffff, metalness: 0.12, roughness: 0.78, envMapIntensity: 0.65 }));
  m.wheel = new THREE.MeshStandardMaterial({ ...wheelWood, color: 0xffffff, metalness: 0.0, roughness: 1, envMapIntensity: 0.6 });
  // (bright machined steel: the working surfaces, screws and pins, kept oiled; brushed, so the highlights streak)
  m.steel = new THREE.MeshStandardMaterial({ ...steel, color: 0xa8a59e, metalness: 0.92, roughness: 0.62, envMapIntensity: 1.0 });
  m.darkSteel = new THREE.MeshStandardMaterial({ color: 0x2b2b2a, metalness: 0.85, roughness: 0.45, envMapIntensity: 0.9 });
  m.tyre = new THREE.MeshStandardMaterial({ color: 0x55534d, metalness: 0.85, roughness: 0.58, roughnessMap: steel.roughnessMap, envMapIntensity: 0.8 });   // (worn bright where it meets the ground)
  m.brass = new THREE.MeshStandardMaterial({ ...brassT, color: 0xffffff, metalness: 1.0, roughness: 0.5, envMapIntensity: 1.25 });
  m.brassDark = new THREE.MeshStandardMaterial({ map: brassT.map, color: 0x8a6a40, metalness: 1.0, roughness: 0.55 });
  m.copper = new THREE.MeshStandardMaterial({ color: 0xb06a3c, metalness: 1.0, roughness: 0.35 });
  m.bronze = new THREE.MeshStandardMaterial({ map: brassT.map, color: 0xa88a5a, metalness: 1.0, roughness: 0.5 });
  m.bore = new THREE.MeshStandardMaterial({ map: rifling(), color: 0xffffff, metalness: 0.9, roughness: 0.5, side: THREE.BackSide });
  m.thread = new THREE.MeshStandardMaterial({ map: screwThread(), color: 0xc8c4bc, metalness: 0.95, roughness: 0.32 });
  m.leather = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.7, metalness: 0 });
  m.crate = new THREE.MeshStandardMaterial({ ...crate, color: 0xffffff, roughness: 0.9 });
  m.crateDark = new THREE.MeshStandardMaterial({ ...crate, color: 0x9a8a72, roughness: 0.95 });
  m.canvas = new THREE.MeshStandardMaterial({ color: 0x7a7457, roughness: 1, map: paintedMetal([140, 132, 100], 256, 44).map });
  // Shell paint, by the Treatise on Ammunition, 1915 (pp. 236–7, and on shrapnel): lyddite and H.E. yellow; all
  // others black, except the 13- and 18-pr's shrapnel Marks II and III, lead colour; the driving band never
  // painted; every filled shell a red band round the head; H.E. other than lyddite a red band round the body
  // (by 1918 a light green band for amatol and trotyl: Explanatory List of Service Markings, 1918); shrapnel
  // a red nose as well (docs/ground-notes.md, "Shell colours")
  // (the paints' grain from a neutral texture: the gun's olive paint texture under them turned the yellow a
  // dark olive-brown, so that the H.E. shell never looked yellow)
  const shellPaint = paintedMetal([236, 234, 228], 256, 6, { mottle: 0.4, chips: 0 });
  m.shellBody = new THREE.MeshStandardMaterial({ color: 0x7c7d7a, metalness: 0.5, roughness: 0.45, map: shellPaint.map }); // the 18-pr's shrapnel: lead colour
  m.shellBlack = new THREE.MeshStandardMaterial({ color: 0x262523, metalness: 0.35, roughness: 0.5, map: shellPaint.map }); // other shrapnel: black
  m.shellHE = new THREE.MeshStandardMaterial({ color: 0xc29a30, metalness: 0.15, roughness: 0.6, map: shellPaint.map }); // H.E. and lyddite: yellow
  m.redBand = new THREE.MeshStandardMaterial({ color: 0x8e2a1e, roughness: 0.6 });
  // gas (the howitzer's chemical shell): grey, with a green band for a lethal filling and the red ring of a filled shell
  m.shellGas = new THREE.MeshStandardMaterial({ color: 0xc4c5bc, metalness: 0.2, roughness: 0.6, map: paintedMetal([138, 140, 134], 256, 10).map });
  m.greenBand = new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.6 });
  // the French special shell (obus spécial): painted green, with one white band for a non-persistent toxic
  // such as the n° 5's phosgene (the marking notice quoted by guerredesgaz.fr; for 1916 ASSUMED:
  // docs/fr75-notes.md, "Gas shell")
  m.shellGasFr = new THREE.MeshStandardMaterial({ color: 0x55703f, metalness: 0.2, roughness: 0.6, map: shellPaint.map });
  m.whiteBand = new THREE.MeshStandardMaterial({ color: 0xe6e4da, roughness: 0.6 });
  m.ghost = new THREE.MeshStandardMaterial({ color: 0x9aa58a, metalness: 0.2, roughness: 0.6, transparent: true, opacity: 0.18, depthWrite: false });
  m.spring = new THREE.MeshStandardMaterial({ color: 0x8c8a82, metalness: 0.9, roughness: 0.3 });
  m.oil = new THREE.MeshStandardMaterial({ color: 0x6a4a18, metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.55 });
  m.glass = new THREE.MeshPhysicalMaterial({ color: 0x223040, metalness: 0, roughness: 0.05, transmission: 0, clearcoat: 1 });

  const tex = {
    ground: groundTexture(),
    macro: macroTexture(),
    trample: trampleTexture(),
    smoke: smokeTexture(),
    flash: flashTexture(),
    stencil: (lines, w, h, bg) => stencilText(lines, w, h, bg),
  };
  return { m, tex };
}

// French gun paint, made when a French piece is first built: a blue-grey (ASSUMED: no 1916 colour found;
// many 75s were also painted in camouflage patches from 1915)
export function frenchPaint(m) {
  if (m.paint75) return m;
  const FR = [92, 101, 106];
  const a = paintedMetal(FR, 512, 33), b = paintedMetal([94, 101, 104], 512, 38), pl = paintedMetal(FR, 512, 41, { mottle: 0.25, chips: 0.45 });
  pl.map.repeat.set(1.6, 1.6);
  m.paint75 = sheen(new THREE.MeshStandardMaterial({ ...a, color: 0xffffff, metalness: 0.12, roughness: 0.84, envMapIntensity: 0.7 }));
  m.paint75B = sheen(new THREE.MeshStandardMaterial({ ...b, color: 0xffffff, metalness: 0.15, roughness: 0.82, envMapIntensity: 0.7 }));
  m.plate75 = sheen(new THREE.MeshStandardMaterial({ map: pl.map, color: 0xffffff, metalness: 0.12, roughness: 0.78, envMapIntensity: 0.65 }));
  m.wheel75 = new THREE.MeshStandardMaterial({ ...paintedWood(FR, [140, 104, 64], 512, 43), color: 0xffffff, metalness: 0, roughness: 1, envMapIntensity: 0.6 });
  return m;
}
// French artillery camouflage of 1916: irregular patches of ochre, green and brown, each edged with a dark line
// (a Rimailho so painted at Belleville-sur-Meuse, June 1916: a photograph posted by Guy François; and a gun
// beside the Rimailho in the Brussels museum still carries it). The colours and the patches' size ASSUMED from
// those photographs. Over it the same wear as the grey: mottling, dirt, chips to bare metal.
function camo(seed, size = 512, wood = false) {
  const C = [[150, 122, 70], [78, 88, 56], [104, 76, 50], [124, 116, 82]];
  const pick = (u, v) => {
    const a = fbm(u * 3, v * 3, 3, 3, seed), b = fbm(u * 3 + 7.1, v * 3 + 2.3, 3, 3, seed + 5);
    return (a > 0.5 ? 1 : 0) + (b > 0.52 ? 2 : 0);
  };
  const e = 1.6 / size;
  const color = paint(size, (u, v) => {
    const k0 = pick(u, v);
    const edge = pick(u + e, v) !== k0 || pick(u, v + e) !== k0 || pick(u - e, v) !== k0 || pick(u, v - e) !== k0;
    const n = fbm(u * 8, v * 8, 8, 5, seed + 2), m = fbm(u * 32, v * 32, 32, 3, seed + 11);
    const k = 0.86 + (n - 0.5) * 0.26 + (m - 0.5) * 0.1;
    let [r, g, b] = edge ? [34, 32, 28] : C[k0];
    r *= k; g *= k; b *= k;
    const chip = fbm(u * 24, v * 24, 24, 4, seed + 31);
    if (chip > 0.76) { const t = Math.min(1, (chip - 0.76) * 9), bare = wood ? [120, 92, 60] : [58, 56, 52]; r = r * (1 - t) + bare[0] * t; g = g * (1 - t) + bare[1] * t; b = b * (1 - t) + bare[2] * t; }
    const dirt = fbm(u * 4, v * 4, 4, 4, seed + 50);
    if (dirt > 0.55) { const t = (dirt - 0.55) * 0.9; r -= 30 * t; g -= 28 * t; b -= 30 * t; }
    return [clamp255(r), clamp255(g), clamp255(b)];
  });
  const rough = paint(size, (u, v) => { const n = fbm(u * 16, v * 16, 16, 4, seed + 4); const r = (wood ? 175 : 150) + (n - 0.5) * 80; return [clamp255(r), clamp255(r), clamp255(r)]; });
  return { map: toTex(color), roughnessMap: toTex(rough, { srgb: false }) };
}
export function camoPaint(m) {
  if (m.camo) return m;
  frenchPaint(m);
  m.camo = sheen(new THREE.MeshStandardMaterial({ ...camo(61), color: 0xffffff, metalness: 0.12, roughness: 0.84, envMapIntensity: 0.7 }));
  m.camoB = sheen(new THREE.MeshStandardMaterial({ ...camo(67), color: 0xffffff, metalness: 0.14, roughness: 0.82, envMapIntensity: 0.7 }));
  m.camoB.map.repeat.set(0.6, 0.6); m.camoB.map.wrapS = m.camoB.map.wrapT = THREE.RepeatWrapping;
  m.camoWood = new THREE.MeshStandardMaterial({ ...camo(71, 512, true), color: 0xffffff, metalness: 0, roughness: 1, envMapIntensity: 0.6 });
  m.bronze = m.bronze || new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.75, roughness: 0.42 });
  return m;
}

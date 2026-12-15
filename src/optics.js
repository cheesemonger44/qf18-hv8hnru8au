// Sights and the rifled bore, modelled in enough detail to hold up in close-ups and look-through views.
// All parts are built along their own axes; the gun positions them.
import * as THREE from 'three';

// Lathe about the Z axis. pts: [[radius, z], ...]
function latheZ(pts, segs = 48) {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, -z)), segs);
  g.rotateX(-Math.PI / 2);
  g.userData.lathe = true;
  return g;
}
// lathe profiles here run in either direction, so draw them double-sided
const twoSided = new WeakMap();
const ds = (mat) => {
  if (Array.isArray(mat) || mat.side === THREE.DoubleSide) return mat;
  if (!twoSided.has(mat)) { const c = mat.clone(); c.side = THREE.DoubleSide; twoSided.set(mat, c); }
  return twoSided.get(mat);
};
function add(parent, geo, mat, pos, rot, shadow = true) {
  const m = new THREE.Mesh(geo, geo.userData.lathe ? ds(mat) : mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = shadow; m.receiveShadow = true;
  parent.add(m);
  return m;
}
// A lens surface facing -Z (front) or +Z (back), slightly domed.
function lens(radius, dome, facing = -1) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const r = (i / 8) * radius;
    pts.push([r, facing * dome * (1 - (r / radius) ** 2)]);
  }
  if (facing > 0) pts.reverse();
  return latheZ(pts, 40);
}

// ---------------- materials specific to optics ----------------
export function opticMaterials(m) {
  if (m.lens) return m;
  m.lens = new THREE.MeshPhysicalMaterial({
    color: 0x0b1118, metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02,
    iridescence: 0.85, iridescenceIOR: 1.38, iridescenceThicknessRange: [260, 420], envMapIntensity: 1.8,
    side: THREE.DoubleSide,
  });
  m.enamel = new THREE.MeshStandardMaterial({ color: 0x151513, metalness: 0.35, roughness: 0.38, envMapIntensity: 0.9 });
  m.enamelWorn = new THREE.MeshStandardMaterial({ color: 0x23211d, metalness: 0.5, roughness: 0.45, map: m.brass.map, envMapIntensity: 0.9 });
  m.rubber = new THREE.MeshStandardMaterial({ color: 0x121110, metalness: 0, roughness: 0.82, side: THREE.DoubleSide });
  m.innerBlack = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0, roughness: 0.95, side: THREE.DoubleSide });
  m.knurl = new THREE.MeshStandardMaterial({ map: knurlTexture(), color: 0x6e6a60, metalness: 0.9, roughness: 0.42 });
  // a clean, oiled bore: dark steel that only catches light at grazing angles
  m.boreSteel = new THREE.MeshStandardMaterial({ color: 0x777672, metalness: 1, roughness: 0.24, envMapIntensity: 0.32, side: THREE.DoubleSide });
  m.crown = new THREE.MeshStandardMaterial({ color: 0x5c5a56, metalness: 1, roughness: 0.38, envMapIntensity: 0.6, side: THREE.DoubleSide });
  // Spirit-level glass. Plain transparency, not 'transmission': a transmissive material anywhere in view
  // makes three.js draw the whole opaque scene a second time every frame, for a vial a few mm across.
  m.vial = new THREE.MeshPhysicalMaterial({ color: 0xd8e4c8, metalness: 0, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.42, depthWrite: false });
  m.bubble = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x444444, roughness: 0.2 });
  m.deflScale = new THREE.MeshStandardMaterial({ map: degreeScaleTexture(), metalness: 0.75, roughness: 0.32 });
  m.tangentScale = new THREE.MeshStandardMaterial({ map: tangentScaleTexture(), metalness: 0.6, roughness: 0.4 });
  return m;
}

function knurlTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#777'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#222'; x.lineWidth = 2;
  for (let i = -64; i < 128; i += 8) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke();
    x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 1); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function degreeScaleTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#c4a258'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = x.strokeStyle = '#1b1407';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 26px Georgia, serif';
  for (let d = 0; d < 360; d += 2) {
    const u = (d / 360) * c.width;
    const major = d % 10 === 0;
    x.lineWidth = major ? 3 : 1.5;
    x.beginPath(); x.moveTo(u, 0); x.lineTo(u, major ? 40 : 24); x.stroke();
    if (d % 20 === 0) x.fillText(String(d <= 180 ? d : 360 - d), u, 68);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function tangentScaleTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#b9b5a8'; x.fillRect(0, 0, 64, 512);
  x.fillStyle = x.strokeStyle = '#1a1a18';
  x.font = 'bold 22px Georgia, serif'; x.textAlign = 'right'; x.textBaseline = 'middle';
  for (let i = 0; i <= 32; i++) {
    const y = 500 - i * 15;
    x.lineWidth = i % 4 === 0 ? 3 : 1.5;
    x.beginPath(); x.moveTo(0, y); x.lineTo(i % 4 === 0 ? 30 : 16, y); x.stroke();
    if (i % 8 === 0 && i) x.fillText(String(i / 4 * 10), 62, y);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------- telescope (direct laying) ----------------
// Axis along Z, objective at -Z, eye at +Z; total length ~0.39 m, centred on the origin.
export function buildTelescope(m) {
  const g = new THREE.Group();
  // eyecup: flared rubber with a hollow mouth
  add(g, latheZ([[0.0168, 0.172], [0.0215, 0.184], [0.0255, 0.196], [0.026, 0.2], [0.0232, 0.2], [0.0205, 0.191], [0.0172, 0.182], [0.0145, 0.178]], 40), m.rubber, null);
  // eyepiece body, with the eye lens set back inside it
  add(g, latheZ([[0.0145, 0.178], [0.0145, 0.16], [0.012, 0.158], [0.012, 0.1585], [0.0172, 0.16], [0.0176, 0.17], [0.0182, 0.15], [0.0168, 0.13], [0.0168, 0.098]], 40), m.enamel, null);
  add(g, lens(0.012, 0.0015, 1), m.lens, [0, 0, 0.158], null, false);
  add(g, latheZ([[0.0122, 0.1755], [0.0122, 0.158]], 32), m.innerBlack, null, null, false);
  // dioptre ring and focusing sleeve (knurled)
  add(g, new THREE.CylinderGeometry(0.0186, 0.0186, 0.006, 40).rotateX(Math.PI / 2), m.brassDark, [0, 0, 0.1]);
  add(g, new THREE.CylinderGeometry(0.0208, 0.0208, 0.024, 48).rotateX(Math.PI / 2), m.knurl, [0, 0, 0.083]);
  // main tube, blackened brass worn at the edges, with reinforcing bands
  add(g, new THREE.CylinderGeometry(0.0182, 0.0182, 0.19, 40).rotateX(Math.PI / 2), m.enamelWorn, [0, 0, -0.024]);
  for (const z of [0.064, -0.105]) add(g, new THREE.CylinderGeometry(0.0192, 0.0192, 0.006, 40).rotateX(Math.PI / 2), m.brass, [0, 0, z]);
  // objective cell and sunshade (a hollow hood)
  add(g, latheZ([[0.0182, -0.11], [0.0232, -0.114], [0.0236, -0.13], [0.0236, -0.136]], 40), m.enamel, null);
  add(g, latheZ([[0.0236, -0.136], [0.0246, -0.14], [0.0246, -0.188], [0.0252, -0.19], [0.0226, -0.19], [0.0222, -0.186], [0.0222, -0.14]], 48), m.enamel, null);
  add(g, latheZ([[0.0222, -0.186], [0.0222, -0.142]], 40), m.innerBlack, null, null, false);
  add(g, latheZ([[0.0222, -0.142], [0.0205, -0.142]], 40), m.brassDark, null, null, false);      // lens retaining ring
  add(g, lens(0.0205, 0.0022, -1), m.lens, [0, 0, -0.142], null, false);
  // clamp rings and saddle mounts
  for (const z of [-0.07, 0.04]) {
    add(g, new THREE.TorusGeometry(0.0196, 0.0035, 8, 40), m.paintB, [0, 0, z]);
    add(g, new THREE.BoxGeometry(0.014, 0.022, 0.016), m.paintB, [0, -0.026, z]);
    add(g, new THREE.CylinderGeometry(0.003, 0.003, 0.016, 8).rotateZ(Math.PI / 2), m.steel, [0.0085, -0.02, z]);
    add(g, new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 12).rotateZ(Math.PI / 2), m.steel, [0.017, -0.02, z]);
  }
  return g;
}

// ---------------- No. 7 dial sight (indirect laying) ----------------
// Origin at the base; the line of sight runs along -Z at y = 0.10.
export function buildDialSight(m) {
  const g = new THREE.Group();
  // graduated deflection drum on the base, and the worm that turns it
  add(g, new THREE.CylinderGeometry(0.048, 0.05, 0.016, 64), [m.deflScale, m.brass, m.brass], [0, 0.0, 0]);
  add(g, new THREE.CylinderGeometry(0.052, 0.052, 0.006, 64), m.enamel, [0, -0.011, 0]);
  add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.05, 12).rotateZ(Math.PI / 2), m.steel, [0.06, -0.002, 0.03]);
  add(g, new THREE.CylinderGeometry(0.013, 0.013, 0.014, 32).rotateZ(Math.PI / 2), m.knurl, [0.09, -0.002, 0.03]);
  add(g, new THREE.CylinderGeometry(0.01, 0.01, 0.012, 32).rotateZ(Math.PI / 2), m.deflScale, [0.077, -0.002, 0.03]);  // micrometer
  // index for the drum
  add(g, new THREE.BoxGeometry(0.004, 0.012, 0.01), m.steel, [0, 0.004, -0.052]);
  // column
  add(g, latheZ([[0.0, 0.0], [0.026, 0.0], [0.026, 0.008], [0.022, 0.012], [0.021, 0.06], [0.025, 0.064], [0.025, 0.07], [0.0, 0.07]], 40)
    .rotateX(-Math.PI / 2), m.enamel, [0, 0.008, 0]);
  // rotating head: housing with the objective window to the front
  const head = new THREE.Group();
  head.position.set(0, 0.10, 0);
  g.add(head);
  add(head, new THREE.BoxGeometry(0.05, 0.046, 0.05, 1, 1, 1), m.enamel, [0, 0, 0]);
  add(head, new THREE.CylinderGeometry(0.025, 0.025, 0.05, 32, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), m.enamel, [0, 0.023, 0]);
  add(head, new THREE.BoxGeometry(0.038, 0.03, 0.006), m.enamelWorn, [0, 0, -0.026]);                       // window frame
  add(head, new THREE.PlaneGeometry(0.03, 0.022), m.lens, [0, 0, -0.0292], [0.12, Math.PI, 0], false);      // window glass
  add(head, new THREE.BoxGeometry(0.044, 0.006, 0.012), m.enamel, [0, 0.019, -0.031]);                      // hood over the window
  // eyepiece out of the back of the head, angled slightly down, with a rubber cup
  const eye = new THREE.Group();
  eye.position.set(0, -0.004, 0.025);
  eye.rotation.x = 0.18;
  head.add(eye);
  add(eye, latheZ([[0.0135, 0.0], [0.0135, 0.014], [0.0118, 0.018], [0.0118, 0.04], [0.0142, 0.043], [0.0142, 0.05]], 32), m.enamel, null);
  add(eye, new THREE.CylinderGeometry(0.0144, 0.0144, 0.008, 40).rotateX(Math.PI / 2), m.knurl, [0, 0, 0.03]);
  add(eye, latheZ([[0.0142, 0.05], [0.0175, 0.06], [0.0195, 0.068], [0.0172, 0.068], [0.0152, 0.06], [0.0118, 0.055]], 32), m.rubber, null);
  add(eye, lens(0.0104, 0.001, 1), m.lens, [0, 0, 0.052], null, false);
  // spirit level on the side of the head
  add(head, new THREE.BoxGeometry(0.008, 0.012, 0.034), m.brassDark, [-0.029, 0.006, 0]);
  add(head, new THREE.CapsuleGeometry(0.0038, 0.022, 4, 12).rotateX(Math.PI / 2), m.vial, [-0.034, 0.007, 0], null, false);
  add(head, new THREE.SphereGeometry(0.0022, 10, 8).scale(1, 0.7, 1.6), m.bubble, [-0.0345, 0.0095, 0.002], null, false);
  return g;
}

// ---------------- open sights on the rocking bar ----------------
// Foresight: a small bead on a slender stem (period descriptions give "front bead and rear notch").
export function buildForesight(m) {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.02, 0.012, 0.03), m.paintB, [0, 0.006, 0]);
  add(g, new THREE.CylinderGeometry(0.0045, 0.0065, 0.006, 16), m.darkSteel, [0, 0.015, 0]);   // collar
  add(g, new THREE.CylinderGeometry(0.0011, 0.0017, 0.024, 12), m.darkSteel, [0, 0.03, 0]);    // stem
  add(g, new THREE.SphereGeometry(0.0024, 16, 12), m.steel, [0, 0.0435, 0]);                  // bead
  return g;  // bead centre at y = 0.0435, in the middle of the backsight notch
}
export function buildBacksight(m) {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.024, 0.012, 0.028), m.paintB, [0, 0.006, 0]);
  // graduated tangent stem
  add(g, new THREE.BoxGeometry(0.008, 0.06, 0.006), m.tangentScale, [0.012, 0.042, 0]);
  add(g, new THREE.BoxGeometry(0.008, 0.06, 0.006), m.steel, [-0.012, 0.042, 0]);
  // leaf with a U notch, slid to its height on the stem
  const leaf = new THREE.Shape();
  const w = 0.026, h = 0.024, nw = 0.0035, nd = 0.007;
  leaf.moveTo(-w, 0); leaf.lineTo(w, 0); leaf.lineTo(w, h); leaf.lineTo(nw, h);
  leaf.lineTo(nw, h - nd + nw); leaf.absarc(0, h - nd + nw, nw, 0, -Math.PI, true); leaf.lineTo(-nw, h); leaf.lineTo(-w, h); leaf.closePath();
  add(g, new THREE.ExtrudeGeometry(leaf, { depth: 0.003, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.0015), m.darkSteel, [0, 0.023, 0.006]);
  add(g, new THREE.BoxGeometry(0.004, 0.006, 0.0032), m.brass, [0, 0.0262 + h * 0.3, 0.0062]);  // white-metal sighting line under the notch
  return g;  // notch bottom at y = 0.023 + h - nd = 0.040
}

// ---------------- rifled bore ----------------
// 18 grooves, right-hand twist, as a single mesh from the forcing cone to the muzzle along -Z.
// shade: how much darker the grooves are than the lands, which the driving bands keep bright and the fouling
// stays out of; for a wide bore whose shallower, narrower grooves would otherwise barely show (the material,
// m.boreSteel, is then the bore's own: it is given a map of one land and groove, repeated round the bore)
export function buildBore(m, { length = 1.93, radius = 0.0419, depth = 0.0011, grooves = 18, turns = 0.78, shade = 0 } = {}) {
  const per = 6;                      // vertices per land+groove period
  const around = grooves * per, along = 160;
  const profile = [0, 0, 0.35, 1, 1, 0.35]; // land, land, flank, groove, groove, flank
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= along; j++) {
    const t = j / along;
    const z = -t * length;
    const twist = turns * Math.PI * 2 * t * (0.6 + 0.4 * t);   // twist increasing towards the muzzle
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2 + twist;
      const r = radius + depth * profile[i % per];
      pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
      uv.push(i / around, t * 12);
    }
  }
  for (let j = 0; j < along; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i, b = a + around + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (shade) {
    const tex = new THREE.DataTexture(new Uint8Array(profile.flatMap((p) => { const k = Math.round(255 * (1 - shade * p)); return [k, k, k, 255]; })), per, 1);
    tex.wrapS = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.repeat.set(grooves, 1); tex.offset.set(0.5 / per, 0); tex.needsUpdate = true;
    m.boreSteel.map = tex; m.boreSteel.needsUpdate = true;
  }
  const g = new THREE.Group();
  add(g, geo, m.boreSteel, null, null, false);
  return g;
}

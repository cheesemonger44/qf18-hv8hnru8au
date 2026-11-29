// Development tools for the men's movement (loaded with ?dev in the address; nothing else uses them).
//
// A still picture hides most of what is wrong with movement: a foot that slides while it should be
// planted, an arm locked straight because what the hand holds is out of reach, a hand that trails behind
// the thing it carries, a knee pushed through the ground, a man who jumps. Two tools:
//   __dev.measure(secs)   runs the gun's drill (a round fired) and measures, for each man of your gun's
//                         detachment, every frame: how far each planted foot slid, how deep a foot or knee
//                         went into the ground, how often an arm was at full stretch, how far a hand was
//                         from what it should hold, and the fastest his body moved. Returns a table.
//   __dev.filmstrip(o)    renders the drill as a grid of frames, a row for each frame and a column for each
//                         camera (behind, the right side, the left side, from above), into one picture laid
//                         over the page, so the whole movement can be seen at once. __dev.close() removes it.
import * as THREE from 'three';
import { LEN } from './soldier.js';

export function installDevtools(q) {
  const det = () => q.crew.dets.find((d) => d.p === q.P);
  const ROLES = ['no1', 'no2', 'no3', 'no4', 'no5', 'no6'];
  const v = new THREE.Vector3(), w = new THREE.Vector3();

  async function measure(secs = 14, fire = true, step = 1 / 30) {
    const d = det();
    const stats = Object.fromEntries(ROLES.map((r) => [r, { slide: 0, slideMax: 0, sink: 0, knee: 0, stretch: 0, reach: 0, speed: 0, frames: 0, jump: 0, off: 0, on: 0, worst: '', stretchTask: '', slideTask: '' }]));
    const prevFoot = {}, prevRoot = {};
    if (fire) q.fireOrder();
    for (let t = 0; t < secs; t += step) {
      await q.advance(step);
      ROLES.forEach((r, i) => {
        const m = d.men[i], s = stats[r], b = m.b;
        s.frames++;
        for (const side of ['R', 'L']) {
          // planted feet: how far the foot moved this frame
          const foot = b['foot' + side].getWorldPosition(v), key = r + side, ft = m.feet[side];
          const g = m.gy(foot.x, foot.z);
          if (ft.at && ft.t >= 1 && !m.kneelNow && prevFoot[key]) {
            const dd = Math.hypot(foot.x - prevFoot[key].x, foot.z - prevFoot[key].z);
            s.slide += dd; if (dd / step > s.slideMax) { s.slideMax = dd / step; s.slideTask = `${m.task || ''} [${side}, t=${t.toFixed(2)}]`; }
          }
          prevFoot[key] = foot.clone();
          // the ankle stands about 8 cm above the sole
          s.sink = Math.max(s.sink, g + 0.075 - foot.y);
          // the knee that is down, kneeling
          const knee = b['shin' + side].getWorldPosition(w);
          s.knee = Math.max(s.knee, g + 0.06 - knee.y);
          // the arm: at full stretch, and how far the hand is from what it holds
          const h = m.hand[side];
          if (h.on && h.w > 0.95) {
            const sh = b['arm' + side].getWorldPosition(v), wr = b['hand' + side].getWorldPosition(w);
            if (sh.distanceTo(wr) > (LEN.upperArm + LEN.foreArm) * 0.985) { s.stretch++; s.stretchTask = `${m.task || ''} [${side}]`; }
            const off = Math.max(0, wr.distanceTo(h.t) - 0.11);
            s.on++; if (off > 0.08) s.off++;
            if (off > s.reach) { s.reach = off; s.worst = `${m.task || ''} [${side}, t=${t.toFixed(2)}]`; }
          }
        }
        const root = m.cur.root;
        if (prevRoot[r]) { const sp = Math.hypot(root.x - prevRoot[r].x, root.z - prevRoot[r].z) / step; s.speed = Math.max(s.speed, sp); if (sp > 2.4) s.jump++; }
        prevRoot[r] = root.clone();
      });
    }
    const out = {};
    for (const r of ROLES) {
      const s = stats[r];
      out[r] = { 'foot slide (cm, total)': +(s.slide * 100).toFixed(1), 'fastest slide (cm/s)': +(s.slideMax * 100).toFixed(0), 'foot sinks (cm)': +(s.sink * 100).toFixed(1),
        'knee sinks (cm)': +(s.knee * 100).toFixed(1), 'arm at full stretch (% of frames)': +(100 * s.stretch / s.frames).toFixed(0), 'hand off its hold (cm)': +(s.reach * 100).toFixed(1),
        'fastest (m/s)': +s.speed.toFixed(2), 'jumps': s.jump, 'hand off >8 cm (% of holding frames)': s.on ? +(100 * s.off / s.on).toFixed(0) : 0,
        'worst hand': s.worst, 'stretched while': s.stretchTask, 'worst slide': s.slideTask };
    }
    return out;
  }

  let overlay = null;
  // o: { frames, every (sim seconds between frames), cams: [[x, y, z, tx, ty, tz] in the gun's frame], w, h, fire, start }
  async function filmstrip(o = {}) {
    const d = det();
    const frames = o.frames ?? 6, every = o.every ?? 1.2, W = o.w ?? 240, Hh = o.h ?? 180;
    const cams = o.cams ?? [[0.6, 1.7, 6.5, 0.4, 0.8, 0.5], [5.5, 1.5, 1.2, 0.6, 0.8, 1.2], [-5, 1.5, 1.2, 0.2, 0.8, 1.0], [0.8, 7, 2.2, 0.6, 0, 1.4]];
    const cv = document.createElement('canvas'); cv.width = W * cams.length; cv.height = Hh * frames;
    const g = cv.getContext('2d');
    const cam = q.camera, saved = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, aspect: cam.aspect };
    const r = q.renderer, size = r.getSize(new THREE.Vector2());
    if (o.fire ?? true) q.fireOrder();
    if (o.start) await q.advance(o.start);
    for (let f = 0; f < frames; f++) {
      if (f) await q.advance(every);
      cams.forEach(([x, y, z, tx, ty, tz], c) => {
        d.world(x, y, z, cam.position); cam.up.set(0, 1, 0); cam.lookAt(d.world(tx, ty, tz, v));
        cam.fov = 40; cam.aspect = size.x / size.y; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        q.composer.render();
        // (the middle of the picture, cropped to the tile's shape)
        const sw = r.domElement.width, sh = r.domElement.height, k = Math.min(sw / W, sh / Hh);
        g.drawImage(r.domElement, (sw - W * k) / 2, (sh - Hh * k) / 2, W * k, Hh * k, c * W, f * Hh, W, Hh);
      });
      g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(`${((o.start || 0) + f * every).toFixed(1)} s`, 4, f * Hh + 14);
    }
    cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.aspect = saved.aspect; cam.updateProjectionMatrix();
    close();
    overlay = cv; Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', objectFit: 'contain', zIndex: 99999, background: '#000' });
    document.body.appendChild(cv);
    return `${frames} frames × ${cams.length} views`;
  }
  // __dev.portraits(o): each man of your gun's detachment from in front of him, head and shoulders (or, with
  // o.full, the whole figure), side by side; o.angle turns the camera round him (radians, + to his left)
  function portraits(o = {}) {
    const d = det(), cam = q.camera, r = q.renderer, saved = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, aspect: cam.aspect };
    const W = o.w ?? 266, Hh = o.h ?? 300, cols = 3, cv = document.createElement('canvas'); cv.width = W * cols; cv.height = Hh * 2;
    const g = cv.getContext('2d'), size = r.getSize(new THREE.Vector2());
    ROLES.forEach((role, i) => {
      const m = d.roles[role], head = m.b.head.getWorldPosition(new THREE.Vector3()), feet = m.cur.root;
      const yaw = m.cur.yaw + (o.angle ?? 0.35), fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const aim = o.full ? feet.clone().lerp(head, 0.55) : head.clone().add(new THREE.Vector3(0, -0.12, 0));
      const dist = o.full ? 3.0 : 1.1;
      cam.position.copy(aim).addScaledVector(fwd, dist).add(new THREE.Vector3(0, 0.08, 0)); cam.up.set(0, 1, 0); cam.lookAt(aim);
      cam.fov = 30; cam.aspect = size.x / size.y; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      q.composer.render();
      const sw = r.domElement.width, sh = r.domElement.height, k = Math.min(sw / W, sh / Hh);
      g.drawImage(r.domElement, (sw - W * k) / 2, (sh - Hh * k) / 2, W * k, Hh * k, (i % cols) * W, Math.floor(i / cols) * Hh, W, Hh);
      g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(`${role} · ${m.task || ''}`.slice(0, 40), (i % cols) * W + 4, Math.floor(i / cols) * Hh + 15);
    });
    cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.aspect = saved.aspect; cam.updateProjectionMatrix();
    close();
    overlay = cv; Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', objectFit: 'contain', zIndex: 99999, background: '#000' });
    document.body.appendChild(cv);
    return 'ok';
  }
  function close() { if (overlay) { overlay.remove(); overlay = null; } }
  window.__dev = { measure, filmstrip, portraits, close, det };
}

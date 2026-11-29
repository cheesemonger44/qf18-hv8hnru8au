// The wind: a westerly that wanders gently in strength and direction over minutes, with gusts of a few
// seconds on top. It carries the shells (aloft, at full strength), drifts the smoke and moves the grass,
// hedges and trees (near the ground, lighter).
//
// Compass: the guns face east (−z), so north is −x, south +x and west +z. "from" is the direction the
// wind blows from, in degrees (0 = N, 90 = E, 180 = S, 270 = W).
import * as THREE from 'three';

const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };

// Uniforms shared by every material that moves in the wind.
export const windUniforms = {
  uWindDir: { value: new THREE.Vector2(-0.38, -0.92) },   // the way it blows, on the ground plane
  uWindStr: { value: 1 },                                  // 1 = a 12 mph breeze, with the gust
  uGustPhase: { value: 0 },                                // advances faster in a stronger wind
  uWindTime: { value: 0 },
};

export class Wind {
  constructor({ mph = 11, from = 250 } = {}) {
    this.meanMph = mph; this.meanFrom = from;
    this.gusty = 1;   // how gusty and changeable: 0 steady, 1 as usual, 2 gusty
    this.mph = mph; this.from = from;
    this.t = 0; this.gust = 0;
    this.aloft = new THREE.Vector3();     // m/s, where the shells fly
    this.surface = new THREE.Vector3();   // m/s, near the ground (smoke)
    this.update(0);
  }
  // dt: simulation seconds (so slow motion slows the weather too)
  update(dt) {
    this.t += dt;
    if (dt > 0) {
      // Each wanders round its mean and is drawn back to it: strength over about four minutes
      // (typically ±3 mph), direction over about seven (typically ±17°)
      const g = this.gusty;
      this.mph += (this.meanMph - this.mph) * Math.min(1, dt / 240) + gauss() * Math.sqrt(dt) * 0.25 * g * Math.min(1, this.meanMph / 6);
      this.from += (this.meanFrom - this.from) * Math.min(1, dt / 400) + gauss() * Math.sqrt(dt) * 1.2 * g;
      this.mph = THREE.MathUtils.clamp(this.mph, 0, 34);
    }
    // gusts: a few seconds' rise and fall, from three slow waves that never quite repeat
    const t = this.t;
    this.gust = (0.16 * Math.sin(t * 0.71) + 0.1 * Math.sin(t * 0.43 + 1.3) + 0.07 * Math.sin(t * 1.73 + 2.1)) * this.gusty;
    const phi = THREE.MathUtils.degToRad(this.from), tx = Math.cos(phi), tz = Math.sin(phi);
    this.aloft.set(tx, 0, tz).multiplyScalar(this.mph * 0.447);
    const gusty = Math.max(0, 1 + this.gust);
    this.surface.set(tx, 0, tz).multiplyScalar(this.mph * 0.447 * 0.4 * gusty);
    windUniforms.uWindDir.value.set(tx, tz);
    windUniforms.uWindStr.value = (this.mph / 12) * gusty;
    windUniforms.uGustPhase.value += dt * (0.7 + this.mph * 0.06);
    windUniforms.uWindTime.value = t;
  }
  // set the mean wind (it wanders round it from now on)
  set(mph, from, gusty = this.gusty) {
    this.meanMph = mph; this.meanFrom = from; this.gusty = gusty;
    this.mph = mph; this.from = from;
    this.update(0);
  }
  // compass point for the tooltip
  get compass() {
    const pts = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return pts[Math.round((((this.from % 360) + 360) % 360) / 22.5) % 16];
  }
}

// Make an instanced material sway in the wind: each vertex is pushed downwind by an amount growing with
// its height above the ground (the square of it, as a trunk or stem bends), swinging with the gusts and
// a little out of step from one plant to the next. stiffness: metres of sway per (metre of height)² in a
// 12 mph breeze; flutter: the quick shiver of the leaves.
export function swayInWind(mat, { stiffness = 0.0016, flutter = 0.02, maxHeight = 25 } = {}) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform vec2 uWindDir; uniform float uWindStr; uniform float uGustPhase; uniform float uWindTime;`)
      .replace('#include <project_vertex>', `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec2 seed = instanceMatrix[3].xz;
        #else
          vec2 seed = vec2(0.0);
        #endif
        {
          float hgt = clamp(mvPosition.y, 0.0, ${maxHeight.toFixed(1)});
          float wave = sin(uGustPhase - dot(seed, uWindDir) * 0.045) * 0.5 + 0.5;            // gusts sweep downwind
          float own = sin(uWindTime * 1.3 + seed.x * 0.37 + seed.y * 0.29);                     // each plant out of step
          float lean = uWindStr * hgt * hgt * ${stiffness.toFixed(5)} * (0.55 + 0.45 * wave + 0.12 * own);
          float shiver = uWindStr * ${flutter.toFixed(4)} * hgt * sin(uWindTime * 5.3 + dot(mvPosition.xyz, vec3(1.7, 2.3, 1.9)));
          mvPosition.xz += uWindDir * lean + vec2(-uWindDir.y, uWindDir.x) * shiver;
        }
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'sway' + stiffness + flutter;
  return mat;
}

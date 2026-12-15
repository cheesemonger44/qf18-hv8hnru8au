// Sky, light, ground, grass, distant trees and clouds.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { buildFields, buildLandscape, FIELD_GLSL, FIELD } from './landscape.js';
import { harassMap } from './harass.js';
import { windUniforms } from './wind.js';
import { MAP } from './maps.js';
import { H, buildTerrain } from './ground.js';
import { onEmplacement, wornAt } from './emplacements.js';
import { wearAt } from './wear.js';
import { nearRoad } from './roadplan.js';
import { nearFootpath } from './footpaths.js';
import { WATER_GLSL, WATER_UNIFORMS, updateWater } from './water.js';
import { WEATHER, lightFor, dirFrom, buildNight, buildPrecip, FX, FX_UNIFORMS, FX_NOISE_GLSL, FX_MIST_GLSL, fxPatch, fxMistTau, setUnlitLight } from './sky.js';
import { mulberry } from './util.js';
import { lowMistNow, lowMistDrift, lowMistUp } from './lowmist.js';
import { AIR } from './air.js';

// where the sun starts (degrees; azimuth from north, clockwise), until env.setSky places it for the time of day
export const SUN_ELEVATION = 19;
export const SUN_AZIMUTH = 80;
export const WIND = new THREE.Vector3(1.0, 0, 0.35).normalize().multiplyScalar(2.2); // m/s

// Haze that lies in the low ground. The fog of every material (three's fog chunks, replaced here before
// anything is compiled) thins with height: dense down on the low ground (the plain on the dry map, the valley
// floor on the downs), thinner above it, with a scale height of some 220 m. Along a ray the haze met is the
// integral of that density, so from high up the distance shows clearer, the valleys and the plain lie in
// their haze, and distant hills stand out above it.
const FOG_REF = MAP.flat ? 0 : H(0, -1800), FOG_HS = 220;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogWorld = (inverse(viewMatrix) * mvPosition).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  ${FX_NOISE_GLSL}
  ${FX_MIST_GLSL}
#endif`;
// (then the weather's own layer, the mist or the rain or snow, nearer the eye than the haze beyond it: FX in
// src/sky.js)
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogH0 = max(0.0, cameraPosition.y - ${FOG_REF.toFixed(1)} - 25.0) / ${FOG_HS.toFixed(1)};
    float fogR = (vFogWorld.y - cameraPosition.y) / ${FOG_HS.toFixed(1)};
    float fogK = exp(-fogH0) * (abs(fogR) < 1e-3 ? 1.0 : (1.0 - exp(-fogR)) / fogR);
    float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth * clamp(fogK, 0.2, 2.2));
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
  float fxTau = fxMistTau(vFogWorld);
  if (fxTau > 0.0) gl_FragColor.rgb = fxMistOver(gl_FragColor.rgb, fogColor, vFogWorld, fxTau);
#endif`;
// The weather's uniforms (FX, src/sky.js) in every material that has fog, built in or (src/stoves.js) made
// from three's fog uniforms; its noise in every shader.
for (const lib of Object.values(THREE.ShaderLib)) if (lib.uniforms && lib.uniforms.fogColor) Object.assign(lib.uniforms, FX_UNIFORMS);
Object.assign(THREE.UniformsLib.fog, FX_UNIFORMS);
THREE.ShaderChunk.common += FX_NOISE_GLSL;
// The weather on everything (every MeshStandardMaterial; the ground and the grass do their own, and define
// FX_OWN_WEATHER): in rain, wet: darker, and glossier where the water runs off it; in snow, snow lying on
// whatever faces up to the sky. Not on anything already glossy (water, glass, oil).
THREE.ShaderChunk.lights_physical_pars_fragment = 'uniform vec4 fxWx;\n' + THREE.ShaderChunk.lights_physical_pars_fragment;
THREE.ShaderChunk.lights_physical_fragment = `
#ifndef FX_OWN_WEATHER
if ((fxWx.x > 0.0 || fxWx.y > 0.0) && roughnessFactor > 0.22) {
  vec3 fxUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float fxNy = dot(normal, fxUp);
  vec3 fxW = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  float fxWet = fxWx.x * (0.6 + 0.4 * smoothstep(-0.3, 0.7, fxNy));
  diffuseColor.rgb *= 1.0 - 0.35 * fxWet;
  roughnessFactor *= 1.0 - 0.22 * fxWet;
  // (snow settles on the level and blows off the steep; in drifts and thin patches)
  float fxSn = fxWx.y * smoothstep(0.5, 0.82, fxNy) * smoothstep(0.06, 0.24, fxNoise(fxW.xz * 3.7) * 0.5 + fxNoise(fxW.xz * 0.9) * 0.3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.82, 0.85), fxSn);
  roughnessFactor = mix(roughnessFactor, 0.85, fxSn);
  metalnessFactor *= 1.0 - fxSn;
}
#endif
` + THREE.ShaderChunk.lights_physical_fragment;

// opts.sites: battery positions to clear of hedges and trees; opts.corridors / opts.detail: see buildLandscape
export function buildEnvironment(renderer, scene, tex, opts = {}) {
  const sites = opts.sites || [];
  const env = {};
  const before = new Set(scene.children);

  // ---------- sky ----------
  // The sun moves with the time of day and the light, haze and cloud follow it and the weather
  // (src/sky.js); env.setSky puts them all in place.
  // The sky shader, dimmed at night (its own twilight would glow under the night's exposure) and greyed
  // under cloud: uSkyK scales it, uSkyAdd is the night sky's own deep blue, uSkyGrey how far it is greyed.
  // uMistUp: the weather's layer (the mist, or the rain or snow) straight up from the eye, so the sky is
  // veiled by it, little overhead and wholly at the horizon, where the line of sight runs through the most
  // of it; uMistCol: its colour (the fog's)
  const skyLight = { uSkyK: { value: 1 }, uSkyAdd: { value: new THREE.Color(0, 0, 0) }, uSkyGrey: { value: 0 }, uMistUp: { value: 0 }, uMistCol: { value: new THREE.Color() }, fxSun: FX_UNIFORMS.fxSun };
  const patchSky = (s) => {
    Object.assign(s.material.uniforms, skyLight);
    s.material.fragmentShader = s.material.fragmentShader
      .replace('void main() {', 'uniform float uSkyK; uniform vec3 uSkyAdd; uniform float uSkyGrey; uniform float uMistUp; uniform vec3 uMistCol; uniform vec4 fxSun;\nvoid main() {')
      .replace('gl_FragColor = vec4( retColor, 1.0 );', `float skyL = dot(retColor, vec3(0.299, 0.587, 0.114));
			retColor = mix(retColor, vec3(skyL * 0.92, skyL * 0.95, skyL), uSkyGrey);
			// (the tone mapping bleaches a bright sky nearly white: deepened here, so that a clear day is blue)
			retColor = max(mix(vec3(skyL), retColor, 2.0 - uSkyGrey * 1.2), 0.0);
			gl_FragColor = vec4( retColor * uSkyK * 0.72 + uSkyAdd, 1.0 );
			if (uMistUp > 0.0) {
				float mu = max(dot(direction, fxSun.xyz), 0.0);
				vec3 mc = uMistCol * (1.0 + fxSun.w * (0.5 * pow(mu, 5.0) + 1.6 * pow(mu, 40.0)));
				gl_FragColor.rgb = mix(gl_FragColor.rgb, mc, 1.0 - exp(-uMistUp / max(direction.y + 0.004, 0.006)));
			}`);
    s.material.needsUpdate = true;
    return s;
  };
  const sky = patchSky(new Sky());
  sky.scale.setScalar(450000);
  const su = sky.material.uniforms;
  su.mieDirectionalG.value = 0.82;
  const sunDir = dirFrom(SUN_AZIMUTH, SUN_ELEVATION);
  su.sunPosition.value.copy(sunDir);
  scene.add(sky);
  env.sunDir = sunDir;

  // Image-based lighting from the sky alone (redrawn when the sun or the weather has changed enough).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  const skyClone = patchSky(new Sky());
  skyClone.scale.setScalar(450000);
  skyScene.add(skyClone);
  // a dim "ground" hemisphere under the horizon so reflections pick up grass colour, and a grey one above
  // for the cloud
  const groundDome = new THREE.Mesh(
    new THREE.SphereGeometry(1000, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: MAP.dry ? 0x6a5c40 : 0x3c4426, side: THREE.BackSide }));   // (sand in dry country)
  const cloudDome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x9aa0a6, side: THREE.BackSide, transparent: true, opacity: 0 }));
  skyScene.add(groundDome, cloudDome);
  let envRT = null;
  const redrawEnv = () => {
    for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) skyClone.material.uniforms[k].value = su[k].value;
    skyClone.material.uniforms.sunPosition.value.copy(su.sunPosition.value);
    const rt = pmrem.fromScene(skyScene, 0.02);
    scene.environment = rt.texture;
    if (envRT) envRT.dispose();
    envRT = rt;
  };

  // ---------- lights ----------
  const sun = new THREE.DirectionalLight(0xffe4c2, 3.8);
  sun.position.copy(sunDir).multiplyScalar(60);
  sun.castShadow = true;
  const bigShadow = !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  sun.shadow.mapSize.set(bigShadow ? 4096 : 2048, bigShadow ? 4096 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  scene.add(sun);
  scene.add(sun.target);
  env.sun = sun;
  // the light falls from the sun by day and from the moon at night: this is where it comes from
  const lightDir = sunDir.clone();

  const hemi = new THREE.HemisphereLight(0xbcd0ee, 0x4e5832, 0.5);
  scene.add(hemi);

  // ---------- fog ----------
  // aerial perspective: distant fields, hedges and the village fade into the horizon haze
  // (the fog keeps its own copy of the colour it is given, so the haze is changed through scene.fog.color)
  scene.fog = new THREE.FogExp2(0xaebdc9, 0.00027);
  const fogColor = scene.fog.color;
  env.fogColor = fogColor;

  // ---------- ground ----------
  const groundGeo = new THREE.PlaneGeometry(30000, 30000, 1, 1);
  groundGeo.rotateX(-Math.PI / 2);
  const fields = buildFields(sites);
  env.fields = fields;
  const groundMat = new THREE.MeshStandardMaterial({
    map: tex.ground, roughness: 0.97, metalness: 0, color: 0xffffff, envMapIntensity: 0.5,
  });
  tex.ground.repeat.set(1, 1);
  groundMat.defines = { FX_OWN_WEATHER: '' };   // (its own wet and snow, below)
  // the close-up grass (and the darker understory beneath it) is centred on the gun you are drilling
  const uGrassC = { value: new THREE.Vector2(0, 1.5) };
  env.grassCentre = uGrassC.value;
  // the weather on the ground: wet (darker, a little glossy) and snow lying on the flatter ground
  const uWet = { value: 0 }, uSnow = { value: 0 };
  // ---------- the far shadows ----------
  // The sun's shadow map covers only a square round what you are looking at (shadowFocus, below), so out
  // in the landscape the trees, woods, hedges and houses would cast none, and at a low sun that flattens
  // the view. A second, coarse map of the whole landscape from the sun (about 3 m a texel) holds what
  // stands on it; it is drawn only when the sun has moved, and the ground beyond the near square is
  // darkened where it lies in shadow. (Only the ground takes these far shadows; up close the sharp map
  // takes over.)
  const FAR_LAYER = 3, FAR_SIZE = bigShadow ? 4096 : 2048;
  const farRT = new THREE.WebGLRenderTarget(FAR_SIZE, FAR_SIZE, { depthBuffer: true });
  farRT.depthTexture = new THREE.DepthTexture(FAR_SIZE, FAR_SIZE, THREE.UnsignedIntType);
  const farCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000);
  farCam.layers.set(FAR_LAYER);
  const farDepthMat = new THREE.MeshDepthMaterial();
  const uFar = { uFarSh: { value: farRT.depthTexture }, uFarMat: { value: new THREE.Matrix4() }, uFarOn: { value: 0 }, uFarBias: { value: 0 }, uFarSun: { value: new THREE.Vector3(0, 1, 0) }, uNearSh: { value: new THREE.Vector3(0, 0, 100) } };
  const farBox = new THREE.Box3(new THREE.Vector3(-3500, -400, -7400), new THREE.Vector3(3500, 400, 3900));
  let farKey = '';
  env.farShadows = {
    u: uFar,
    // everything that casts a shadow joins the far map (call once the scene is built)
    collect() { scene.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && o.castShadow) o.layers.enable(FAR_LAYER); }); farKey = ''; },
    update() {
      const key = `${Math.round(sk.elev * 3)}|${Math.round(sk.az * 3)}`;
      if (key === farKey) return;
      farKey = key;
      if (sk.elev < 2) { uFar.uFarOn.value = 0; return; }
      const c = farBox.getCenter(new THREE.Vector3());
      farCam.position.copy(sunDir).multiplyScalar(9000).add(c);
      farCam.up.set(0, 1, 0); farCam.lookAt(c); farCam.updateMatrixWorld();
      // fit the frustum to the box as the sun sees it
      const inv = farCam.matrixWorldInverse, b = new THREE.Box3(), v = new THREE.Vector3();
      for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? farBox.max.x : farBox.min.x, i & 2 ? farBox.max.y : farBox.min.y, i & 4 ? farBox.max.z : farBox.min.z).applyMatrix4(inv));
      farCam.left = b.min.x; farCam.right = b.max.x; farCam.bottom = b.min.y; farCam.top = b.max.y; farCam.near = -b.max.z - 50; farCam.far = -b.min.z + 50;
      farCam.updateProjectionMatrix();
      uFar.uFarMat.value.multiplyMatrices(farCam.projectionMatrix, farCam.matrixWorldInverse);
      uFar.uFarBias.value = 0.5 / (farCam.far - farCam.near); uFar.uFarSun.value.copy(sunDir);
      const prevRT = renderer.getRenderTarget(), prevOverride = scene.overrideMaterial, prevBg = scene.background, prevFog = scene.fog;
      scene.overrideMaterial = farDepthMat; scene.background = null; scene.fog = null;
      renderer.setRenderTarget(farRT); renderer.clear(); renderer.render(scene, farCam);
      renderer.setRenderTarget(prevRT); scene.overrideMaterial = prevOverride; scene.background = prevBg; scene.fog = prevFog;
      uFar.uFarOn.value = 1;
    },
  };

  groundMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uFar);
    shader.uniforms.macroMap = { value: tex.macro };
    shader.uniforms.fieldMap = { value: fields.tex };
    if (MAP.harassed) shader.uniforms.harassMap = { value: harassMap() };   // (the map shelled all over: src/harass.js)
    shader.uniforms.uGrassC = uGrassC;
    shader.uniforms.uWet = uWet; shader.uniforms.uSnow = uSnow;
    Object.assign(shader.uniforms, WATER_UNIFORMS);   // (the water's surface: src/water.js)
    Object.assign(shader.uniforms, windUniforms);   // (the gusts running over the standing corn: src/landscape.js)
    shader.uniforms.uSites = { value: Array.from({ length: 10 }, (_, i) => { const st = sites[i]; return st ? new THREE.Vector3(st.x, st.z, st.r || 80) : new THREE.Vector3(0, 0, 0); }) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz;\nvWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\nuniform sampler2D macroMap;\nuniform sampler2D fieldMap;\n' + (MAP.harassed ? 'uniform sampler2D harassMap;\n' : '') + 'uniform vec2 uGrassC;\nuniform float uWet;\nuniform float uSnow;\nuniform vec3 uSites[10];\nuniform vec2 uWindDir;\nuniform float uWindStr;\nuniform float uGustPhase;\n' + FIELD_GLSL + WATER_GLSL + `
        vec4 noTile(sampler2D samp, vec2 x) {
          float l = vnoiseG(x * 0.37) * 7.0, f = fract(l), ia = floor(l), ib = ia + 1.0;
          vec2 offa = sin(vec2(3.0, 7.0) * ia), offb = sin(vec2(3.0, 7.0) * ib);
          vec2 dx = dFdx(x), dy = dFdy(x);
          vec4 a = textureGrad(samp, x + offa, dx, dy), b = textureGrad(samp, x + offb, dx, dy);
          return mix(a, b, smoothstep(0.2, 0.8, f - 0.1 * dot(a.rgb - b.rgb, vec3(1.0))));
        }`)
      .replace('#include <map_fragment>', `
        // the ground texture without its repeat showing: each sample taken twice at two offsets chosen by a
        // slow noise, and blended where the noise passes between them, so no tile is ever seen twice the same
        vec4 g1 = noTile(map, vWPos.xz / 9.0);
        vec4 g2 = noTile(map, vWPos.xz / 61.0 + 0.37);
        vec3 gcol = mix(g1.rgb, g2.rgb, 0.45);
        float mac = texture2D(macroMap, vWPos.xz / 900.0).r;
        float mac2 = texture2D(macroMap, vWPos.xz / 140.0 + 0.5).r;
        gcol *= (0.72 + mac * 0.55) * 0.62;
        gcol *= vec3(0.92, 1.0, 0.85);
        gcol = mix(gcol, gcol * vec3(1.12, 1.04, 0.82), smoothstep(0.55, 0.8, mac2));
        float gdist = length(vWPos.xz - uGrassC);
        vec3 detail = gcol / vec3(0.040, 0.062, 0.015);
        ${MAP.dry ? '// dry country: the turf burnt to straw and dust\n        gcol = mix(vec3(dot(gcol, vec3(0.33))), gcol, 0.08) * vec3(2.5, 1.85, 1.1);\n        detail = vec3(dot(detail, vec3(0.333)));' : ''}
        vec3 fcol = fieldColour(vWPos.xz, detail, gdist);
        // chalk downland: thin, paler turf on the steeper banks, the chalk near the surface
        float steep = smoothstep(0.004, 0.03, 1.0 - normalize(vWNrm).y);   // about 5° to 14°
        ${MAP.dry ? 'fcol = mix(fcol, vec3(0.16, 0.13, 0.1) * (0.85 + 0.3 * mac2), steep * 0.75);   // (bare rock on the steeper slopes)' : 'fcol = mix(fcol, fcol * vec3(1.35, 1.3, 1.05) + vec3(0.012, 0.011, 0.006), steep * 0.6);'}
        // shaded understory beneath the dense blades, thinning with them away from the gun and from the camera
        float under = (1.0 - smoothstep(16.0, 34.0, gdist)) * (1.0 - smoothstep(14.0, 60.0, distance(cameraPosition, vWPos)));
        gcol *= mix(vec3(1.0), vec3(0.5, 0.6, 0.42), under);
        // a cut bank (the sunken road's, src/roads.js, built in this material): bare in its face, the chalk
        // on the downs, earth elsewhere, streaked down the face by the rain
        float cliff = smoothstep(0.3, 0.55, 1.0 - normalize(vWNrm).y);
        vec3 bare = ${MAP.dry ? 'vec3(0.2, 0.165, 0.12)' : MAP.soil === 'limestone' ? 'vec3(0.3, 0.285, 0.25)' : MAP.summer ? 'vec3(0.13, 0.1, 0.07)' : 'vec3(0.35, 0.33, 0.275)'} * (0.78 + 0.3 * mac2) * (0.72 + 0.5 * vnoiseG(vec2(dot(vWPos.xz, vec2(0.7, 0.7)) * 1.3, vWPos.y * 0.25))) * (0.9 + 0.18 * vnoiseG(vWPos.xz * 0.5 + vWPos.y * 2.3));
        vec3 turf = mix(mix(gcol, fcol, smoothstep(60.0, 150.0, gdist)), bare, cliff);
        #ifdef BANK_TURF
        // (an old bank, src/oldline.js: rough grass on it whatever the field round it, and near the line as wrecked
        // as the ground round it: src/front.js, shelling)
        turf = mix(shelling(vWPos.xz, gcol * vec3(0.95, 0.9, 0.72)), bare, cliff * 0.3);
        #endif
        diffuseColor.rgb *= ${MAP.dry ? 'turf' : 'wornGround(vWPos.xz, turf)'};
        // In rain: the ground wet through, the trodden and churned ground turned to mud, and water standing in
        // its hollows (the ruts, the footpaths, the low places in broken ground), lying level.
        vec4 wFp = vec4(dFdx(vWPos.xz), dFdy(vWPos.xz));   // (how far a pixel spans here: for the water, below)
        float mud = uWet * max(gTrod, gChurn);
        diffuseColor.rgb *= (1.0 - 0.32 * uWet) * (1.0 - 0.25 * mud);
        if (uWet > 0.0) {
          float lowK = 1.0 - smoothstep(40.0, 90.0, distance(cameraPosition, vWPos));
          float pud = smoothstep(-0.015, -0.04, gBump) * lowK + max(gTrod, gChurn) * smoothstep(0.74, 0.82, fxNoise(vWPos.xz / 1.6 + 3.7) * 0.7 + fxNoise(vWPos.xz / 0.45) * 0.3);
          pud = clamp(pud * uWet, 0.0, 1.0);
          diffuseColor.rgb *= 1.0 - 0.5 * pud;
          gBump = mix(gBump, 0.0, pud);
          gWater = max(gWater, pud);
        }
        // In snow: lying on the level ground, deeper in its hollows, the tops of the tussocks and the furrows'
        // ridges showing through; trodden to a grey slush on the paths, the tracks and round the guns, and
        // lying in patches on broken ground.
        if (uSnow > 0.0) {
          float lvl = smoothstep(0.86, 0.985, normalize(vWNrm).y);
          float lie = smoothstep(0.15, 0.5, mac2 * 0.7 + mac * 0.5) + smoothstep(0.0, -0.03, gBump) * 0.5 - smoothstep(0.02, 0.07, gBump) * 0.45;
          float trod = gTrod * smoothstep(0.3, 0.6, fxNoise(vWPos.xz * 1.3) * 0.7 + gTrod * 0.5);
          lie = clamp(lie, 0.0, 1.0) * lvl * uSnow * (1.0 - 0.55 * gChurn * smoothstep(0.4, 0.6, fxNoise(vWPos.xz / 0.9)));
          vec3 snow = vec3(0.8, 0.82, 0.86) * (0.94 + 0.08 * fxNoise(vWPos.xz * 3.1));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(snow, vec3(0.36, 0.34, 0.31) * (0.85 + 0.3 * mac2), trod * 0.85), lie);
        }
        // Standing water (the puddles above, and the pools in the shell holes: src/front.js): its surface
        // moving in the wind, ringed by the rain and shivered by blasts (src/water.js). Far off, where its
        // ripples are too fine to draw, it is only rougher for them.
        vec4 gWs = vec4(0.0, 0.0, 0.0, 0.1 * clamp(uWindStr, 0.0, 2.0) + 0.12 * uWaterRain);
        if (gWater > 0.01 && min(length(wFp.xy), length(wFp.zw)) < 0.12) {
          gWs = waterSurface(vWPos.xz, wFp, fxWx.z, uWindDir, uWindStr);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3), gWs.z * gWater * 0.8);
        }
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n        roughnessFactor = mix(roughnessFactor * (1.0 - 0.15 * uWet) * (1.0 - 0.2 * mud), 0.28 - 0.18 * uWet + gWs.w, gWater);')
      // the ground's small relief (gBump, metres: furrows, tussocks, ruts, the craters' hollows), as a tilt
      // of the surface for the lighting: the slope of the relief across the pixel, as three.js does a bump map
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 grad = sign(det) * (dFdx(gBump) * r1 + dFdy(gBump) * r2);
          normal = normalize(abs(det) * normal - grad);
        }
        // (standing water lies level, its surface sloped only by its own ripples)
        if (gWater > 0.01) normal = normalize(mix(normal, (viewMatrix * vec4(normalize(vec3(-gWs.x, 1.0, -gWs.y)), 0.0)).xyz, smoothstep(0.0, 0.5, gWater)));`)
      // the far shadows (above): beyond the near shadow map's square, the sun's light is taken off the
      // ground where something out in the landscape stands between it and the sun
      .replace('#include <common>', `#include <common>
        uniform sampler2D uFarSh; uniform mat4 uFarMat; uniform float uFarOn; uniform vec3 uNearSh; uniform float uFarBias; uniform vec3 uFarSun;`)
      .replace('#include <aomap_fragment>', `
        // (churned earth: little of the sky's sheen, except off standing water)
        reflectedLight.indirectSpecular *= mix(1.0, 0.25, gChurn * (1.0 - gWater));
        reflectedLight.directSpecular *= mix(1.0, 0.2, gChurn * (1.0 - gWater));
        if (uFarOn > 0.5) {
          vec2 nd = abs(vWPos.xz - uNearSh.xy);
          float beyond = smoothstep(0.75, 0.97, max(nd.x, nd.y) / uNearSh.z);
          if (beyond > 0.0) {
            // (looked up a few metres towards the sun, clear of the ground's own coarse depth)
            vec4 lp = uFarMat * vec4(vWPos + uFarSun * 4.0, 1.0);
            vec3 sp = lp.xyz / lp.w * 0.5 + 0.5;
            float sh = 0.0, tx = 1.0 / ${FAR_SIZE.toFixed(1)};
            for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) sh += step(texture2D(uFarSh, sp.xy + vec2(float(i), float(j)) * tx * 1.2).r, sp.z - uFarBias);
            sh /= 9.0;
            sh *= step(0.0, sp.x) * step(sp.x, 1.0) * step(0.0, sp.y) * step(sp.y, 1.0);
            reflectedLight.directDiffuse *= 1.0 - sh * beyond;
            reflectedLight.directSpecular *= 1.0 - sh * beyond;
          }
        }
        #include <aomap_fragment>`);
  };
  // flat country is one big plane; hilly country a grid of heights (src/ground.js)
  let ground;
  if (MAP.flat) {
    ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    ground.renderOrder = -10;   // first: the holes in it (craters, trenches) are marked against it (src/trenches.js)
    scene.add(ground);
  } else {
    const terrain = buildTerrain(groundMat);
    for (const m of terrain.userData.meshes) m.renderOrder = -10;   // (as the flat ground)
    scene.add(terrain);
    ground = terrain.userData.meshes[0];
  }
  env.ground = ground;

  // ---------- grass: a dense inner field and a coarser outer ring ----------
  env.grass = buildGrass(scene);

  // ---------- countryside ----------
  env.landscape = buildLandscape(scene, fields, sites, { corridors: opts.corridors, detail: opts.detail });

  // ---------- clouds ----------
  env.clouds = buildClouds(scene, sunDir);

  // nothing built so far moves: skip recomputing its matrices every frame
  for (const o of scene.children) {
    if (before.has(o) || o === sun || o === sun.target) continue;
    o.updateMatrixWorld(true);
    o.traverse((c) => { c.matrixAutoUpdate = false; });
    o.matrixWorldAutoUpdate = false;
  }

  // stars, the moon, rain and snow move with the camera, so they are left out of the above
  const night = buildNight(scene);
  const precip = buildPrecip(scene);

  // ---------- the time of day and the weather ----------
  // elev, az: the sun (degrees); weather: a key of WEATHER. Materials elsewhere that light themselves
  // (the smoke) are listed in env.particleMats.
  env.particleMats = [];
  const sk = { elev: SUN_ELEVATION, az: SUN_AZIMUTH, weather: 'fair', W: WEATHER.fair, L: null, changed: true };
  env.sky = sk;
  let envKey = null;
  const ambBase = new THREE.Color(0.52, 0.56, 0.62), smokeSun = new THREE.Color(1.0, 0.94, 0.84);
  env.setSky = ({ elev = sk.elev, az = sk.az, weather = sk.weather } = {}) => {
    const W = WEATHER[weather] || WEATHER.fair;
    Object.assign(sk, { elev, az, weather, W });
    // Heat haze, over dry country by day: once the sun is well up the ground heats, and the air over it
    // shimmers and thickens with dust; from the middle of the morning to the middle of the afternoon the
    // fall of shot a mile or more off was hard to see, and observers did their shooting early. 0–1.
    // (the ground goes on giving off its heat after noon, so the haze lasts well into the afternoon)
    { const k = { clear: 1, fair: 0.75, overcast: 0.2 }[weather] ?? 0, e0 = az > 180 ? 14 : 24, t = Math.min(1, Math.max(0, (elev - e0) / 18));
      sk.haze = MAP.dry ? t * t * (3 - 2 * t) * k : 0; }
    const L = lightFor(elev, W);
    sk.L = L;
    dirFrom(az, elev, sunDir);
    su.sunPosition.value.copy(sunDir);
    su.turbidity.value = W.turb; su.rayleigh.value = W.ray; su.mieCoefficient.value = W.mie;
    // at night the sky is the dark blue of the night (against which the exposure is raised), not the shader's
    skyLight.uSkyK.value = (0.02 + 0.98 * Math.pow(L.day, 1.5)) * 0.86;
    skyLight.uSkyAdd.value.setRGB(0.0028, 0.0042, 0.0085).multiplyScalar(1 - L.day);
    skyLight.uSkyGrey.value = W.cover * W.cover * 0.85;
    // by day the sun lights the scene; at night the moon, faintly, through whatever cloud there is
    const moonlit = elev < -1;
    lightDir.copy(moonlit ? night.moonDir : sunDir);
    if (moonlit) { sun.color.setRGB(0.62, 0.72, 1.0); sun.intensity = 0.6 * (1 - L.day) * (1 - W.cover * 0.75); }
    else { sun.color.copy(L.sunCol); sun.intensity = L.sunI; }
    hemi.intensity = L.hemiI;
    hemi.color.setRGB(0.74, 0.82, 0.93).lerp(new THREE.Color(0.8, 0.82, 0.84), W.cover).lerp(new THREE.Color(0.25, 0.32, 0.5), 1 - L.day);
    hemi.groundColor.setRGB(...(MAP.dry ? [0.42, 0.36, 0.25] : [0.31, 0.35, 0.2])).multiplyScalar(0.3 + 0.7 * L.day);
    // the scenery's unlit lines (src/sky.js, dimmed): their daylight colours, in proportion to the light on the
    // ground now against a fair day's (sun 4.33, sky 0.5)
    setUnlitLight(THREE.MathUtils.clamp((sun.intensity + 2.5 * hemi.intensity) / 5.6, 0, 1.2));
    fogColor.copy(L.fogCol);
    // dry country by day: the haze is dust, warm and pale, not the blue-grey of wet air
    if (MAP.dry) fogColor.lerp(new THREE.Color(0.8, 0.66, 0.48).multiplyScalar(Math.max(0.15, L.day)), 0.4 * L.day);
    // (and in the heat, paler and thicker)
    if (sk.haze) fogColor.lerp(new THREE.Color(0.86, 0.8, 0.7).multiplyScalar(L.day), 0.3 * sk.haze);
    const fogD = W.fog * (1 + 1.2 * sk.haze);
    scene.fog.density = fogD;
    // the weather's own layer (FX, src/sky.js), lit as the haze is; and the sun (or the moon) shining
    // through it
    const Ly = W.layer;
    FX.mist[0] = Ly ? Ly.k : 0; FX.mist[1] = Ly ? Ly.hs : 1;
    FX.mist2[0] = Ly ? Ly.patch : 0; FX.mist2[1] = Ly ? 1 / Ly.scale : 0; FX.mist2[2] = FOG_REF;
    FX.sun[0] = lightDir.x; FX.sun[1] = lightDir.y; FX.sun[2] = lightDir.z;
    FX.sun[3] = moonlit ? 0.25 * (1 - L.day) * (1 - W.cover * 0.75) : L.up * Math.min(1, W.sun * 1.5);
    FX.wx[0] = W.wet || 0; FX.wx[1] = W.snow || 0;
    skyLight.uMistCol.value.copy(fogColor);
    renderer.toneMappingExposure = L.exposure * 0.8;   // (AgX: main.js)
    // the clouds: lit by the sun by day, grey under overcast, dark at night
    const cu = env.clouds.material.uniforms;
    cu.uCover.value = W.cover;
    const lit = L.sunCol.clone().multiplyScalar((0.25 + 0.75 * L.up) * (1 - 0.45 * W.cover)).add(new THREE.Color(0.35, 0.37, 0.4).multiplyScalar(W.cover * 0.6));
    const cloudDay = 0.012 + 0.988 * Math.pow(L.day, 1.3);
    // (fair-weather cloud is brighter than the blue round it, white in the sun; an overcast is a grey lid)
    const cloudK = 1.8 - 0.75 * W.cover;
    cu.uLit.value.copy(lit).multiplyScalar(cloudDay * cloudK);
    cu.uShade.value.setRGB(0.66, 0.68, 0.72).multiplyScalar((1 - 0.35 * W.cover) * cloudDay * 0.9 * cloudK);
    // smoke and dust are lit like everything else
    for (const m of env.particleMats) {
      m.uniforms.sunCol.value.copy(smokeSun).multiply(sun.color).multiplyScalar(sun.intensity / 3.8);
      if (m.uniforms.sunDir) m.uniforms.sunDir.value.copy(lightDir);
      m.uniforms.ambCol.value.copy(ambBase).multiplyScalar(L.hemiI / 0.5);
      m.uniforms.fogDensity.value = fogD;
    }
    env.grass.material.userData.uGlow.value = L.up * W.sun;
    env.grass.material.userData.uSnow.value = W.snow || 0;
    uWet.value = W.wet || 0; uSnow.value = W.snow || 0;
    groundDome.material.color.setRGB(0.045, 0.052, 0.029).multiplyScalar(0.05 + 0.95 * L.day);
    cloudDome.material.color.copy(cu.uShade.value);
    cloudDome.material.opacity = W.cover * 0.85;
    // the sky's light on everything: redrawn when the sun has moved a little or the weather changed
    const key = `${weather}|${Math.round(elev * 2)}|${Math.round(az / 2)}`;
    if (key !== envKey) { envKey = key; redrawEnv(); }
    sk.changed = true;
  };
  env.setSky({});

  const sunView = new THREE.Vector3();
  // The shadow map covers only a few metres, so it follows whatever the camera is looking at.
  // Returns true when it moved far enough (or the light moved) to need redrawing.
  const lastFocus = new THREE.Vector3(1e9, 0, 0);
  // The sun's shadows cover a square round what you are looking at, sized to the view: 14 m across for a
  // close look at the gun (fine enough for the sights and the men's hands), out to about 600 m for the
  // battery or the landscape, so the other guns, the men, the houses and the trees all cast theirs. The
  // size moves in steps, so the map isn't redrawn for every small move of the camera.
  let shadowHalf = 7;
  env.shadowFocus = (p, camDist = 10) => {
    const want = THREE.MathUtils.clamp(camDist * 1.15, 7, 300);
    const half = Math.abs(want - shadowHalf) / shadowHalf > 0.25 ? Math.pow(1.25, Math.round(Math.log(want) / Math.log(1.25))) : shadowHalf;
    const resized = half !== shadowHalf;
    if (resized) {
      shadowHalf = half;
      sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half;
      const texel = (2 * half) / sun.shadow.mapSize.x;
      sun.shadow.normalBias = 0.02 + texel * 1.2;
      sun.shadow.radius = half > 40 ? 1.5 : 3;
    }
    // (far enough back along the light, and deep enough, for everything in the square: a low sun lays
    // the square out along its own direction)
    const back = 60 + half * 1.3;
    sc.near = 1; sc.far = back + half * 1.6 + 60;
    if (resized) sc.updateProjectionMatrix();
    sun.target.position.set(p.x, H(p.x, p.z), p.z);
    uFar.uNearSh.value.set(p.x, p.z, half);
    sun.position.copy(lightDir).multiplyScalar(back).add(sun.target.position);
    const lightMoved = sk.changed;
    sk.changed = false;
    if (!resized && !lightMoved && lastFocus.distanceToSquared(sun.target.position) < 1e-6) return false;
    lastFocus.copy(sun.target.position);
    return true;
  };
  // put the close-up grass round a gun (sites: every gun near it, cleared and trampled round)
  env.placeGrass = (x, z, yaw, sites) => {
    uGrassC.value.set(x - Math.sin(yaw) * 1.5, z + Math.cos(yaw) * 1.5);
    env.grass.place(uGrassC.value.x, uGrassC.value.y, sites);
  };
  const precipLight = new THREE.Color();
  // How much of the light from b reaches a (optical depth: the light is exp(−that)), through the haze and
  // the weather's layer, as they are drawn (above): for the observers' lines of sight (src/ops.js).
  env.opticalDepth = (a, b) => {
    const D = a.distanceTo(b), fd = scene.fog.density;
    const h0 = Math.max(0, a.y - FOG_REF - 25) / FOG_HS, r = (b.y - a.y) / FOG_HS;
    const K = THREE.MathUtils.clamp(Math.exp(-h0) * (Math.abs(r) < 1e-3 ? 1 : (1 - Math.exp(-r)) / r), 0.2, 2.2);
    return fd * fd * D * D * K + fxMistTau(a, b);
  };
  // How much water stands on the ground round (x, z) in rain, 0 to 1, for the sound of the drops on it: the
  // trodden and blasted ground round the guns, the roads, tracks and paths (where the ground's shader puts
  // most of its puddles), and a little in the hollows anywhere. Taken at five points, again only when (x, z)
  // has moved a metre.
  let swKey = '', swVal = 0;
  env.standingWater = (x, z) => {
    const key = `${Math.round(x)},${Math.round(z)}`;
    if (key === swKey) return swVal;
    swKey = key;
    if (MAP.dry) return (swVal = 0);
    let sum = 0;
    for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const px = x + dx, pz = z + dz, w = wearAt(px, pz);
      sum += Math.max(wornAt(px, pz), w.path, w.blast, nearRoad(px, pz) < 2 ? 1 : 0, nearFootpath(px, pz) < 1 ? 0.8 : 0);
    }
    return (swVal = 0.2 + 0.6 * sum / 5);
  };
  // What the wind rustles on the ground round (x, z), for its sound (src/audio.js): grass, 0 (bare earth,
  // mud, the roads and the trodden ground round the guns) to 1 (hay grass or standing corn), less where snow
  // lies on it; and crisp, the share of it that is dry and stiff (the ripening corn of the summer, the
  // bleached grazing of the dry hills). Taken at five points, again only when (x, z) has moved 2 m. (How
  // much each crop gives is ASSUMED.)
  const CORN = !!MAP.summer && !MAP.dry;
  const COVER = [];
  COVER[FIELD.PASTURE] = 0.5; COVER[FIELD.MEADOW] = 0.85; COVER[FIELD.STUBBLE] = CORN ? 1 : 0.3; COVER[FIELD.PLOUGHED] = 0.05;
  COVER[FIELD.FALLOW] = 0.6; COVER[FIELD.WOOD] = 0.4; COVER[FIELD.VILLAGE] = 0.3;
  const cov = { x: 1e9, z: 1e9, bed: 0, grass: 0, crisp: 0 };
  env.groundCover = (x, z) => {
    if (Math.hypot(x - cov.x, z - cov.z) >= 2) {
      cov.x = x; cov.z = z;
      let g = 0, crisp = 0;
      for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) {
        const px = x + dx, pz = z + dz, t = fields.typeAt(px, pz), w = wearAt(px, pz);
        const bare = Math.max(wornAt(px, pz), w.path, w.blast, nearRoad(px, pz) < 2 ? 1 : 0, nearFootpath(px, pz) < 1 ? 0.8 : 0);
        const k = (COVER[t] ?? 0.4) * (1 - bare) * (MAP.dry ? 0.6 : 1);
        g += k;
        if (MAP.dry || (CORN && t === FIELD.STUBBLE)) crisp += k;
      }
      cov.bed = g / 5; cov.crisp = g > 0 ? crisp / g : 0;
    }
    cov.grass = cov.bed * (1 - 0.8 * FX.wx[1]);
    return cov;
  };
  env.rainNow = 0;
  let lastT = null, windLow = Math.hypot(WIND.x, WIND.z);
  env.update = (t, blast, camera, px = 1) => {
    // the mist's banks and the showers drifting with the wind
    const dt = lastT === null ? 0 : THREE.MathUtils.clamp(t - lastT, 0, 1);
    lastT = t;
    const Ly = sk.W.layer, cp = camera.position;
    if (Ly) { FX.mist[2] += WIND.x * Ly.drift * dt; FX.mist[3] += WIND.z * Ly.drift * dt; }
    FX.wx[2] = t;
    // how thick it is where you stand: the sky veiled by it overhead, and how hard it rains or snows
    const here = Ly ? fxPatch(cp.x, cp.z) : 1;
    // the mist in the low ground at dawn (src/lowmist.js), for the sun, the weather, the wind (steadied over
    // some seconds, so it does not breathe with every gust) and the air; drifting on the wind
    windLow += (Math.hypot(WIND.x, WIND.z) - windLow) * Math.min(1, dt / 6);
    env.mistLow = lowMistNow({ elev: sk.elev, az: sk.az, weather: sk.weather, wind: windLow, tempF: AIR.tempF });
    lowMistDrift(WIND.x, WIND.z, dt);
    const up = (Ly ? Ly.k * Ly.hs * Math.exp(-Math.max((cp.y - FOG_REF) / Ly.hs, -1.5)) * here : 0) + lowMistUp(cp);
    skyLight.uMistUp.value = up;
    env.clouds.material.uniforms.uMistUp.value = up;
    FX.wx[3] = THREE.MathUtils.clamp(0.4 + 0.4 * here, 0.5, 1);
    // (how hard it is raining here, for the water's rings and the sound of the rain: none in snow)
    env.rainNow = sk.W.precip === 'rain' ? FX.wx[3] : 0;
    updateWater(env.rainNow, cp);
    env.grass.material.userData.uTime.value = t;
    // from far off the blades have shrunk away to nothing, so don't draw them at all
    env.grass.setVisible(Math.hypot(camera.position.x - uGrassC.value.x, camera.position.z - uGrassC.value.y) < 330);
    if (camera) env.grass.material.userData.uSunView.value.copy(sunView.copy(sunDir).transformDirection(camera.matrixWorldInverse));
    if (blast) {
      env.grass.material.userData.uBlastPos.value.copy(blast.pos);
      env.grass.material.userData.uBlastTime.value = blast.time;
    }
    env.clouds.material.uniforms.uTime.value = t;
    const L = sk.L;
    night.update(camera, 1 - L.day, sk.W.cover, px);
    precipLight.setRGB(0.75, 0.78, 0.82).multiplyScalar(0.08 + 0.92 * L.day);
    precip.update(sk.W.precip, t, camera, WIND, precipLight, renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)), FX.wx[3]);
  };
  return env;
}

function ribbon(curve, width, segs) {
  const pos = [], idx = [];
  const p = new THREE.Vector3(), tng = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, tng);
    side.set(-tng.z, 0, tng.x).normalize().multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y, p.z - side.z, p.x + side.x, p.y, p.z + side.z);
    if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // normals may face down depending on winding; force up
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

// Instanced grass blades, displaced entirely in the vertex shader (wind + muzzle blast).
// Two rings share one material: a dense inner field round the gun and a coarser outer ring
// that carries real blades out to ~110 m, where the field colour of the ground takes over.
function bladeGeometry(seg) {
  const base = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [], nrm = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pos.push(-0.5, t, 0, 0.5, t, 0);
    uv.push(0, t, 1, t);
    nrm.push(0, 1, 0, 0, 1, 0);
    if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return geo;
}

// Scatter blades over an annulus sector round (cx, cz). sites: guns standing in the grass
// [{ x, z, yaw }]; the ground under each carriage, crate and the rounds is kept clear, and the grass
// round each gun is trampled.
const SECTORS = 12;
function scatterSector(geo, count, cx, cz, rMin, rMax, a0, a1, sites, { width, height, fadeIn = 0, fadeOut = rMax, accept, densAt }) {
  const offsets = geo.attributes.aOffset.array, params = geo.attributes.aParams.array;
  const local = sites.map((s) => ({ x: s.x, z: s.z, c: Math.cos(s.yaw || 0), s: Math.sin(s.yaw || 0) }));
  const clear = (lx, lz) => (Math.abs(lx) < 0.35 && lz > -0.2 && lz < 3.3)                 // trail
    || (Math.abs(Math.abs(lx) - 0.82) < 0.1 && Math.abs(lz) < 0.25)                         // wheel contact
    || (lx > 1.2 && lx < 2.5 && lz > 0.4 && lz < 2.6);                                     // rounds on the tarpaulin
  let n = 0, guard = 0;
  while (n < count && guard++ < count * 8) {
    const r = Math.sqrt(rMin * rMin + Math.random() * (rMax * rMax - rMin * rMin));
    if (accept && Math.random() > accept(r)) continue;       // thinning out towards the ring's edge
    const a = a0 + Math.random() * (a1 - a0);
    let x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    // grass grows in tufts: most blades are drawn in towards the middle of the tuft they stand in
    // (one to a 0.9 m cell, its middle anywhere in the cell, some cells with none), the rest left between
    // them. The cells are on a grid turned off the axes, and the tufts placed anywhere in them, so they do
    // not stand in rows down the line of fire (as they did, like a sown crop, when kept near the cells' middles)
    if (Math.random() < 0.7) {
      const C = 0.9, ca = 0.8253, sa = 0.5646;                        // (the grid turned about 34°)
      const u = x * ca + z * sa, w = -x * sa + z * ca, gx = Math.floor(u / C), gz = Math.floor(w / C);
      const fr = (v) => v - Math.floor(v);
      const hx = fr(Math.sin(gx * 127.1 + gz * 311.7) * 43758.5453), hz = fr(Math.sin(gx * 269.5 + gz * 183.3) * 43758.5453);
      const hk = fr(Math.sin(gx * 419.2 + gz * 71.9) * 43758.5453);
      if (hk > 0.22) {                                               // (about one cell in five has no tuft)
        const tu = (gx + hx) * C, tw = (gz + hz) * C, tx = tu * ca - tw * sa, tz = tu * sa + tw * ca;
        const k = (0.3 + 0.5 * hk) * (0.7 + Math.random() * 0.4);
        x += (tx - x) * k; z += (tz - z) * k;
      }
    }
    if (onEmplacement(x, z)) continue;   // (not on the parapets or the platforms)
    if (nearRoad(x, z) < -0.4) continue;   // (nor on the roads: src/roads.js)
    if (nearFootpath(x, z) < 0.4 + Math.random() * 0.35) continue;   // (nor on the paths up to the OPs: src/footpaths.js)
    const worn = wornAt(x, z), wr = wearAt(x, z);
    if (Math.random() < worn * 0.8) continue;   // (and little left in the pits, trodden away)
    if (Math.random() < wr.path * 0.9 + wr.blast * 0.3) continue;   // (worn away along the paths, and blown away in front of the muzzles: src/wear.js)
    let trampled = 0, skip = false;
    for (const s of local) {
      const dx = x - s.x, dz = z - s.z;
      if (dx * dx + dz * dz > 30) continue;
      const lx = s.c * dx - s.s * dz, lz = s.s * dx + s.c * dz;      // into the gun's own frame
      if (clear(lx, lz)) { skip = true; break; }
      trampled = Math.max(trampled, 1 - Math.hypot(lx * 0.9, (lz - 1.6) * 0.7) / 3.6);
    }
    if (skip) continue;
    const fin = fadeIn > rMin ? THREE.MathUtils.smoothstep(r, rMin, fadeIn) : 1;
    const fout = 1 - THREE.MathUtils.smoothstep(r, fadeOut, rMax);
    let h = (height[0] + Math.random() * (height[1] - height[0])) * (1 - trampled * 0.7) * (1 - worn * 0.6) * (1 - wr.path * 0.5) * (1 - wr.blast * 0.6) * (0.25 + 0.75 * fin) * fout;
    if (Math.random() < 0.04) h *= 1.7; // occasional seed heads / tall tufts
    // y carries the field's density here (blades per m²), which the shader uses to thin blades with distance
    offsets[n * 3] = x; offsets[n * 3 + 1] = densAt ? densAt(r) : 1; offsets[n * 3 + 2] = z;
    geo.attributes.aGround.array[n] = H(x, z);
    params[n * 4] = Math.random() * Math.PI * 2;
    params[n * 4 + 1] = h;
    params[n * 4 + 2] = width[0] + Math.random() * (width[1] - width[0]);
    params[n * 4 + 3] = Math.random();
    n++;
  }
  geo.instanceCount = n;
  geo.attributes.aOffset.needsUpdate = geo.attributes.aParams.needsUpdate = geo.attributes.aGround.needsUpdate = true;
  // a bounding sphere round the sector, so it is skipped when out of view
  const am = (a0 + a1) / 2, rm = (rMin + rMax) / 2;
  const c = new THREE.Vector3(cx + Math.cos(am) * rm, H(cx + Math.cos(am) * rm, cz + Math.sin(am) * rm) + 0.2, cz + Math.sin(am) * rm);
  let rad = 0;
  for (const rr of [rMin, rMax]) for (const aa of [a0, am, a1]) { const px = cx + Math.cos(aa) * rr, pz = cz + Math.sin(aa) * rr; rad = Math.max(rad, c.distanceTo(new THREE.Vector3(px, H(px, pz), pz))); }
  geo.boundingSphere = new THREE.Sphere(c, rad + 1.5);
}

function buildGrass(scene) {
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const rings = [
    // (in dry country thin and sparse: wiry tussocks on bare ground)
    { seg: 4, count: Math.round((isMobile ? 60000 : 180000) * (MAP.dry ? 0.3 : 1)), rMin: 0, rMax: 34, o: { width: [0.016, 0.034], height: MAP.dry ? [0.1, 0.26] : [0.14, 0.34] } },
    { seg: 3, count: Math.round((isMobile ? 40000 : 110000) * (MAP.dry ? 0.3 : 1)), rMin: 27, rMax: 115, o: { width: [0.03, 0.06], height: MAP.dry ? [0.1, 0.28] : [0.16, 0.38], fadeIn: 30, fadeOut: 80 } },
  ];
  // The dense inner field thins out gradually from 16 m to 34 m rather than stopping at a hard edge.
  const sstep = THREE.MathUtils.smoothstep;
  const innerP = (r) => 1 - sstep(r, 16, 34);
  let area = 0;
  for (let r = 0.025; r < 34; r += 0.05) area += innerP(r) * 2 * Math.PI * r * 0.05;
  const rhoOut = rings[1].count / (Math.PI * (115 * 115 - 27 * 27));
  const densAt = (r) => (rings[0].count * innerP(r)) / area + (r >= 27 ? rhoOut : 0);
  rings[0].o.accept = innerP;
  for (const ring of rings) ring.o.densAt = densAt;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const uTime = { value: 0 };
  const uBlastPos = { value: new THREE.Vector3(0, -999, 0) };
  const uBlastTime = { value: -999 };
  const uWind = { value: new THREE.Vector2(WIND.x, WIND.z).normalize() };
  const uSunView = { value: new THREE.Vector3(0, 1, 0) };
  const uGlow = { value: 1 }, uSnowG = { value: 0 };   // sunlight through the blades; snow on them
  mat.userData = { uTime, uBlastPos, uBlastTime, uSunView, uWind, uGlow, uSnow: uSnowG };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime, uBlastPos, uBlastTime, uWind, uSunView, uGlow, uSnow: uSnowG }, windUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aOffset;
        attribute vec4 aParams;
        attribute float aGround;
        uniform float uTime; uniform vec3 uBlastPos; uniform float uBlastTime; uniform vec2 uWind;
        uniform vec2 uWindDir; uniform float uWindStr; uniform float uGustPhase; uniform float uSnow;
        varying float vH; varying float vVar; varying float vFar;
        vec2 rot2(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }`)
      .replace('#include <beginnormal_vertex>', `
        vec3 objectNormal = normalize(vec3(rot2(vec2(0.0, 1.0), aParams.x).x * 0.35, 1.0, rot2(vec2(0.0, 1.0), aParams.x).y * 0.35));`)
      .replace('#include <begin_vertex>', `
        float h = position.y;
        // from far off (the brigade view) the blades shrink away, so the dense field round the gun doesn't
        // show as a bright disc on the landscape
        vec3 base = vec3(aOffset.x, aGround, aOffset.z);
        float camD = distance(cameraPosition, base);
        float H = aParams.y * (1.0 - smoothstep(150.0, 300.0, camD));
        // Thin the blades with distance from the camera (not from the gun): close by every blade is drawn,
        // further off only about as many as the sparsest part of the field has (aOffset.y is the local
        // density, blades per m²), so the dense patch round the gun doesn't show as a disc from a distance.
        float far = smoothstep(14.0, 60.0, camD);
        float keep = exp(mix(log(200.0), log(2.6), far)) / max(aOffset.y, 0.01);
        float pick = fract(aParams.w * 7.31 + aParams.x * 0.37);
        H *= 1.0 - smoothstep(keep * 0.85, keep, pick);
        // under snow most of the grass is buried, and only the taller tufts stand out of it, bowed
        H *= 1.0 - uSnow * mix(0.5, 1.0, step(fract(aParams.w * 13.7), 0.7));
        float w = aParams.z * (1.0 - h * 0.92) * (1.0 + 0.8 * far * smoothstep(6.0, 30.0, aOffset.y));   // the fine inner blades that remain, a little wider
        vec3 p = vec3(position.x * w, h * H, 0.0);
        p.z += h * h * H * 0.35;                       // natural curl
        p.xz = rot2(p.xz, aParams.x);
        // wind: two travelling waves
        // the wind (src/wind.js): gusts sweep across the field downwind, harder and faster in a stronger wind;
        // in a near calm only the flutter is left
        float gust = sin(uGustPhase - dot(aOffset.xz, uWindDir) * 0.35) * 0.5 + 0.5;
        float flutter = sin(uTime * 4.7 + aOffset.x * 2.1 + aOffset.z * 1.7 + aParams.w * 6.28);
        float ws = clamp(uWindStr, 0.0, 2.5);
        float bend = (gust * 0.55 * ws + flutter * 0.12 * (0.35 + 0.65 * ws) + 0.25 * ws) * h * h * H;
        p.xz += uWindDir * bend * 0.9;
        // muzzle blast: a pressure wave flattens blades outward from the muzzle
        vec2 d = aOffset.xz - uBlastPos.xz;
        float dist = length(d) + 0.001;
        float age = uTime - uBlastTime;
        float front = smoothstep(dist - 1.5, dist, age * 120.0);
        float s = front * exp(-age * 1.6) * clamp(10.0 / (dist * dist + 2.0), 0.0, 1.2);
        p.xz += (d / dist) * s * h * h * H * 3.0;
        p.y *= 1.0 - min(0.6, s * 0.5 * h);
        vec3 transformed = base + p;
        vH = h; vVar = aParams.w; vFar = smoothstep(8.0, 45.0, camD);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vH; varying float vVar; varying float vFar; uniform vec3 uSunView; uniform float uGlow; uniform float uSnow;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        // soft, field-like shading: never flip for back faces, and lean towards the sun as upright blades do
        normal = normalize(normalize(vNormal) + uSunView * 0.65);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${MAP.dry ? `
        // dry country: thin, wiry grass burnt to straw, a little grey-green left at the roots
        vec3 base = mix(vec3(0.050, 0.046, 0.022), vec3(0.075, 0.062, 0.030), vVar);
        vec3 tip = mix(vec3(0.24, 0.20, 0.10), vec3(0.19, 0.16, 0.08), smoothstep(0.3, 0.6, fract(vVar * 5.3)));
        tip = mix(tip, vec3(0.12, 0.13, 0.06), smoothstep(0.88, 0.96, vVar));` : `
        vec3 base = mix(vec3(0.040, 0.062, 0.014), vec3(0.060, 0.082, 0.020), vVar);
        // mostly green tips, a deeper green in some tufts, and here and there a dry, straw-coloured blade
        vec3 tip = mix(vec3(0.13, 0.19, 0.04), vec3(0.10, 0.15, 0.035), smoothstep(0.3, 0.6, fract(vVar * 5.3)));
        tip = mix(tip, vec3(0.22, 0.19, 0.09), smoothstep(0.9, 0.97, vVar));`}
        float hh = clamp(vH, 0.0, 1.0); // MSAA can extrapolate varyings slightly outside the blade
        vec3 bladeCol = mix(base, tip, pow(hh, 0.9));
        // further off, the few blades left take the field's darker tone, rather than standing out as specks
        bladeCol = mix(bladeCol, base * 1.25, vFar * 0.7);
        bladeCol = mix(bladeCol, vec3(0.62, 0.64, 0.67), uSnow * 0.5 * smoothstep(0.4, 1.0, hh));
        diffuseColor.rgb *= bladeCol;
        // sunlight glowing through the blades when looking towards the sun
        float back = pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0);
        totalEmissiveRadiance += bladeCol * vec3(1.6, 1.45, 0.9) * back * (0.25 + hh) * 1.5 * (1.0 - 0.6 * vFar) * uGlow;`);
  };
  const meshes = [];
  for (const [ri, ring] of rings.entries()) {
    ring.sectors = [];
    for (let k = 0; k < SECTORS; k++) {
      const geo = bladeGeometry(ring.seg);
      const per = Math.ceil(ring.count / SECTORS);
      geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(per * 3), 3));
      geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(new Float32Array(per * 4), 4));
      geo.setAttribute('aGround', new THREE.InstancedBufferAttribute(new Float32Array(per), 1));
      geo.instanceCount = 0;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = ri === 0; // the outer ring is beyond the shadow map anyway
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      meshes.push(mesh);
      ring.sectors.push({ geo, per });
    }
  }
  const grass = {
    material: mat, meshes,
    place(cx, cz, sites) {
      for (const ring of rings) {
        ring.sectors.forEach((sec, k) => {
          const a0 = (k / SECTORS) * Math.PI * 2, a1 = ((k + 1) / SECTORS) * Math.PI * 2;
          scatterSector(sec.geo, sec.per, cx, cz, ring.rMin, ring.rMax, a0, a1, sites, ring.o);
        });
      }
    },
    visible: true,
    setVisible(on) { if (on === grass.visible) return; grass.visible = on; meshes.forEach((m) => (m.visible = on)); },
  };
  return grass;
}

function buildClouds(scene, sunDir) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uSun: { value: sunDir }, uCover: { value: 0.42 }, uLit: { value: new THREE.Color(1, 0.97, 0.92) }, uShade: { value: new THREE.Color(0.7, 0.72, 0.76) }, uMistUp: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      varying vec3 vW; uniform float uTime; uniform vec3 uSun; uniform float uCover; uniform vec3 uLit; uniform vec3 uShade; uniform float uMistUp;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }
      // the cloud's density at p: billowing masses (the coarse noise, its position pushed about by a finer
      // one, so the edges curl), thinning to nothing between them
      // uCover: 0 a few wisps, 0.42 fair-weather cloud, 1 overcast
      float dens(vec2 p){
        vec2 w = vec2(noise(p * 3.1 + 1.7), noise(p * 3.1 + 8.3)) - 0.5;
        float n = fbm(p + w * 0.35), d = fbm(p * 2.7 + 3.1);
        return smoothstep(0.62 - uCover * 0.62, 0.86 - uCover * 0.5, n * 0.75 + d * 0.35);
      }
      void main(){
        vec2 p = vW.xz / 2600. + vec2(uTime * 0.004, uTime * 0.0015);
        float c = dens(p);
        if (c < 0.003) discard;
        float dist = length(vW.xz - cameraPosition.xz);
        float fade = 1. - smoothstep(9000., 26000., dist);
        // Seen from below, lit from above and from the side: a point with more cloud between it and the sun
        // is in that cloud's shadow; the thick cores are darker underneath than the thin edges; and looking
        // towards the sun, the thin edges glow (the silver lining).
        vec2 toSun = normalize(uSun.xz + vec2(1e-4)) * mix(0.05, 0.02, clamp(uSun.y, 0., 1.));
        float shadowed = dens(p + toSun) * 0.7 + dens(p + toSun * 2.2) * 0.3;
        float light = clamp(1.0 - shadowed * 0.85 + c * 0.25, 0.0, 1.0);
        float core = smoothstep(0.35, 1.0, c);
        vec3 col = mix(uShade, uLit, clamp(light * (1.0 - core * 0.4) + 0.12, 0.0, 1.0));
        vec3 view = normalize(vW - cameraPosition);
        float toward = pow(max(dot(view, normalize(uSun)), 0.0), 6.0);
        col += uLit * toward * (1.0 - core) * 0.8;
        // (lost in the mist, or the rain or snow, as the sky behind is: environment.js, uMistUp)
        fade *= exp(-uMistUp / max(view.y + 0.004, 0.006));
        gl_FragColor = vec4(col, c * fade * mix(0.85, 0.97, uCover));
      }`,
  });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(Math.PI / 2), mat);
  clouds.position.y = 1800;
  clouds.renderOrder = -1;
  scene.add(clouds);
  return clouds;
}


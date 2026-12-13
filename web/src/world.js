import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Light presets for each time of day. Homepage uses "evening".
export const LIGHT = {
  evening:   { sky: '#fff4df', ground: '#b2ac85', hemi: 1.42, sun: '#ffdfa9', sunI: 2.85, env: .55 },
  morning:   { sky: '#fff7ee', ground: '#a3b08d', hemi: 1.35, sun: '#fff2dd', sunI: 2.4, env: 0.55 },
  afternoon: { sky: '#ffeccc', ground: '#9c8a62', hemi: 1.2,  sun: '#ffd9a0', sunI: 2.7, env: 0.5 },
  dusk:      { sky: '#e3b8c0', ground: '#6f5a6a', hemi: 0.9,  sun: '#ff9e70', sunI: 1.6, env: 0.35 },
  night:     { sky: '#8f8fc8', ground: '#3a3550', hemi: 0.55, sun: '#a8b4ff', sunI: 0.7, env: 0.2 },
};

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.position.set(-2.1, 4.2, 3.1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-1.2,right:1.2,top:1.25,bottom:-1.25,near:.1,far:10});
  sun.shadow.normalBias = .003;
  sun.shadow.bias = -.0003;
  sun.target.position.y = .9;
  scene.add(sun.target);
  scene.add(hemi, sun);

  const light = { ...LIGHT.evening };
  const cur = { sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), hemi: 0, sunI: 0, env: 0 };
  const tgt = { sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), hemi: 0, sunI: 0, env: 0 };
  function setPreset(obj, p) {
    obj.sky.set(p.sky); obj.ground.set(p.ground); obj.sun.set(p.sun); obj.hemi = p.hemi; obj.sunI = p.sunI; obj.env = p.env;
  }
  setPreset(cur, light); setPreset(tgt, light);
  // Lights ease toward the target every frame, so a change mid-transition never jumps.
  function updateLight(dt) {
    const k = 1 - Math.exp(-dt * 2.2);
    cur.sky.lerp(tgt.sky, k); cur.ground.lerp(tgt.ground, k); cur.sun.lerp(tgt.sun, k);
    for (const key of ['hemi', 'sunI', 'env']) cur[key] += (tgt[key] - cur[key]) * k;
    hemi.color.copy(cur.sky); hemi.groundColor.copy(cur.ground); hemi.intensity = cur.hemi;
    sun.color.copy(cur.sun); sun.intensity = cur.sunI; scene.environmentIntensity = cur.env;
  }

  function loadGarden(onProgress) {
    const draco = new DRACOLoader().setDecoderPath('./draco/');
    const loader = new GLTFLoader().setDRACOLoader(draco);
    return new Promise((resolve, reject) => {
      loader.load('./models/garden.glb', (gltf) => resolve(gltf.scene),
        (e) => e.total && onProgress(e.loaded / e.total), reject);
    });
  }

  return { renderer, scene, camera, updateLight, setTime: (t) => setPreset(tgt, LIGHT[t]), loadGarden };
}

// Promise-based tween with ease-in-out.
export function tween(duration, fn, ease = x => x < .5 ? 4*x*x*x : 1 - (2-2*x)**3/2) {
  return new Promise((resolve) => {
    let previous=performance.now(), elapsed=0;
    const step = (now) => {
      // Shader compilation can stall the first frame of an entrance.
      elapsed+=THREE.MathUtils.clamp(now-previous,0,100);
      previous=now;
      const x = Math.min(1,elapsed/duration);
      fn(ease(x));
      x < 1 ? requestAnimationFrame(step) : resolve();
    };
    requestAnimationFrame(step);
  });
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

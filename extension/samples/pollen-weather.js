import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// POLLEN WEATHER / updrafts made visible by luminous grains
const spores = 1000, curl = 0.74, rise = 0.17;
const citron = 0xf5ec94, jade = 0x9dd074, resin = 0xdf8545;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202414);
scene.fog = new THREE.FogExp2(0x202414, 0.051);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90);
camera.position.set(8, 4.9, 14);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.y = 2.8;
controls.enableDamping = true;
const vents = [[-3.2, 0.8], [0.15, -1.75], [2.85, 1.05]];
const pod = new THREE.SphereGeometry(0.70, 12, 8);
const grille = new THREE.MeshBasicMaterial({ color: 0x9d9860, wireframe: true });
const ripple = new THREE.TorusGeometry(1, 0.012, 5, 84);
for (const [x, z] of vents) {
  const mesh = new THREE.Mesh(pod, grille);
  mesh.position.set(x, 0.18, z);
  mesh.scale.y = 0.33;
  scene.add(mesh);
  for (const r of [0.95, 1.24, 1.55]) {
    const line = new THREE.Mesh(ripple, new THREE.MeshBasicMaterial({ color: 0x526447 }));
    line.position.set(x, 0, z);
    line.rotation.x = Math.PI / 2;
    line.scale.setScalar(r);
    scene.add(line);
  }
}
THREE.MathUtils.seededRandom(211);
const rand = () => THREE.MathUtils.seededRandom();
const seeds = Array.from({ length: spores }, () => [rand(), rand(), rand(), rand()]);
const positions = new Float32Array(spores * 3), colors = new Float32Array(spores * 3);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
const pollen = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.078, vertexColors: true, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }));
pollen.frustumCulled = false;
scene.add(pollen);
const palette = [citron, jade, resin].map(hex => new THREE.Color(hex)), tone = new THREE.Color();
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms * 0.001;
  for (let i = 0; i < spores; i++) {
    const [age, radius, angle, speed] = seeds[i], [x, z] = vents[i % vents.length], j = i * 3;
    const p = (age + t * rise * (0.80 + 0.39 * speed)) % 1;
    const a = angle * 2 * Math.PI + p * 8.1 * curl + t * curl;
    const spiral = (0.24 + Math.sin(Math.PI * p * 0.83) * 1.27) * (0.32 + radius);
    positions[j] = x + 2.2 * p * p + Math.cos(a) * spiral + Math.sin(p * 9 + t * 1.5) * p * 0.47;
    positions[j + 1] = (5.4 + speed * 2) * p + 0.18 * radius;
    positions[j + 2] = z + Math.sin(a) * spiral + p * p * Math.cos(t * 0.6 + z) * 0.82;
    tone.copy(palette[i % palette.length]).multiplyScalar(Math.pow(Math.sin(Math.PI * p), 0.7) * (0.25 + speed * 0.75));
    tone.toArray(colors, j);
  }
  geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
});

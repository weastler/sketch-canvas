import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// PHOSPHOR TIDE / plankton flowing through a tidal instrument
const ink = 0x030d1d, surf = 0x43f3de, deep = 0x216aff, spark = 0xdfffbd;
const speed = 0.40, ribbons = 47, grains = 88;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(ink);
const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 100);
camera.position.set(9, 7, 15);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const count = ribbons * grains;
const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
const points = new THREE.Points(geometry, new THREE.PointsMaterial({
  size: 0.048, vertexColors: true, transparent: true, opacity: 0.91,
  blending: THREE.AdditiveBlending, depthWrite: false,
}));
points.frustumCulled = false;
scene.add(points);
const rand = () => THREE.MathUtils.seededRandom();
THREE.MathUtils.seededRandom(29);
const scatter = Array.from({ length: count }, rand);
const color = new THREE.Color(), teal = new THREE.Color(surf), blue = new THREE.Color(deep), white = new THREE.Color(spark);
const guide = new THREE.GridHelper(29, 29, 0x243d55, 0x14283e);
guide.position.y = -2;
scene.add(guide);
for (const z of [-4.2, 4.2]) {
  const bar = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-7, -1.7, z), new THREE.Vector3(7, -1.7, z),
  ]), new THREE.LineBasicMaterial({ color: 0x396879 }));
  scene.add(bar);
}

new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms * 0.001 * speed;
  for (let line = 0; line < ribbons; line++) {
    const v = line / (ribbons - 1) - 0.5;
    for (let grain = 0; grain < grains; grain++) {
      const i = line * grains + grain, j = i * 3, seed = scatter[i];
      const u = (grain / grains + t * 0.14 + seed * 0.016) % 1;
      const x = (u - 0.5) * 14, z = v * 8;
      const crest = Math.sin(x * 0.75 + z * 0.61 - t * 3);
      const curl = Math.cos(x * 1.13 - z * 0.28 + t * 1.7);
      positions[j] = x;
      positions[j + 1] = crest * 0.77 + curl * (0.33 + 0.88 * Math.sin(u * Math.PI)) + (seed - 0.5) * 0.22;
      positions[j + 2] = z + 0.9 * Math.sin(x * 0.43 - t) + seed * 0.10;
      color.copy(blue).lerp(teal, (crest + 1) * 0.5).lerp(white, Math.pow(Math.max(0, curl), 9) * 0.84);
      color.multiplyScalar((0.22 + 0.78 * Math.sin(u * Math.PI)) * (0.55 + 0.45 * seed));
      color.toArray(colors, j);
    }
  }
  geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
});

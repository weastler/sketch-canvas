import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// SEED PROTOCOL / a dandelion broadcasting tiny packets into the wind
const cream = 0xffe8af, coral = 0xff8c80, stalk = 0x9d5f65;
const seedCount = 165, wind = 0.58;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a1428);
const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 80);
camera.position.set(6, 3.3, 13);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(1.3, 2.6, 0);
controls.enableDamping = true;
const head = new THREE.Vector3(-1.7, 3.45, 0);
const stem = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-3.8, -2.0, 0.1), new THREE.Vector3(-3.2, 0, 0),
  new THREE.Vector3(-2.0, 1.85, 0.25), head,
]);
scene.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 30, 0.055, 7, false), new THREE.MeshBasicMaterial({ color: stalk })));
const husk = new THREE.Mesh(new THREE.IcosahedronGeometry(0.31, 1), new THREE.MeshBasicMaterial({ color: coral, wireframe: true }));
husk.position.copy(head);
scene.add(husk);
const makeLayer = (size, color) => {
  const geo = new THREE.BufferGeometry();
  const data = new Float32Array(seedCount * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(data, 3));
  const layer = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.93, depthWrite: false }));
  layer.frustumCulled = false;
  scene.add(layer);
  return geo.attributes.position;
};
const tips = makeLayer(0.091, cream), pearls = makeLayer(0.045, coral);
const stems = new Float32Array(seedCount * 6);
const lines = new THREE.BufferGeometry();
lines.setAttribute("position", new THREE.BufferAttribute(stems, 3));
const spokes = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0xedbead, transparent: true, opacity: 0.29 }));
spokes.frustumCulled = false;
scene.add(spokes);
const golden = Math.PI * (3 - Math.sqrt(5));
const axes = Array.from({ length: seedCount }, (_, i) => {
  const y = (i / (seedCount - 1)) * 2 - 1, r = Math.sqrt(1 - y * y);
  return new THREE.Vector3(r * Math.cos(i * golden), y, r * Math.sin(i * golden));
});
const a = new THREE.Vector3(), b = new THREE.Vector3();
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms / 1000;
  for (let i = 0; i < seedCount; i++) {
    const phase = (t * 0.12 + i * 0.618) % 1;
    const flight = Math.max(0, (phase - 0.62) / 0.38);
    const direction = axes[i], sway = i * 2.4 + t * 1.5;
    b.copy(head).addScaledVector(direction, 1.25 + Math.sin(i * 8) * 0.20);
    b.x += flight * wind * 9.2;
    b.y += flight * (0.45 + i % 8 * 0.15) + Math.sin(sway) * flight * 0.27;
    b.z += Math.cos(sway) * flight * 1.2;
    a.copy(b).addScaledVector(direction, -0.85 * (1 - flight) - 0.12);
    a.toArray(stems, i * 6);
    b.toArray(stems, i * 6 + 3);
    b.toArray(tips.array, i * 3);
    a.toArray(pearls.array, i * 3);
  }
  tips.needsUpdate = pearls.needsUpdate = lines.attributes.position.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
});

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// AURORA ARRAY / magnetic curtains above a sensor lattice
const mint = 0x65ffc1, violet = 0xec62f7, horizon = 0x34c8fe;
const curtains = 4, columns = 81, layers = 23, drift = 0.48;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080c22);
scene.fog = new THREE.FogExp2(0x080c22, 0.035);
const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 95);
camera.position.set(10.5, 5.5, 18);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.y = 2.8;
controls.enableDamping = true;
const grid = new THREE.GridHelper(35, 31, 0x3e6984, 0x243452);
scene.add(grid);
const beacon = new THREE.MeshBasicMaterial({ color: horizon });
const pole = new THREE.CylinderGeometry(0.022, 0.032, 1.22, 5);
const light = new THREE.OctahedronGeometry(0.091, 0);
for (let i = 0; i < 17; i++) {
  const x = (i % 9 - 4) * 1.6, z = Math.floor(i / 9) * 6 - 4;
  const p = new THREE.Mesh(pole, beacon), tip = new THREE.Mesh(light, beacon);
  p.position.set(x, 0.6, z);
  tip.position.set(x, 1.22, z);
  scene.add(p, tip);
}
const positions = new Float32Array(curtains * columns * layers * 3);
const colors = new Float32Array(positions.length);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
const cloud = new THREE.Points(geometry, new THREE.PointsMaterial({ vertexColors: true, size: 0.069, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
cloud.frustumCulled = false;
scene.add(cloud);
const a = new THREE.Color(mint), b = new THREE.Color(violet), c = new THREE.Color();
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms * 0.001 * drift;
  let j = 0;
  for (let sheet = 0; sheet < curtains; sheet++) {
    for (let col = 0; col < columns; col++) {
      const u = col / (columns - 1), x = (u - 0.5) * 15;
      const f = x * 0.67 + t * 2.1 + sheet;
      const bottom = 2.2 + 0.55 * Math.sin(f * 0.8) + sheet * 0.37;
      const reach = 1.3 + (1.3 + 1.1 * Math.sin(f * 2.4)) * Math.sin(Math.PI * u);
      for (let row = 0; row < layers; row++, j += 3) {
        const v = row / layers;
        positions[j] = x + Math.sin(f + v * 3) * v * 0.19;
        positions[j + 1] = bottom + v * reach + 0.08 * Math.sin(f * 6 + row);
        positions[j + 2] = Math.sin(f) * 1.2 + sheet * 1.08 - 2.1 + v * v * 0.62;
        c.copy(a).lerp(b, v * 0.87 + (sheet % 2) * 0.13)
          .multiplyScalar((0.1 + 0.9 * Math.sin(Math.PI * u)) * Math.pow(1 - v, 0.72) * (0.37 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(f * 7), 2)));
        c.toArray(colors, j);
      }
    }
  }
  geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
});

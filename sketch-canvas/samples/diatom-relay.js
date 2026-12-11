import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// DIATOM RELAY / a microscopic silica shell that doubles as an antenna
const shellColor = 0x399b89, filament = 0x81c69a, copper = 0xffb56e;
const ribs = 33, perforations = 8;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x072224);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
camera.position.set(7, 4.4, 13);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
const instrument = new THREE.Group();
scene.add(instrument, new THREE.HemisphereLight(0xdcffdb, 0x184654, 2.2));
const key = new THREE.DirectionalLight(0xffdebf, 3);
key.position.set(4, 4, 5);
scene.add(key);
const bodyMat = new THREE.MeshStandardMaterial({ color: shellColor, metalness: 0.45, roughness: 0.44 });
const holeMat = new THREE.MeshStandardMaterial({ color: filament, metalness: 0.38, roughness: 0.4 });
const aura = new THREE.MeshBasicMaterial({ color: copper, transparent: true, opacity: 0.64 });
const outline = new THREE.TorusGeometry(1, 0.024, 8, 120);
for (const z of [-0.34, 0.34]) {
  for (const size of [1, 0.89]) {
    const rim = new THREE.Mesh(outline, bodyMat);
    rim.scale.set(3.65 * size, 1.56 * size, 1);
    rim.position.z = z;
    instrument.add(rim);
  }
}
const ring = new THREE.TorusGeometry(0.074, 0.018, 6, 14);
const positions = new THREE.InstancedMesh(ring, holeMat, ribs * perforations * 2);
const matrix = new THREE.Matrix4();
let index = 0;
for (let i = 0; i < ribs; i++) {
  const x = (i / (ribs - 1) - 0.5) * 6.58;
  const span = Math.sqrt(1 - Math.pow(x / 3.65, 2)) * 1.32;
  for (const side of [-1, 1]) {
    for (let j = 0; j < perforations; j++) {
      const v = (j / (perforations - 1) - 0.5) * 2;
      matrix.makeTranslation(x, v * span, side * (0.35 + 0.37 * Math.cos(v * Math.PI * 0.5) * span));
      positions.setMatrixAt(index++, matrix);
    }
  }
}
instrument.add(positions);
const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 7.2, 12), bodyMat);
antenna.rotation.z = Math.PI / 2;
instrument.add(antenna);
const wave = new THREE.TorusGeometry(1, 0.012, 5, 96);
const echoes = Array.from({ length: 4 }, () => {
  const item = new THREE.Mesh(wave, aura.clone());
  item.rotation.y = Math.PI / 2;
  instrument.add(item);
  return item;
});
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms / 1000;
  instrument.rotation.set(0.25 * Math.sin(t * 0.52), 0.34 * Math.cos(t * 0.39), -0.23 + 0.12 * Math.sin(t * 0.45));
  echoes.forEach((echo, i) => {
    const p = (t * 0.43 + i / echoes.length) % 1;
    echo.position.x = 0.9 + p * 3.3;
    echo.scale.setScalar(0.21 + p * 2.13);
    echo.material.opacity = (1 - p) * 0.54;
  });
  controls.update();
  renderer.render(scene, camera);
});

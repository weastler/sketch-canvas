import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// TELLURIC BLOOM / a mineral rosette indexing seismic waves
const cobalt = 0x4787ff, pink = 0xff84cb, gold = 0xffd586;
const facets = 465, frequency = 0.53, amplitude = 0.91;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x110d25);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90);
camera.position.set(6.5, 10.2, 10.1);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.y = 0.8;
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xe5e9ff, 0x252971, 2));
const key = new THREE.DirectionalLight(0xffe3d4, 2.1);
key.position.set(4, 8, 2);
scene.add(key);
const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.05, 5.25, 0.13, 80), new THREE.MeshStandardMaterial({ color: 0x312552, roughness: 0.8 }));
floor.position.y = -0.08;
scene.add(floor);
const grid = new THREE.GridHelper(28, 26, 0x45365a, 0x261d3c);
grid.position.y = -0.17;
scene.add(grid);
const instrument = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2, 4, 1), new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.35, flatShading: true }), facets);
instrument.frustumCulled = false;
scene.add(instrument);
const dummy = new THREE.Object3D(), color = new THREE.Color();
const pigments = [cobalt, pink, gold].map(hex => new THREE.Color(hex));
const angle = Math.PI * (3 - Math.sqrt(5));
const lattice = Array.from({ length: facets }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / facets) * 4.66, a = angle * i;
  color.copy(pigments[0]).lerp(pigments[1], 0.5 + 0.5 * Math.sin(r * 3.3 + a * 5));
  if (i % 17 === 0) color.lerp(pigments[2], 0.80);
  instrument.setColorAt(i, color);
  return { r, a, x: r * Math.cos(a), z: r * Math.sin(a) };
});
const needle = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0), new THREE.MeshBasicMaterial({ color: gold }));
scene.add(needle);
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms * 0.001 * frequency;
  for (let i = 0; i < lattice.length; i++) {
    const { r, a, x, z } = lattice[i];
    const wave = Math.pow(0.5 + 0.5 * Math.cos(r * 2.7 - t * 4.7), 2.5);
    const fan = Math.pow(0.5 + 0.5 * Math.cos(a * 5 + r - t), 1.3);
    const h = 0.13 + amplitude * (wave * 0.77 + fan * 0.36) * (1 - r * 0.12);
    dummy.position.set(x, h, z);
    dummy.scale.set(0.105 + r * 0.014, h, 0.105 + r * 0.014);
    dummy.rotation.y = a + r;
    dummy.updateMatrix();
    instrument.setMatrixAt(i, dummy.matrix);
  }
  instrument.instanceMatrix.needsUpdate = true;
  needle.position.y = 1.8 + 0.22 * Math.cos(t * 4.7);
  needle.rotation.set(t * 0.35, t, 0.4);
  controls.update();
  renderer.render(scene, camera);
});

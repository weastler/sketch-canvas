import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// SIGNAL MURMURATION / a flock bending around a relay mast
const plum = 0x1c1831, amber = 0xffba69, pearl = 0xffe1b1, pink = 0xf17c8c;
const birdCount = 1150, flockSpeed = 0.43;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(plum);
scene.fog = new THREE.FogExp2(plum, 0.04);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
camera.position.set(7.4, 5.4, 16);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.y = 1.9;
controls.enableDamping = true;
const mastMat = new THREE.MeshBasicMaterial({ color: 0x9a6f88, wireframe: true });
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.65, 5.0, 4, 8), mastMat);
mast.position.y = 2.5;
scene.add(mast);
const light = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshBasicMaterial({ color: amber }));
light.position.y = 5.1;
scene.add(light);
const ground = new THREE.GridHelper(30, 25, 0x574664, 0x332b4b);
scene.add(ground);
const wave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.015, 6, 80), new THREE.MeshBasicMaterial({ color: 0xf38b87, transparent: true }));
wave.position.y = 5.1;
wave.rotation.x = Math.PI / 2;
scene.add(wave);
const data = new Float32Array(birdCount * 6), shades = new Float32Array(data.length);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(data, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(shades, 3));
const flock = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.91, blending: THREE.AdditiveBlending, depthWrite: false }));
flock.frustumCulled = false;
scene.add(flock);
THREE.MathUtils.seededRandom(713);
const rand = () => THREE.MathUtils.seededRandom();
const birds = Array.from({ length: birdCount }, () => [rand(), rand(), rand()]);
const shade = new THREE.Color(), a = new THREE.Color(pearl), b = new THREE.Color(pink);
function flight(s, spread, lift, t, at) {
  const angle = s + t;
  const pinch = 0.66 + 0.34 * Math.sin(angle + t);
  const r = 4.1 + spread * pinch + 1.4 * Math.sin(angle * 2 + t * 2);
  data[at] = Math.cos(angle) * r;
  data[at + 1] = 2.9 + Math.sin(angle * 2 + t) * 1.29 + lift * pinch;
  data[at + 2] = Math.sin(angle) * r * 0.69 + Math.sin(angle * 3) * 0.48;
}
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms * 0.001 * flockSpeed;
  for (let i = 0; i < birds.length; i++) {
    const [u, v, w] = birds[i], s = u * Math.PI * 2, at = i * 6;
    flight(s, (v - 0.5) * 2.7, (w - 0.5) * 2, t, at);
    flight(s - 0.016 - v * 0.016, (v - 0.5) * 2.7, (w - 0.5) * 2, t, at + 3);
    shade.copy(a).lerp(b, v).multiplyScalar(0.25 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(s * 3 + t), 2));
    shade.toArray(shades, at);
    shade.multiplyScalar(0.28).toArray(shades, at + 3);
  }
  geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  const phase = (t * 0.9) % 1;
  wave.scale.setScalar(0.16 + 3 * phase);
  wave.material.opacity = (1 - phase) * 0.65;
  controls.update();
  renderer.render(scene, camera);
});

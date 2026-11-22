import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// MYCELIUM MAINFRAME / packets of light routed through living traces
const bark = 0x3b2c65, packet = 0xffb247, terminal = 0xc8aaff;
const branches = 8, forks = 4, baud = 0.22;
const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x130d20);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
camera.position.set(8.5, 11.8, 10.1);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
const paths = [];
const color = new THREE.LineBasicMaterial({ color: bark });
const cap = new THREE.MeshBasicMaterial({ color: terminal, wireframe: true });
function trace(points) {
  const curve = new THREE.CatmullRomCurve3(points);
  paths.push(curve);
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(45)), color));
  return curve;
}
const polar = (a, r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
const endpoint = new THREE.IcosahedronGeometry(0.14, 0);
for (let i = 0; i < branches; i++) {
  const a = i * (Math.PI * 2 / branches);
  const root = trace([polar(a, 0.48, 1.4), polar(a + 0.12, 2, 0.8), polar(a - 0.14, 4, 0.15), polar(a, 6.1, 0.02)]);
  for (let j = 0; j < forks; j++) {
    const start = root.getPoint(0.22 + j * 0.18);
    for (const side of [-1, 1]) {
      const angle = a + side * (0.27 + 0.055 * Math.sin(i + j));
      const end = polar(angle, 2.75 + j * 1.15, 0.15 + ((i + j) % 4) * 0.22);
      trace([start, start.clone().lerp(end, 0.48).add(polar(a + side, 0.45, 0.3)), end]);
      const node = new THREE.Mesh(endpoint, cap);
      node.position.copy(end);
      scene.add(node);
    }
  }
}
const grid = new THREE.GridHelper(17, 26, 0x362b4c, 0x241d39);
grid.position.y = -0.05;
scene.add(grid);
const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.61, 1), cap);
hub.position.y = 1.4;
scene.add(hub);
const data = new Float32Array(paths.length * 9);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(data, 3));
const pulses = new THREE.Points(geometry, new THREE.PointsMaterial({ color: packet, size: 0.115, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false }));
pulses.frustumCulled = false;
scene.add(pulses);
const point = new THREE.Vector3();
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
renderer.setAnimationLoop(ms => {
  const t = ms * 0.001;
  for (let i = 0; i < paths.length; i++) {
    for (let j = 0; j < 3; j++) {
      const phase = (t * baud * (1 + i % 5 * 0.12) + i * 0.083 + j * 0.095) % 1;
      paths[i].getPointAt(i % 7 ? phase : 1 - phase, point).toArray(data, i * 9 + j * 3);
    }
  }
  geometry.attributes.position.needsUpdate = true;
  hub.rotation.set(t * 0.34, t * 0.61, 0);
  hub.scale.setScalar(1 + Math.sin(t * 3) * 0.13);
  controls.update();
  renderer.render(scene, camera);
});

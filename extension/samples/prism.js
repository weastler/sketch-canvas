import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const stage = document.querySelector("#stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x131729);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
camera.position.set(3, 2, 4);
const renderer = new THREE.WebGLRenderer({ antialias: true });
stage.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
const prism = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.25, 0),
  new THREE.MeshNormalMaterial({ flatShading: true }),
);
scene.add(prism);
new ResizeObserver(() => {
  const width = Math.max(1, stage.clientWidth), height = Math.max(1, stage.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}).observe(stage);
renderer.setAnimationLoop(time => {
  prism.rotation.y = time / 5000;
  controls.update();
  renderer.render(scene, camera);
});

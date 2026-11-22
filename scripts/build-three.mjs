import { copyFile, mkdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const vendor = new URL("extension/vendor/", root);
await mkdir(vendor, { recursive: true });
for (const [source, name] of [
  ["build/three.module.min.js", "three.module.min.js"],
  ["build/three.core.min.js", "three.core.min.js"],
  ["examples/jsm/controls/OrbitControls.js", "OrbitControls.js"],
  ["LICENSE", "three-LICENSE.txt"],
]) {
  await copyFile(new URL(`node_modules/three/${source}`, root), new URL(name, vendor));
}

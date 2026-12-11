import test from "node:test";
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { runtimeFiles, writeRuntimePayload } from "../scripts/runtime-payload.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const exec = promisify(execFile);
const runtimePath = "com.github.copilot/extensions/sketch-canvas";

async function fixture(t) {
  const temp = await realpath(await mkdtemp(path.join(os.tmpdir(), "p5-plugin-test-")));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const sourceFiles = [
    "package.json", "LICENSE", "assets/preview.png", "packaging/plugin.json",
    "scripts/prepare-plugin.mjs", "scripts/runtime-payload.mjs",
    ...runtimeFiles.filter(file => file !== "copilot-extension.json" && file !== "LICENSE").map(file => `extension/${file}`),
  ];
  for (const file of sourceFiles) {
    await mkdir(path.dirname(path.join(temp, file)), { recursive: true });
    await copyFile(path.join(root, file), path.join(temp, file));
  }
  return {
    temp,
    target: path.join(temp, "dist", "plugin"),
    prepare: () => exec(process.execPath, [path.join(temp, "scripts", "prepare-plugin.mjs")]),
  };
}

async function listFiles(directory, prefix = "") {
  const result = [];
  for (const item of await readdir(path.join(directory, prefix), { withFileTypes: true })) {
    const file = prefix + item.name;
    if (item.isDirectory()) result.push(...await listFiles(directory, `${file}/`));
    else result.push(file);
  }
  return result.sort();
}

test("marketplace keeps the released p5 entry and adds a separate Sketch Canvas channel", async () => {
  const marketplace = JSON.parse(await readFile(path.join(root, ".github/plugin/marketplace.json"), "utf8"));
  const manifest = JSON.parse(await readFile(path.join(root, "packaging/plugin.json"), "utf8"));
  assert.equal(marketplace.name, "p5-canvas");
  assert.deepEqual(marketplace.plugins, [
    { name: "p5-canvas", source: { source: "github", repo: "weastler/p5-canvas", ref: "dist" } },
    { name: "sketch-canvas", source: { source: "github", repo: new URL(manifest.repository).pathname.slice(1), ref: "sketch-dist" } },
  ]);
});

test("plugin package contains the complete direct-install payload and safe preview", async t => {
  const { temp, target, prepare } = await fixture(t);
  assert.match((await prepare()).stdout, /Prepared Agent Plugins 1.0 package/);

  const manifest = JSON.parse(await readFile(path.join(target, "plugin.json"), "utf8"));
  const packageInfo = JSON.parse(await readFile(path.join(temp, "package.json"), "utf8"));
  assert.equal(manifest.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
  assert.equal(manifest.name, "sketch-canvas");
  assert.equal(manifest.version, packageInfo.version);
  assert.ok(manifest.keywords.includes("canvas"));
  assert.equal(manifest.extensions["com.github.copilot"].logo, "assets/preview.png");
  assert.deepEqual((await readFile(path.join(target, "assets/preview.png"))).subarray(0, 8),
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  assert.deepEqual(await listFiles(target), ["plugin.json", "LICENSE", "assets/preview.png",
    ...runtimeFiles.map(file => `${runtimePath}/${file}`)].sort());

  const direct = path.join(temp, "direct");
  await mkdir(direct);
  await writeRuntimePayload(temp, direct);
  for (const file of runtimeFiles) {
    assert.deepEqual(await readFile(path.join(target, runtimePath, file)), await readFile(path.join(direct, file)), file);
  }
  assert.ok(!runtimeFiles.includes("vendor/p5.min.js"));

  const previous = { ...manifest, version: "1.0.1", repository: "https://github.com/weastler/p5-canvas" };
  await writeFile(path.join(target, "plugin.json"), JSON.stringify(previous));
  await writeFile(path.join(temp, "extension/app.js"), "\n// updated fixture\n", { flag: "a" });
  await prepare();
  assert.deepEqual(JSON.parse(await readFile(path.join(target, "plugin.json"), "utf8")), manifest);
  assert.deepEqual(await readFile(path.join(target, runtimePath, "app.js")), await readFile(path.join(temp, "extension/app.js")));
});

test("plugin preparation refuses unknown files, symlinks, and mismatched versions", async t => {
  const { temp, target, prepare } = await fixture(t);
  await prepare();
  const privateFile = path.join(target, "private-settings.json");
  await writeFile(privateFile, '{"private":true}');
  await assert.rejects(prepare(), error => {
    assert.match(error.stderr, /unexpected file.*private-settings\.json/);
    return true;
  });
  assert.equal(await readFile(privateFile, "utf8"), '{"private":true}');
  await rm(privateFile);

  const outside = path.join(temp, "outside");
  await mkdir(outside);
  await symlink(outside, path.join(target, "linked"));
  await assert.rejects(prepare(), error => {
    assert.match(error.stderr, /unexpected file.*linked/);
    return true;
  });
  assert.deepEqual(await readdir(outside), []);
  await rm(path.join(target, "linked"));

  const packageFile = path.join(temp, "package.json");
  const packageInfo = JSON.parse(await readFile(packageFile, "utf8"));
  packageInfo.version = "999.0.0";
  await writeFile(packageFile, JSON.stringify(packageInfo));
  await assert.rejects(prepare(), error => {
    assert.match(error.stderr, /version does not match package\.json/);
    return true;
  });
});

test("publishing updates only Sketch Canvas refs and never replaces a pinned package", async t => {
  const { temp, target, prepare } = await fixture(t);
  await prepare();
  const payload = path.dirname(target);
  const direct = path.join(payload, "sketch-canvas");
  await mkdir(direct);
  await writeRuntimePayload(temp, direct);

  const remote = path.join(temp, "remote.git");
  const git = async (...args) => (await exec("git", args, { cwd: temp })).stdout.trim();
  await git("init", "--bare", remote);
  await git("init", "-b", "main");
  await git("config", "user.name", "Fixture");
  await git("config", "user.email", "fixture@example.com");
  await git("commit", "--allow-empty", "-m", "Legacy fixture");
  const legacy = await git("rev-parse", "HEAD");
  await git("tag", "dist-v1.0.1");
  await git("push", remote, "HEAD:refs/heads/dist", "refs/tags/dist-v1.0.1");
  await git("commit", "--allow-empty", "-m", "Sketch Canvas fixture");
  const source = await git("rev-parse", "HEAD");
  await git("push", remote, "HEAD:refs/heads/main");

  const manifest = JSON.parse(await readFile(path.join(target, "plugin.json"), "utf8"));
  const version = `v${manifest.version}`;
  const release = `refs/tags/sketch-${version}`;
  const moving = "refs/heads/sketch-dist";
  const pinned = `refs/tags/sketch-dist-${version}`;
  const ref = name => git("--git-dir", remote, "rev-parse", name);
  const publish = (name, sha = source) => exec(process.execPath,
    [path.join(root, "scripts/publish-dist.mjs"), remote, name, sha, payload], { cwd: temp });

  await assert.rejects(publish("refs/heads/feature"), /Expected repository URL/);
  await assert.rejects(publish("refs/tags/sketch-v0.0.1"), /version does not match/);
  await assert.rejects(publish(release), /no longer points to the built commit/);
  await git("tag", "-a", `sketch-${version}`, "-m", "Sketch Canvas fixture release");
  await git("push", remote, release);
  await publish("refs/heads/main");
  const first = await ref(moving);
  await publish("refs/heads/main");
  assert.equal(await ref(moving), first);
  await publish(release);
  const snapshot = await ref(pinned);
  assert.equal(await ref(moving), first);
  assert.equal(await ref(`${pinned}^{tree}`), await ref(`${moving}^{tree}`));
  assert.deepEqual((await git("--git-dir", remote, "ls-tree", "--name-only", pinned)).split("\n"),
    ["LICENSE", "assets", "com.github.copilot", "plugin.json", "sketch-canvas"]);
  for (const archive of [`sketch-canvas-${version}.zip`, `sketch-canvas-plugin-${version}.zip`]) {
    assert.equal((await readFile(path.join(payload, archive))).subarray(0, 4).toString("hex"), "504b0304");
  }
  await publish(release);
  assert.equal(await ref(pinned), snapshot);

  for (const file of [path.join(direct, "app.js"), path.join(target, runtimePath, "app.js")]) {
    await writeFile(file, "\n// next build\n", { flag: "a" });
  }
  await assert.rejects(publish(release), /Refusing to replace/);
  await publish("refs/heads/main", legacy);
  assert.equal(await ref(moving), first);
  await publish("refs/heads/main");
  assert.equal(await ref(`${moving}^`), first);
  assert.equal(await ref(pinned), snapshot);
  assert.equal(await ref("refs/heads/dist"), legacy);
  assert.equal(await ref("refs/tags/dist-v1.0.1"), legacy);
});

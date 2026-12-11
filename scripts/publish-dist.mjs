import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { runtimeFiles } from "./runtime-payload.mjs";

const [repo, sourceRef, sourceSha, payload] = process.argv.slice(2);
const release = /^refs\/tags\/sketch-v(\d+\.\d+\.\d+)$/.exec(sourceRef);
if (!repo || !payload || !/^[0-9a-f]{40}$/.test(sourceSha) || (!release && sourceRef !== "refs/heads/main")) {
  throw new Error("Expected repository URL, main or sketch-vX.Y.Z source ref, source commit SHA, and payload directory.");
}

const payloadRoot = path.resolve(payload);
const direct = path.join(payloadRoot, "sketch-canvas");
const plugin = path.join(payloadRoot, "plugin");
const runtimePath = "com.github.copilot/extensions/sketch-canvas";
const manifest = JSON.parse(await readFile(path.join(plugin, "plugin.json"), "utf8"));
if (manifest.name !== "sketch-canvas" || (release && manifest.version !== release[1])) {
  throw new Error("The packaged plugin ID or version does not match the publication target.");
}

const target = release ? `refs/tags/sketch-dist-v${release[1]}` : "refs/heads/sketch-dist";
const workspace = await mkdtemp(path.join(os.tmpdir(), "sketch-canvas-dist-"));
const git = (...args) => execFileSync("git", args, { cwd: workspace, encoding: "utf8" }).trim();
const remoteSha = ref => git("ls-remote", "--refs", "origin", ref).split("\t")[0];
const copy = async (base, file, prefix = "") => {
  const destination = path.join(workspace, prefix, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(base, file), destination);
};

try {
  git("init", "--quiet");
  git("remote", "add", "origin", repo);
  git("config", "user.name", "github-actions[bot]");
  git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com");

  for (const file of runtimeFiles) {
    const pluginFile = `${runtimePath}/${file}`;
    if (!(await readFile(path.join(direct, file))).equals(await readFile(path.join(plugin, pluginFile)))) {
      throw new Error(`Direct and plugin runtime payloads differ: ${file}`);
    }
    await copy(direct, file, "sketch-canvas");
    await copy(plugin, pluginFile);
  }
  for (const file of ["plugin.json", "LICENSE", "assets/preview.png"]) await copy(plugin, file);
  git("add", "--", "sketch-canvas", "com.github.copilot", "plugin.json", "LICENSE", "assets/preview.png");
  const tree = git("write-tree");

  let previous;
  if (remoteSha(target)) {
    git("fetch", "--quiet", "--no-tags", "--depth=1", "origin", target);
    previous = git("rev-parse", "FETCH_HEAD");
  }
  const unchanged = previous && git("rev-parse", `${previous}^{tree}`) === tree;
  if (release && previous && !unchanged) {
    throw new Error(`Refusing to replace ${target}: the published package differs.`);
  }
  if (release) {
    const refs = new Map(git("ls-remote", "origin", sourceRef, `${sourceRef}^{}`).split("\n")
      .map(line => line.split("\t").reverse()));
    if ((refs.get(`${sourceRef}^{}`) ?? refs.get(sourceRef)) !== sourceSha) {
      throw new Error(`${sourceRef} no longer points to the built commit.`);
    }
  }

  if (!release && remoteSha(sourceRef) !== sourceSha) {
    console.log("Skipping publication: this build is no longer the tip of main.");
  } else {
    const commit = unchanged ? previous : git("commit-tree", tree, ...(previous ? ["-p", previous] : []),
      "-m", `Build Sketch Canvas from ${sourceSha.slice(0, 7)}`, "-m", `Source: ${sourceSha}`);
    if (release) {
      const version = `v${release[1]}`;
      git("archive", "--format=zip", "-o", path.join(payloadRoot, `sketch-canvas-${version}.zip`), commit, "--", "sketch-canvas");
      git("archive", "--format=zip", "-o", path.join(payloadRoot, `sketch-canvas-plugin-${version}.zip`), commit,
        "--", "plugin.json", "LICENSE", "assets", "com.github.copilot");
    }
    if (!unchanged) git("push", "origin", `${commit}:${target}`);
    console.log(`${target} ${unchanged ? "unchanged at" : "published at"} ${commit}.`);
  }
} finally {
  await rm(workspace, { recursive: true, force: true });
}

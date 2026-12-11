import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const modules = [
  "/vendor/three.module.min.js",
  "/vendor/three.core.min.js",
  "/vendor/OrbitControls.js",
];

function runnerHtml(nonce, origin) {
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<style nonce="${nonce}">
  html,body,#stage{width:100%;height:100%;margin:0;overflow:hidden}
  canvas{display:block}
</style>
<main id="stage"></main>
<script type="importmap" nonce="${nonce}">
${JSON.stringify({ imports: {
  three: `${origin}${modules[0]}`,
  "three/addons/controls/OrbitControls.js": `${origin}${modules[2]}`,
} })}
</script>
<script nonce="${nonce}">
  (() => {
    const report = (type, message) => parent.postMessage({ type, message }, "*");
    const fail = (error, line) => {
      const message = String(error?.message ?? error).slice(0, 600);
      report("three-error", /webgl|graphics context/i.test(message)
        ? "WebGL 2 is unavailable or the graphics context failed. Enable hardware acceleration or try another host. " + message
        : (error?.name ? error.name + ": " : "") + message + (line ? " (line " + line + ")" : ""));
    };
    addEventListener("error", event => fail(event.error ?? event.message, event.lineno));
    addEventListener("unhandledrejection", event => fail(event.reason));
    addEventListener("webglcontextlost", () => report("three-error", "The WebGL context was lost. Use Restart sketch to try again."), true);
    async function run(event) {
      if (event.source !== parent || event.data?.type !== "three-run" || typeof event.data.content !== "string") return;
      removeEventListener("message", run);
      document.body.style.background = event.data.background;
      const url = URL.createObjectURL(new Blob([event.data.content, "\\n//# sourceURL=three-sketch.js\\n"], { type: "text/javascript" }));
      try { await import(url); }
      catch (error) { fail(error); }
      finally { URL.revokeObjectURL(url); }
    }
    addEventListener("message", run);
    report("three-ready");
  })();
</script></html>`;
}

export async function startThreeRunner() {
  let origin;
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.method === "GET" && req.headers.host === new URL(origin).host) {
      if (modules.includes(req.url)) {
        try {
          const content = await readFile(new URL(`.${req.url}`, import.meta.url));
          res.writeHead(200, {
            "Access-Control-Allow-Origin": "*",
            "Content-Type": "text/javascript; charset=utf-8",
          });
          return res.end(content);
        } catch (error) {
          console.error("Three.js runner:", error.message);
          return res.writeHead(503).end("Three.js module unavailable.");
        }
      }
      if (req.url === "/") {
        const nonce = randomBytes(18).toString("base64");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Content-Security-Policy", [
          "sandbox allow-scripts", "default-src 'none'",
          `script-src 'nonce-${nonce}' blob: ${modules.map(url => origin + url).join(" ")}`,
          `style-src 'nonce-${nonce}'`, "img-src data: blob:", "connect-src 'none'", "worker-src 'none'",
          "form-action 'none'", "base-uri 'none'",
        ].join("; "));
        return res.end(runnerHtml(nonce, origin));
      }
    }
    res.writeHead(404).end("Not found.");
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
  return {
    url: `${origin}/`,
    close: () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }),
  };
}

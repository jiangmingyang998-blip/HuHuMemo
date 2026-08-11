const cp = require("child_process");
const fs = require("fs");
const path = require("path");

const cwd = process.cwd();
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => key.toLowerCase() !== "path")
);

env.Path = process.env.Path || process.env.PATH || "";
Object.assign(env, {
  EXPO_NO_TELEMETRY: "1",
  EXPO_HOME: path.join(cwd, ".expo-home"),
  TEMP: path.join(cwd, ".tmp"),
  TMP: path.join(cwd, ".tmp"),
  TMPDIR: path.join(cwd, ".tmp")
});

fs.mkdirSync(env.EXPO_HOME, { recursive: true });
fs.mkdirSync(env.TEMP, { recursive: true });
fs.rmSync(path.join(cwd, "dist"), { recursive: true, force: true });

const result = cp.spawnSync(
  process.platform === "win32" ? "cmd.exe" : path.join(cwd, "node_modules", ".bin", "expo"),
  process.platform === "win32"
    ? ["/d", "/c", "node_modules\\.bin\\expo.cmd export -p web --output-dir dist"]
    : ["export", "-p", "web", "--output-dir", "dist"],
  {
    cwd,
    env,
    stdio: "inherit"
  }
);

if (result.error) {
  console.error(result.error);
}

if (result.status === 0) {
  const htmlPath = path.join(cwd, "dist", "index.html");
  let html = fs.readFileSync(htmlPath, "utf8");

  html = html.replace('<html lang="en">', '<html lang="zh-CN">');
  html = html.replace(
    /<meta name="viewport"[^>]*>/,
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
  );

  const pwaHead = `
    <meta name="description" content="&#22902;&#40644;&#12289;&#22902;&#30333;&#12289;&#27973;&#31881;&#39118;&#26684;&#30340;&#20010;&#20154;&#29983;&#27963;&#12289;&#20859;&#23456;&#12289;&#32463;&#27982;&#21644;&#24037;&#20316;&#35760;&#24405; PWA&#12290;">
    <meta name="theme-color" content="#FFF8E6">
    <meta name="background-color" content="#FFF8E6">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="&#20010;&#20154;&#24037;&#20316;&#21488;">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">
    <meta name="format-detection" content="telephone=no">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
    <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon.png">
    <style id="pwa-safe-area">
      html, body, #root {
        min-height: 100%;
        background: #FFF8E6;
      }
      #root {
        box-sizing: border-box;
        padding-top: env(safe-area-inset-top);
        padding-right: env(safe-area-inset-right);
        padding-bottom: env(safe-area-inset-bottom);
        padding-left: env(safe-area-inset-left);
      }
      * {
        box-sizing: border-box;
        -webkit-tap-highlight-color: rgba(247, 175, 201, 0.22);
      }
    </style>
  `;

  if (!html.includes('rel="manifest"')) {
    html = html.replace("</head>", `${pwaHead}\n  </head>`);
  }

  if (!html.includes('id="pwa-safe-area"')) {
    html = html.replace("</head>", `${pwaHead}\n  </head>`);
  }

  fs.writeFileSync(htmlPath, html);

  const serverDir = path.join(cwd, "dist", "server");
  fs.mkdirSync(serverDir, { recursive: true });
  fs.writeFileSync(
    path.join(serverDir, "index.js"),
    `export default {
  async fetch(request, env) {
    if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
      return new Response("Static asset binding is unavailable.", { status: 500 });
    }

    const url = new URL(request.url);
    const assetResponse = await fetchAsset(env, request, [
      url.pathname,
      "/dist" + url.pathname
    ]);
    if (assetResponse.status !== 404) {
      return assetResponse;
    }

    const accept = request.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return fetchAsset(env, request, ["/index.html", "/dist/index.html"]);
    }

    return assetResponse;
  }
};

async function fetchAsset(env, request, paths) {
  for (const path of paths) {
    const response = await env.ASSETS.fetch(new Request(new URL(path, request.url), request));
    if (response.status !== 404) {
      return response;
    }
  }

  return new Response("Not found", { status: 404 });
}
`
  );
}

process.exit(result.status ?? 1);

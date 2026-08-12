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
  process.execPath,
  [path.join(cwd, "node_modules", "expo", "bin", "cli"), "export", "-p", "web", "--output-dir", "dist"],
  {
    cwd,
    env,
    stdio: "inherit"
  }
);

if (result.error) {
  console.error(result.error);
}

function walkFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return walkFiles(fullPath);
    }
    return [fullPath];
  });
}

function mimeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8"
  }[ext] || "application/octet-stream";
}

function createEmbeddedWorker(distDir) {
  const assets = {};
  for (const filePath of walkFiles(distDir)) {
    const relativePath = path.relative(distDir, filePath).replace(/\\/g, "/");
    if (relativePath.startsWith("server/")) {
      continue;
    }
    const publicPath = `/${relativePath}`;
    assets[publicPath] = {
      b: fs.readFileSync(filePath).toString("base64"),
      c: publicPath === "/index.html" || publicPath === "/sw.js"
        ? "no-cache"
        : "public, max-age=31536000, immutable",
      m: mimeFor(filePath)
    };
  }

  return `const ASSETS = ${JSON.stringify(assets)};
const BODY_CACHE = new Map();

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = normalizePath(url.pathname);
    let asset = ASSETS[path];

    const accept = request.headers.get("accept") || "";
    if (!asset && accept.includes("text/html")) {
      asset = ASSETS["/index.html"];
    }

    if (!asset) {
      return new Response("Not found", { status: 404 });
    }

    return createAssetResponse(path, asset);
  }
};

function normalizePath(pathname) {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    decoded = pathname;
  }

  if (decoded.startsWith("/dist/")) {
    decoded = decoded.slice(5);
  }
  if (decoded === "/" || decoded.endsWith("/")) {
    return "/index.html";
  }
  return decoded;
}

function createAssetResponse(path, asset) {
  let body = BODY_CACHE.get(path);
  if (!body) {
    body = Uint8Array.from(atob(asset.b), (char) => char.charCodeAt(0));
    BODY_CACHE.set(path, body);
  }

  const headers = new Headers({
    "cache-control": asset.c,
    "content-type": asset.m
  });

  if (path === "/sw.js") {
    headers.set("service-worker-allowed", "/");
  }

  return new Response(body, { headers });
}
`;
}

function mirrorExpoAssetsToPlainPath(distDir) {
  const expoStaticDir = path.join(distDir, "_expo", "static");
  if (!fs.existsSync(expoStaticDir)) return;

  for (const filePath of walkFiles(expoStaticDir)) {
    const relativePath = path.relative(expoStaticDir, filePath);
    const targetPath = path.join(distDir, "assets", relativePath);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.copyFileSync(filePath, targetPath);
  }
}

function inlineWebEntrypoint(html, distDir) {
  const scriptMatch = html.match(/<script\s+src="([^"]*entry-[^"]+\.js)"\s+defer><\/script>/);
  if (!scriptMatch) return html;

  const scriptSrc = scriptMatch[1];
  const scriptPath = path.join(distDir, scriptSrc.replace(/^\//, ""));
  if (!fs.existsSync(scriptPath)) return html;

  const script = fs
    .readFileSync(scriptPath, "utf8")
    .replace(/<\/script/gi, "<\\/script");

  return html.replace(
    scriptMatch[0],
    () => `<script data-inline-entry="${scriptSrc}">\n${script}\n</script>`
  );
}

const fallbackMarkup = `
    <style id="pwa-loading-fallback-style">
      #pwa-loading-fallback {
        align-items: center;
        background: #FFF8E6;
        color: #5B4636;
        display: flex;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        inset: 0;
        justify-content: center;
        padding: 24px;
        position: fixed;
        text-align: center;
        z-index: 0;
      }
      #pwa-loading-fallback strong {
        display: block;
        font-size: 22px;
        margin-bottom: 10px;
      }
      #pwa-loading-fallback span {
        color: #8B735E;
        display: block;
        font-size: 14px;
        line-height: 1.7;
        max-width: 360px;
      }
      #root:not(:empty) + #pwa-loading-fallback {
        display: none;
      }
    </style>
  `;

const fallbackBody = `
    <div id="pwa-loading-fallback" aria-live="polite">
      <div>
        <strong>个人工作台正在加载</strong>
        <span>如果这个提示一直不消失，说明当前浏览器或网络没有加载到应用文件。请换 Safari / Chrome 打开，或切换 4G/5G、Wi-Fi 后再试。</span>
      </div>
    </div>
  `;

if (result.status === 0) {
  mirrorExpoAssetsToPlainPath(path.join(cwd, "dist"));

  const htmlPath = path.join(cwd, "dist", "index.html");
  let html = fs.readFileSync(htmlPath, "utf8");

  html = html.replace(/(["'])\/_expo\/static\//g, "$1/assets/");
  html = inlineWebEntrypoint(html, path.join(cwd, "dist"));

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

  if (!html.includes('id="pwa-loading-fallback-style"')) {
    html = html.replace("</head>", `${fallbackMarkup}\n  </head>`);
  }

  if (!html.includes('id="pwa-loading-fallback"')) {
    html = html.replace("</body>", `${fallbackBody}\n  </body>`);
  }

  fs.writeFileSync(htmlPath, html);

  const serverDir = path.join(cwd, "dist", "server");
  fs.mkdirSync(serverDir, { recursive: true });
  fs.writeFileSync(
    path.join(serverDir, "index.js"),
    createEmbeddedWorker(path.join(cwd, "dist"))
  );
}

process.exit(result.status ?? 1);

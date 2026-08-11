const cp = require("child_process");
const path = require("path");

const cwd = process.cwd();
const edgePath =
  process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = Number(process.env.CDP_PORT || 9224);
const url = process.env.PREVIEW_URL || "http://127.0.0.1:8080/?verify=cdp";
const userDir = path.join(cwd, `.edge-cdp-${Date.now()}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const args = [
  "--headless",
  "--disable-gpu",
  "--disable-gpu-compositing",
  "--disable-software-rasterizer",
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--no-first-run",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDir}`,
  "--window-size=390,844",
  url
];

const evaluateExpression = `
  (async () => {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    return {
      title: document.title,
      innerWidth,
      innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth > innerWidth,
      manifest: document.querySelector('link[rel="manifest"]')?.href || null,
      theme: document.querySelector('meta[name="theme-color"]')?.content || null,
      appleCapable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content || null,
      swRegistered: Boolean(registration),
      swScope: registration?.scope || null,
      indexedDBSupported: Boolean(window.indexedDB),
      indexedDBNames: dbs.map((db) => db.name).filter(Boolean),
      hasDashboard: document.body.innerText.includes("今日工作台"),
      hasLife: document.body.innerText.includes("生活记录"),
      hasPets: document.body.innerText.includes("养宠记录"),
      hasFinance: document.body.innerText.includes("经济记录"),
      hasWork: document.body.innerText.includes("工作记录"),
      hasSettings: document.body.innerText.includes("设置"),
      hasSafeArea: document.querySelector("#pwa-safe-area")?.textContent.includes("env(safe-area-inset-bottom)") || false
    };
  })()
`;

async function main() {
  const browser = cp.spawn(edgePath, args, { stdio: "ignore" });
  try {
    await sleep(3500);
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = tabs.find((tab) => tab.type === "page") || tabs[0];
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0;
    const calls = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id && calls.has(message.id)) {
        calls.get(message.id)(message);
        calls.delete(message.id);
      }
    };
    await new Promise((resolve) => {
      ws.onopen = resolve;
    });
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const callId = ++id;
        calls.set(callId, resolve);
        ws.send(JSON.stringify({ id: callId, method, params }));
      });

    await send("Runtime.enable");
    await send("Page.enable");
    await sleep(3000);
    const result = await send("Runtime.evaluate", {
      expression: evaluateExpression,
      awaitPromise: true,
      returnByValue: true
    });
    console.log(JSON.stringify(result.result.result.value, null, 2));
    ws.close();
  } finally {
    browser.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

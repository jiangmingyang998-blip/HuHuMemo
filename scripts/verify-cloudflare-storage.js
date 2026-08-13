const cp = require("child_process");
const path = require("path");

const cwd = process.cwd();
const edgePath =
  process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = Number(process.env.CDP_PORT || 9362);
const url = process.env.PREVIEW_URL || "https://personal-workbench-133.pages.dev/";
const userDir = path.join(cwd, `.edge-cloudflare-storage-${Date.now()}`);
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

    const write = await send("Runtime.evaluate", {
      expression: `
        new Promise((resolve, reject) => {
          const request = indexedDB.open("PersonalWorkbenchLocalDB");
          request.onerror = () => reject(String(request.error));
          request.onsuccess = () => {
            const db = request.result;
            const tx = db.transaction("keyValue", "readwrite");
            tx.objectStore("keyValue").put({
              key: "cloudflare-persistence-test",
              value: JSON.stringify({ todo: "Cloudflare 待办", weight: 52.3, bill: 18.8, at: Date.now() }),
              updatedAt: new Date().toISOString()
            });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(String(tx.error));
          };
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    await send("Page.reload", { ignoreCache: false });
    await sleep(4500);

    const read = await send("Runtime.evaluate", {
      expression: `
        new Promise((resolve, reject) => {
          const request = indexedDB.open("PersonalWorkbenchLocalDB");
          request.onerror = () => reject(String(request.error));
          request.onsuccess = () => {
            const db = request.result;
            const tx = db.transaction("keyValue", "readonly");
            const get = tx.objectStore("keyValue").get("cloudflare-persistence-test");
            get.onsuccess = () => resolve(get.result || null);
            get.onerror = () => reject(String(get.error));
          };
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    const pageState = await send("Runtime.evaluate", {
      expression: `({
        title: document.title,
        hasDashboard: document.body.innerText.includes("今日工作台") || document.body.innerText.includes("浠婃棩宸ヤ綔鍙"),
        sw: Boolean(navigator.serviceWorker.controller || navigator.serviceWorker.getRegistration),
        text: document.body.innerText.slice(0, 120)
      })`,
      returnByValue: true
    });

    console.log(JSON.stringify({
      wrote: write.result.result.value,
      persisted: Boolean(read.result.result.value),
      value: read.result.result.value,
      page: pageState.result.result.value
    }, null, 2));
    ws.close();
  } finally {
    browser.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

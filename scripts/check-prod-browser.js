const cp = require("child_process");
const path = require("path");

const cwd = process.cwd();
const edgePath =
  process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = Number(process.env.CDP_PORT || 9342);
const url = process.env.PREVIEW_URL || "http://localhost:8080/";
const userDir = path.join(cwd, `.edge-cdp-check-${Date.now()}`);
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
  const logs = [];
  const failures = [];

  try {
    await sleep(3500);
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = tabs.find((tab) => tab.type === "page") || tabs[0];
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0;
    const calls = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.method === "Runtime.consoleAPICalled") {
        logs.push({
          type: message.params.type,
          text: message.params.args.map((arg) => arg.value || arg.description || "").join(" ")
        });
      }
      if (message.method === "Runtime.exceptionThrown") {
        logs.push({
          type: "exception",
          text: message.params.exceptionDetails.text
        });
      }
      if (message.method === "Network.loadingFailed") {
        failures.push({
          url: message.params.requestId,
          errorText: message.params.errorText,
          canceled: message.params.canceled
        });
      }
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
    await send("Network.enable");
    await sleep(9000);
    const result = await send("Runtime.evaluate", {
      expression: `({
        title: document.title,
        bodyText: document.body.innerText.slice(0, 300),
        rootChildren: document.getElementById("root")?.childNodes.length || 0,
        fallbackState: document.getElementById("pwa-loading-fallback")?.getAttribute("data-state") || null,
        boot: window.__PERSONAL_WORKBENCH_BOOT__ || []
      })`,
      returnByValue: true
    });
    console.log(JSON.stringify({ page: result.result.result.value, logs, failures }, null, 2));
    ws.close();
  } finally {
    browser.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

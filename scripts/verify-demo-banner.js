const cp = require("child_process");
const fs = require("fs");
const path = require("path");

const cwd = process.cwd();
const edgePath = process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const basePort = Number(process.env.CDP_PORT || 9380);
const url = process.env.PREVIEW_URL || "http://127.0.0.1:8080/";
const dbName = "PersonalWorkbenchLocalDB";
const storageKey = "personal-workbench:v1";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const makeProfile = (name) => {
  const dir = path.join(cwd, `.edge-demo-banner-${name}-${Date.now()}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const launch = async (profile, port) => {
  const browser = cp.spawn(edgePath, [
    "--headless",
    "--disable-gpu",
    "--disable-gpu-compositing",
    "--disable-software-rasterizer",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--no-first-run",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--window-size=390,844",
    url
  ], { stdio: "ignore" });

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
  await sleep(6500);
  return { browser, ws, send };
};

const close = async (session) => {
  try {
    session.ws.close();
  } catch {}
  session.browser.kill();
  await sleep(500);
};

const evaluate = async (session, expression) => {
  const result = await session.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (result.result.exceptionDetails) {
    throw new Error(result.result.exceptionDetails.text || "Runtime evaluation failed");
  }
  return result.result.result.value;
};

const bannerVisible = (session) =>
  evaluate(session, `document.body.innerText.includes("当前展示的是演示数据")`);

const pageSnapshot = (session) =>
  evaluate(session, `
    (async () => {
      const state = await new Promise((resolve) => {
        const request = indexedDB.open(${JSON.stringify(dbName)});
        request.onerror = () => resolve(null);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("keyValue", "readonly");
          const get = tx.objectStore("keyValue").get(${JSON.stringify(storageKey)});
          get.onsuccess = () => resolve(get.result ? JSON.parse(get.result.value).state : null);
          get.onerror = () => resolve(null);
        };
      });
      return {
        url: location.href,
        title: document.title,
        text: document.body.innerText.slice(0, 360),
        settings: state?.settings || null
      };
    })()
  `);

const clickText = (session, text) =>
  evaluate(session, `
    (() => {
      const matches = Array.from(document.querySelectorAll('[role="button"], button, div, span'))
        .filter((el) => (el.innerText || el.textContent || "").includes(${JSON.stringify(text)}))
        .sort((a, b) => (a.innerText || a.textContent || "").length - (b.innerText || b.textContent || "").length);
      const target = matches[0];
      if (!target) return false;
      target.click();
      return true;
    })()
  `);

const readWorkbenchState = (session) =>
  evaluate(session, `
    new Promise((resolve, reject) => {
      const request = indexedDB.open(${JSON.stringify(dbName)});
      request.onerror = () => reject(String(request.error));
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("keyValue", "readonly");
        const get = tx.objectStore("keyValue").get(${JSON.stringify(storageKey)});
        get.onsuccess = () => resolve(get.result ? JSON.parse(get.result.value).state : null);
        get.onerror = () => reject(String(get.error));
      };
    })
  `);

const injectUserTodoAndResetPrompt = (session) =>
  evaluate(session, `
    new Promise((resolve, reject) => {
      const request = indexedDB.open(${JSON.stringify(dbName)});
      request.onerror = () => reject(String(request.error));
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("keyValue", "readwrite");
        const store = tx.objectStore("keyValue");
        const get = store.get(${JSON.stringify(storageKey)});
        get.onerror = () => reject(String(get.error));
        get.onsuccess = () => {
          const payload = get.result ? JSON.parse(get.result.value) : { state: {}, version: 0 };
          const state = payload.state || {};
          state.settings = {
            ...(state.settings || {}),
            demoDataEnabled: true,
            demoDataNoticeSeen: false
          };
          state.todos = [
            {
              id: "todo-user-demo-banner-test",
              title: "用户自己新增的待办",
              description: "用于验证清除 demo 时不会误删",
              date: "2026-08-14",
              dueTime: "20:30",
              priority: "中",
              category: "测试",
              completed: false,
              note: "",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            ...(state.todos || [])
          ];
          payload.state = state;
          store.put({
            key: ${JSON.stringify(storageKey)},
            value: JSON.stringify(payload),
            updatedAt: new Date().toISOString()
          });
        };
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(String(tx.error));
      };
    })
  `);

const reload = async (session) => {
  await session.send("Page.reload", { ignoreCache: false });
  await sleep(3500);
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

async function main() {
  const results = {};

  const profileA = makeProfile("clear");
  let session = await launch(profileA, basePort);
  try {
    results.freshShowsBanner = await bannerVisible(session);
    results.freshSnapshot = await pageSnapshot(session);
    if (!results.freshShowsBanner) console.log(JSON.stringify(results, null, 2));
    assert(results.freshShowsBanner, "fresh environment did not show demo banner");

    await injectUserTodoAndResetPrompt(session);
    await reload(session);
    results.bannerBeforeClear = await bannerVisible(session);
    assert(results.bannerBeforeClear, "banner did not show before clear test");

    results.clickedClear = await clickText(session, "清空演示数据");
    assert(results.clickedClear, "clear demo button was not clickable");
    await sleep(1200);
    results.bannerAfterOneClearClick = await bannerVisible(session);
    assert(!results.bannerAfterOneClearClick, "banner still visible after one clear click");

    const stateAfterClear = await readWorkbenchState(session);
    results.demoNoticeSeen = stateAfterClear.settings.demoDataNoticeSeen === true;
    results.demoDataDisabled = stateAfterClear.settings.demoDataEnabled === false;
    results.demoTodoRemoved = !stateAfterClear.todos.some((todo) => todo.id === "todo-1");
    results.userTodoKept = stateAfterClear.todos.some((todo) => todo.id === "todo-user-demo-banner-test");
    assert(results.demoNoticeSeen && results.demoDataDisabled, "demo notice settings were not persisted");
    assert(results.demoTodoRemoved, "demo todo was not removed");
    assert(results.userTodoKept, "user todo was removed by demo clear");

    results.reloadsWithoutBanner = [];
    for (let i = 0; i < 5; i += 1) {
      await reload(session);
      results.reloadsWithoutBanner.push(!(await bannerVisible(session)));
    }
    assert(results.reloadsWithoutBanner.every(Boolean), "banner reappeared during repeated reloads");
  } finally {
    await close(session);
  }

  session = await launch(profileA, basePort + 1);
  try {
    results.reopenWithoutBanner = !(await bannerVisible(session));
    results.v1ToV2WithoutBanner = results.reopenWithoutBanner;
    assert(results.reopenWithoutBanner, "banner reappeared after browser close and reopen");
  } finally {
    await close(session);
  }

  const profileB = makeProfile("dismiss");
  session = await launch(profileB, basePort + 2);
  try {
    results.dismissFreshShowsBanner = await bannerVisible(session);
    assert(results.dismissFreshShowsBanner, "fresh dismiss profile did not show banner");
    results.clickedDismiss = await clickText(session, "知道了");
    assert(results.clickedDismiss, "dismiss button was not clickable");
    await sleep(1200);
    results.bannerAfterDismiss = await bannerVisible(session);
    assert(!results.bannerAfterDismiss, "banner still visible after dismiss");
  } finally {
    await close(session);
  }

  session = await launch(profileB, basePort + 3);
  try {
    results.dismissReopenWithoutBanner = !(await bannerVisible(session));
    assert(results.dismissReopenWithoutBanner, "banner reappeared after dismiss and reopen");
  } finally {
    await close(session);
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

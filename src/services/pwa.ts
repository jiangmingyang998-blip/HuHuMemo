export const registerPWA = () => {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  window.__PERSONAL_WORKBENCH_MARK__?.("service-worker-register-start");

  const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  const isSecure = window.location.protocol === "https:" || isLocalhost;
  if (!isSecure) {
    window.__PERSONAL_WORKBENCH_MARK__?.("service-worker-skipped-insecure");
    return;
  }

  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const activateWaitingWorker = (registration: ServiceWorkerRegistration) => {
    registration.waiting?.postMessage({ type: "SKIP_WAITING" });
  };

  const register = () => {
    navigator.serviceWorker.register("/sw.js").then((registration) => {
      window.__PERSONAL_WORKBENCH_MARK__?.("service-worker-ready", registration.scope);
      registration.update().catch(() => undefined);
      activateWaitingWorker(registration);

      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            worker.postMessage({ type: "SKIP_WAITING" });
          }
        });
      });
    }).catch((error) => {
      console.warn("Service worker registration failed", error);
      window.__PERSONAL_WORKBENCH_MARK__?.("service-worker-failed", String(error));
    });
  };

  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register, { once: true });
  }
};

export const isStandalonePWA = () => {
  if (typeof window === "undefined") return false;
  const navigatorStandalone = "standalone" in window.navigator && Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return window.matchMedia("(display-mode: standalone)").matches || navigatorStandalone;
};

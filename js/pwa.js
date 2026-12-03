// PWA: service worker (offline use), persistent storage request, install.

export function registerServiceWorker() {
  // Only available on HTTPS or localhost (not on a local network IP).
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch((err) => console.error(err));
}

// Ask the browser not to clear our data on its own. Once per session.
let persistAsked = false;

export async function requestPersistence() {
  if (persistAsked || !navigator.storage?.persist) return;
  persistAsked = true;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // fine if it fails: that's what export is for
  }
}

// Whether the app runs installed (started from the home screen).
export function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

export function isIOS() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) // iPad in desktop mode
  );
}

// Android / Chrome: the browser signals when the app is installable; we keep it for our own button.
let deferredPrompt = null;
let onChange = () => {};

export function initInstallPrompt(handler) {
  onChange = handler;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    onChange();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    onChange();
  });
}

export function canPromptInstall() {
  return deferredPrompt !== null;
}

export async function promptInstall() {
  const prompt = deferredPrompt;
  if (!prompt) return;
  deferredPrompt = null;
  prompt.prompt();
  await prompt.userChoice.catch(() => {});
  onChange();
}

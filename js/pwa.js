// PWA: service worker (offline use), persistent storage request, install.

export function registerServiceWorker() {
  // Only available on HTTPS or localhost (not on a local network IP).
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch((err) => console.error(err));
}

// --- Update check: tells the user when a new version has been released ---
// The version is the CACHE name in sw.js, which is bumped with every release.
// We remember the version the app started with, and check again when the app comes back
// to the foreground (and every hour while it stays open).
const VERSION_PATTERN = /const CACHE = "([^"]+)"/;
const CHECK_EVERY = 60 * 60 * 1000;

let loadedVersion = null;
let updateAvailable = false;
let updateDismissed = false;
let onUpdate = () => {};

async function fetchVersion() {
  const response = await fetch("sw.js", { cache: "no-store" });
  if (!response.ok) return null;
  return (await response.text()).match(VERSION_PATTERN)?.[1] ?? null;
}

export async function checkForUpdate() {
  if (!loadedVersion || updateAvailable || !navigator.onLine) return;
  try {
    const version = await fetchVersion();
    if (version && version !== loadedVersion) {
      updateAvailable = true;
      onUpdate();
    }
  } catch {
    // no network: try again next time
  }
}

export function initUpdateCheck(handler) {
  onUpdate = handler;
  fetchVersion()
    .then((version) => {
      loadedVersion = version;
    })
    .catch(() => {});
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkForUpdate();
  });
  setInterval(() => {
    if (document.visibilityState === "visible") checkForUpdate();
  }, CHECK_EVERY);
}

// The notice is shown until the user updates or taps "Later" (then only in this session).
export function shouldShowUpdate() {
  return updateAvailable && !updateDismissed;
}

export function dismissUpdate() {
  updateDismissed = true;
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

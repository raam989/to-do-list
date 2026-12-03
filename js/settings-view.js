// Settings page: theme, appearance (light/dark/system), language,
// automatic History cleanup and storage status.

import { t, setLanguage, getLanguage, LANGUAGE_NAMES } from "./i18n.js";
import { applyTheme, getAccent, STYLES, MODES } from "./theme.js";
import { getSettings, updateSettings } from "./settings.js";
import { APP_VERSION } from "./version.js";

const STYLE_LABELS = { IN: "themeIndigo", "VD-mac": "themeDefault", PH: "themeOrange", YT: "themeRed", TV: "themePurple" };
const MODE_LABELS = { system: "modeSystem", light: "modeLight", dark: "modeDark" };

let onLanguageChange = () => {};
let onAutoPurgeChange = () => {};

// At start-up: apply the saved theme and language (before the list is drawn).
export function applySavedSettings() {
  const settings = getSettings();
  applyTheme({ style: settings.style, mode: settings.mode });
  setLanguage(settings.lang);
}

function change(key, value) {
  const settings = updateSettings({ [key]: value });
  if (key === "lang") {
    setLanguage(value);
    onLanguageChange();
  } else if (key === "autoPurge") {
    onAutoPurgeChange();
  } else {
    applyTheme({ style: settings.style, mode: settings.mode });
  }
  refreshSettings();
  document.querySelector(`#seg-${key} [aria-checked="true"]`)?.focus();
}

// Segmented control (Apple style). Arrow keys switch it too.
function renderSegmented(container, key, options) {
  const current = getSettings()[key];
  container.setAttribute("role", "radiogroup");
  const buttons = options.map((option) => {
    const selected = current === option.value;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "seg-btn";
    button.setAttribute("role", "radio");
    button.setAttribute("aria-checked", String(selected));
    button.tabIndex = selected ? 0 : -1;
    if (option.color) {
      const dot = document.createElement("span");
      dot.className = "seg-dot";
      dot.style.background = option.color;
      button.append(dot);
    }
    button.append(option.label);
    button.addEventListener("click", () => change(key, option.value));
    return button;
  });

  container.onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = options.findIndex((o) => o.value === getSettings()[key]);
    const next = options[(index + step + options.length) % options.length];
    change(key, next.value);
  };

  container.replaceChildren(...buttons);
}

// --- Storage: used space and persistent storage ---

const storageUsedEl = document.getElementById("storage-used");
const storagePersistEl = document.getElementById("storage-persist");
const persistBtn = document.getElementById("persist-btn");

function formatSize(bytes) {
  const mb = bytes / (1024 * 1024);
  return new Intl.NumberFormat(getLanguage(), {
    style: "unit",
    unit: "megabyte",
    maximumFractionDigits: mb < 10 ? 1 : 0,
  }).format(mb);
}

async function refreshStorage() {
  const storage = navigator.storage;
  try {
    const { usage } = await storage.estimate();
    storageUsedEl.textContent = t("storageUsed", { size: formatSize(usage || 0) });
  } catch {
    storageUsedEl.textContent = t("storageUnknown");
  }
  let persisted = false;
  try {
    persisted = await storage.persisted();
  } catch {
    // not supported
  }
  storagePersistEl.textContent = t(persisted ? "persistOn" : "persistOff");
  persistBtn.hidden = persisted || !storage?.persist;
}

export function refreshSettings() {
  renderSegmented(
    document.getElementById("seg-style"),
    "style",
    STYLES.map((style) => ({ value: style, label: t(STYLE_LABELS[style]), color: getAccent(style) }))
  );
  renderSegmented(
    document.getElementById("seg-mode"),
    "mode",
    MODES.map((mode) => ({ value: mode, label: t(MODE_LABELS[mode]) }))
  );
  renderSegmented(document.getElementById("seg-lang"), "lang", [
    { value: "system", label: t("languageSystem") },
    ...Object.keys(LANGUAGE_NAMES).map((code) => ({ value: code, label: LANGUAGE_NAMES[code] })),
  ]);
  renderSegmented(document.getElementById("seg-autoPurge"), "autoPurge", [
    { value: "off", label: t("autoPurgeOff") },
    { value: "30", label: t("autoPurge30") },
  ]);
  refreshStorage();
  document.getElementById("app-version").textContent = `v${APP_VERSION}`;
}

export function initSettings({ onLanguageChange: languageHandler, onAutoPurgeChange: purgeHandler }) {
  onLanguageChange = languageHandler;
  onAutoPurgeChange = purgeHandler;
  persistBtn.addEventListener("click", async () => {
    try {
      await navigator.storage.persist();
    } catch {
      // ignore
    }
    refreshStorage();
  });
}

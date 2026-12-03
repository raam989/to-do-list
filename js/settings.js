// Settings storage (localStorage). Small and synchronous, so the right theme and language
// show up immediately at start-up. (Tasks and photos live in IndexedDB.)

const KEY = "todolist.settings";
// hideDone: hide done tasks; autoPurge: "off" or "30" (days, History cleanup)
const DEFAULTS = { style: "IN", mode: "system", lang: "system", hideDone: false, autoPurge: "off" };

let cache = null;

export function getSettings() {
  if (!cache) {
    try {
      cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
    } catch {
      cache = { ...DEFAULTS };
    }
  }
  return cache;
}

export function updateSettings(changes) {
  cache = { ...getSettings(), ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // If the browser refuses (e.g. private mode), the setting only lasts for this session.
  }
  return cache;
}

// Small single values (e.g. dismissed tip, snoozed reminder).
export function getValue(name) {
  try {
    return localStorage.getItem(`todolist.${name}`);
  } catch {
    return null;
  }
}

export function setValue(name, value) {
  try {
    localStorage.setItem(`todolist.${name}`, String(value));
  } catch {
    // cannot be saved in private mode; ignore
  }
}

// Time of the last export (for the backup reminder).
const LAST_EXPORT_KEY = "todolist.lastExport";

export function getLastExport() {
  try {
    return Number(localStorage.getItem(LAST_EXPORT_KEY)) || null;
  } catch {
    return null;
  }
}

export function setLastExport(timestamp) {
  try {
    localStorage.setItem(LAST_EXPORT_KEY, String(timestamp));
  } catch {
    // cannot be saved in private mode; ignore
  }
}

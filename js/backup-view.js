// Backup section of the Settings page: export and import buttons, confirmation dialog.

import { t, formatDateTime } from "./i18n.js";
import * as tasks from "./tasks.js";
import { createBackup, backupToFile, saveFile, parseBackup, prepareImport } from "./backup.js";
import { getLastExport, setLastExport } from "./settings.js";
import { showToast } from "./toast.js";

const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importInput = document.getElementById("import-input");
const lastExportEl = document.getElementById("last-export");
const dialog = document.getElementById("import-dialog");
const summaryEl = document.getElementById("import-summary");
const saveFirstBtn = document.getElementById("import-save-first");
const confirmBtn = document.getElementById("import-confirm");
const cancelBtn = document.getElementById("import-cancel");

let pendingImport = null; // { tasks, photos } from the chosen file
let onImported = () => {};
let onError = console.error;

export function refreshBackup() {
  const last = getLastExport();
  lastExportEl.textContent = last ? t("lastExport", { date: formatDateTime(last) }) : t("neverExported");
}

// Export; the button is disabled meanwhile. Returns true if the backup was saved.
export async function exportNow(button) {
  button.disabled = true;
  try {
    const file = backupToFile(await createBackup());
    const saved = await saveFile(file);
    if (saved) {
      setLastExport(Date.now());
      refreshBackup();
      showToast(t("exportDone"));
    }
    return saved;
  } catch (err) {
    console.error(err);
    showToast(t("exportError"));
    return false;
  } finally {
    button.disabled = false;
  }
}

async function onFileChosen() {
  const file = importInput.files[0];
  importInput.value = "";
  if (!file) return;

  try {
    const data = parseBackup(await file.text());
    pendingImport = prepareImport(data);
  } catch (err) {
    console.error(err);
    showToast(t(err.code === "tooNew" ? "importTooNew" : "importInvalid"), undefined, undefined, 7000);
    return;
  }

  const current = tasks.getVisibleTasks().length + tasks.getDeletedTasks().length;
  summaryEl.textContent = t("importSummary", { count: pendingImport.tasks.length, current });
  saveFirstBtn.hidden = current === 0;
  saveFirstBtn.textContent = t("importSaveFirst");
  dialog.showModal();
}

async function confirmImport() {
  const data = pendingImport;
  if (!data) return;
  confirmBtn.disabled = true;
  try {
    await tasks.replaceAllTasks(data);
    dialog.close();
    onImported();
    showToast(t("importDone", { count: data.tasks.length }));
  } catch (err) {
    dialog.close();
    onError(err);
  } finally {
    confirmBtn.disabled = false;
  }
}

export function initBackup({ onImported: importedHandler, onError: errorHandler }) {
  onImported = importedHandler;
  onError = errorHandler;

  exportBtn.addEventListener("click", () => exportNow(exportBtn));
  importBtn.addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", onFileChosen);

  saveFirstBtn.addEventListener("click", async () => {
    if (await exportNow(saveFirstBtn)) saveFirstBtn.textContent = t("exportSaved");
  });
  confirmBtn.addEventListener("click", confirmImport);
  cancelBtn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    pendingImport = null;
  });
}

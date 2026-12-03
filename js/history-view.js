// History page: restore or permanently delete deleted tasks.
import { t } from "./i18n.js";
import * as tasks from "./tasks.js";
import { renderHistory, forgetPhotoUrl } from "./ui.js";
import { showToast } from "./toast.js";

const listEl = document.getElementById("history-list");
const emptyEl = document.getElementById("history-empty");
const purgeAllBtn = document.getElementById("purge-all");

let onError = console.error;

export function refreshHistory() {
  const deleted = tasks.getDeletedTasks();
  emptyEl.hidden = deleted.length > 0;
  purgeAllBtn.hidden = deleted.length === 0;
  renderHistory(listEl, deleted);
}

// Permanent delete: no confirmation dialog, an "Undo" toast instead.
async function purgeWithUndo(ids, messageKey) {
  const removed = await tasks.purgeTasks(ids);
  // Free the memory of the deleted photos' display URLs (undo creates new ones if needed).
  removed.photos.forEach((photo) => forgetPhotoUrl(photo.id));
  refreshHistory();
  showToast(t(messageKey), t("undo"), async () => {
    try {
      await tasks.reinsertTasks(removed);
      refreshHistory();
    } catch (err) {
      onError(err);
    }
  });
}

export function initHistory({ onError: handleError }) {
  onError = handleError;

  listEl.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    const id = button?.closest(".card")?.dataset.id;
    if (!id) return;
    try {
      if (button.dataset.action === "restore") {
        await tasks.restoreTask(id);
        refreshHistory();
      }
      if (button.dataset.action === "purge") {
        await purgeWithUndo([id], "taskPurged");
      }
    } catch (err) {
      onError(err);
    }
  });

  purgeAllBtn.addEventListener("click", async () => {
    try {
      await purgeWithUndo(tasks.getDeletedTasks().map((task) => task.id), "historyCleared");
    } catch (err) {
      onError(err);
    }
  });
}

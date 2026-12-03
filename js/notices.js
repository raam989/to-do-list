// Gentle notices at the top of the list: backup reminder and install tip.
// At most one is shown at a time; the reminder wins.
import { t } from "./i18n.js";
import * as tasks from "./tasks.js";
import { getLastExport, getValue, setValue } from "./settings.js";
import { isStandalone, isIOS, canPromptInstall, promptInstall, shouldShowUpdate, dismissUpdate } from "./pwa.js";
import { exportNow } from "./backup-view.js";

const DAY = 24 * 60 * 60 * 1000;
const REMIND_AFTER = 14 * DAY;
const SNOOZE = 3 * DAY;

const container = document.getElementById("notices");

function needsExportReminder(now = Date.now()) {
  const all = [...tasks.getVisibleTasks(), ...tasks.getDeletedTasks()];
  if (all.length === 0) return false;
  if (Number(getValue("reminderSnoozedUntil")) > now) return false;
  // If never exported, count from the oldest task.
  const since = getLastExport() ?? Math.min(...all.map((task) => task.createdAt));
  return now - since > REMIND_AFTER;
}

function installTipKind() {
  if (isStandalone() || getValue("installTipDismissed")) return null;
  if (tasks.getVisibleTasks().length === 0) return null; // don't nag on the very first visit
  if (canPromptInstall()) return "prompt";
  if (isIOS()) return "ios";
  return null;
}

function notice(text, actions) {
  const box = document.createElement("div");
  box.className = "notice";
  const p = document.createElement("p");
  p.className = "notice-text";
  p.textContent = text;
  const row = document.createElement("div");
  row.className = "notice-actions";
  for (const action of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = action.primary ? "btn btn-primary" : "btn";
    button.textContent = action.label;
    button.addEventListener("click", () => action.onClick(button));
    row.append(button);
  }
  box.append(p, row);
  return box;
}

function dismissInstallTip() {
  setValue("installTipDismissed", "1");
  renderNotices();
}

export function renderNotices() {
  let item = null;

  // A new version comes first: reloading the page starts it (the data stays on the device).
  if (shouldShowUpdate()) {
    item = notice(t("updateAvailable"), [
      { label: t("updateNow"), primary: true, onClick: () => location.reload() },
      {
        label: t("later"),
        onClick: () => {
          dismissUpdate();
          renderNotices();
        },
      },
    ]);
  } else if (needsExportReminder()) {
    item = notice(t("exportReminder"), [
      {
        label: t("exportButton"),
        primary: true,
        onClick: async (button) => {
          if (await exportNow(button)) renderNotices();
        },
      },
      {
        label: t("later"),
        onClick: () => {
          setValue("reminderSnoozedUntil", Date.now() + SNOOZE);
          renderNotices();
        },
      },
    ]);
  } else {
    const kind = installTipKind();
    if (kind === "prompt") {
      item = notice(t("installTip"), [
        {
          label: t("install"),
          primary: true,
          onClick: async () => {
            await promptInstall();
            renderNotices();
          },
        },
        { label: t("notNow"), onClick: dismissInstallTip },
      ]);
    } else if (kind === "ios") {
      item = notice(t("installTipIOS"), [{ label: t("gotIt"), onClick: dismissInstallTip }]);
    }
  }

  container.replaceChildren(...(item ? [item] : []));
}

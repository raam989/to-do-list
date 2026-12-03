// Entry point: wires together theme, language, data, list UI, pages and PWA features.

import { applyStaticTexts, t } from "./i18n.js";
import * as tasks from "./tasks.js";
import {
  renderList, autosize, photoUrl, cachedPhotoUrl, forgetPhotoUrl, clearPhotoUrls, expandCard, collapseCard,
  updateCardMeta, updateNoteLinks, captureLayout, animateLayout,
} from "./ui.js";
import { initSwipe } from "./swipe.js";
import { getSettings, updateSettings } from "./settings.js";
import { showToast } from "./toast.js";
import { initHistory, refreshHistory } from "./history-view.js";
import { resizeImage } from "./image.js";
import { initViewer, openViewer, closeViewer } from "./photo-viewer.js";
import { applySavedSettings, initSettings, refreshSettings } from "./settings-view.js";
import { initBackup, refreshBackup } from "./backup-view.js";
import { registerServiceWorker, requestPersistence, initInstallPrompt, initUpdateCheck } from "./pwa.js";
import { renderNotices } from "./notices.js";

// Apply saved theme/language first, so the page never flashes in the wrong colors.
applySavedSettings();
applyStaticTexts();

const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");
const errorEl = document.getElementById("error");
const form = document.getElementById("add-form");
const input = document.getElementById("add-input");
const scroller = document.querySelector(".app-main");
const photoInput = document.getElementById("photo-input");
const noResultsEl = document.getElementById("no-results");
const noticesEl = document.getElementById("notices");
const doneBar = document.getElementById("done-bar");
const doneBarText = document.getElementById("done-bar-text");
const doneBarHint = document.getElementById("done-bar-hint");
const doneToggleBtn = document.getElementById("done-toggle");
const doneClearBtn = document.getElementById("done-clear");
const searchBar = document.getElementById("search-bar");
const searchInput = document.getElementById("search-input");
const searchOpenBtn = document.getElementById("search-open");

// UI state that is not saved: which card is open, and the current search text.
let openId = null;
let searchQuery = "";

// Redraws the main list from the current data.
function refresh() {
  commitOpenCard();
  const visible = tasks.getVisibleTasks();
  const searching = searchQuery.trim() !== "";
  const hideDone = getSettings().hideDone && !searching;

  // Groups with progress counters; cards filtered by search and "hide done".
  const groups = tasks
    .groupByDay(visible)
    .map((group) => ({
      key: group.key,
      total: group.tasks.length,
      done: group.tasks.filter((task) => task.status === "done").length,
      tasks: group.tasks.filter(
        (task) => !(hideDone && task.status === "done") && tasks.matchesSearch(task, searchQuery)
      ),
    }))
    .filter((group) => group.tasks.length > 0);

  emptyEl.hidden = visible.length > 0;
  noResultsEl.hidden = !(searching && visible.length > 0 && groups.length === 0);
  renderList(listEl, groups, openId);
  renderDoneBar(visible, searching);
  noticesEl.hidden = searching;
  renderNotices();
  loadOpenPhotos().catch(showError);
}

// --- "Done tasks" bar at the end of the list ---

function renderDoneBar(visible, searching) {
  const count = visible.filter((task) => task.status === "done").length;
  doneBar.hidden = count === 0 || searching;
  if (doneBar.hidden) return;
  const hidden = getSettings().hideDone;
  doneBarText.textContent = t(hidden ? "doneHiddenCount" : "doneCount", { count });
  doneToggleBtn.textContent = t(hidden ? "showDone" : "hideDone");
  doneBarHint.textContent = t(hidden ? "doneHintHidden" : "doneHintVisible");
}

doneToggleBtn.addEventListener("click", () => {
  updateSettings({ hideDone: !getSettings().hideDone });
  refresh();
});

// Move all done tasks to History, with undo.
doneClearBtn.addEventListener("click", async () => {
  const ids = tasks.getVisibleTasks().filter((task) => task.status === "done").map((task) => task.id);
  if (ids.length === 0) return;
  try {
    await tasks.deleteTasks(ids);
    if (ids.includes(openId)) openId = null;
    refresh();
    showToast(t("tasksDeleted", { count: ids.length }), t("undo"), async () => {
      try {
        await tasks.restoreTasks(ids);
        refreshCurrentView();
      } catch (err) {
        showError(err);
      }
    });
  } catch (err) {
    showError(err);
  }
});

// --- Search ---

function openSearch() {
  searchBar.hidden = false;
  searchOpenBtn.setAttribute("aria-expanded", "true");
  searchInput.focus();
}

function closeSearch() {
  searchBar.hidden = true;
  searchOpenBtn.setAttribute("aria-expanded", "false");
  searchInput.value = "";
  searchQuery = "";
  refresh();
}

searchOpenBtn.addEventListener("click", () => (searchBar.hidden ? openSearch() : closeSearch()));
document.getElementById("search-close").addEventListener("click", closeSearch);
searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  refresh();
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeSearch();
  if (event.key === "Enter") searchInput.blur(); // hides the phone keyboard
});

function cardById(id) {
  return listEl.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
}

// Loads the photos of the open card (only those not loaded yet).
async function loadOpenPhotos() {
  const card = openId && cardById(openId);
  if (!card?.querySelector(".photo-tile img:not([src])")) return;
  const task = tasks.getTask(openId);
  if (!task) return;
  for (const photo of await tasks.getPhotos(task)) {
    const img = card.querySelector(`.photo-tile[data-photo-id="${CSS.escape(photo.id)}"] img`);
    if (img) img.src = photoUrl(photo);
  }
}

// Opens/closes a card with animation; only one card can be open at a time.
async function toggleCard(id) {
  const card = cardById(id);
  if (!card) return;
  if (openId === id) {
    flushNote(id);
    openId = null;
    updateCardMeta(card, tasks.getTask(id));
    await collapseCard(card);
    return;
  }
  const previous = openId && cardById(openId);
  if (openId) flushNote(openId);
  if (previous) {
    updateCardMeta(previous, tasks.getTask(openId));
    collapseCard(previous);
  }
  openId = id;
  const opening = expandCard(card, tasks.getTask(id));
  loadOpenPhotos().catch(showError);
  await opening;
  if (openId === id) {
    card.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function showError(err) {
  console.error(err);
  errorEl.textContent = t("errorStorage");
  errorEl.hidden = false;
}

function cardOf(node) {
  return node.closest(".card");
}

function focusInCard(id, selector) {
  listEl.querySelector(`.card[data-id="${CSS.escape(id)}"] ${selector}`)?.focus({ preventScroll: true });
}

// Marks done / not done; the card slides to its new place (done tasks sink to the bottom).
async function toggleWithAnimation(id) {
  await tasks.toggleDone(id);
  const before = captureLayout(listEl);
  refresh();
  animateLayout(listEl, before);
}

// --- New task ---

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  try {
    await tasks.addTask(title);
    requestPersistence();
    input.value = "";
    refresh();
    scroller.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    showError(err);
  }
});

// --- Card buttons: done, delete, expand, photos ---

// Soft delete (task goes to History) with an undo toast.
async function removeWithUndo(id) {
  await tasks.deleteTask(id);
  if (openId === id) openId = null;
  refresh();
  showToast(t("taskDeleted"), t("undo"), async () => {
    try {
      await tasks.restoreTask(id);
      refreshCurrentView();
    } catch (err) {
      showError(err);
    }
  });
}

// One click handler for the whole list (event delegation).
listEl.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) {
    // Clicking an empty part of the card also opens/closes it.
    const card = cardOf(event.target);
    const interactive = event.target.closest(".card-body-wrap, a, input, textarea, label, button");
    if (card && !interactive) toggleCard(card.dataset.id).catch(showError);
    return;
  }
  const id = cardOf(button)?.dataset.id;
  if (!id) return;
  try {
    switch (button.dataset.action) {
      case "toggle": {
        const focusSelector = button.classList.contains("card-check") ? ".card-check" : ".card-title";
        await toggleWithAnimation(id);
        focusInCard(id, focusSelector);
        break;
      }
      case "delete":
        await removeWithUndo(id);
        break;
      case "expand":
        await toggleCard(id);
        break;
      case "add-photo":
        // The file picker only opens from a direct user click, so nothing is awaited before it.
        photoTaskId = id;
        photoInput.value = "";
        photoInput.click();
        break;
      case "photo": {
        // All loaded photos of the card, so the viewer can page through them.
        const photos = [...cardOf(button).querySelectorAll(".photo-tile[data-photo-id]")]
          .map((tile) => ({ id: tile.dataset.photoId, url: cachedPhotoUrl(tile.dataset.photoId) }))
          .filter((photo) => photo.url);
        const index = photos.findIndex((photo) => photo.id === button.dataset.photoId);
        if (index >= 0) openViewer({ taskId: id, photos, index }, button);
        break;
      }
    }
  } catch (err) {
    showError(err);
  }
});

// --- Photos ---

let photoTaskId = null;

photoInput.addEventListener("change", async () => {
  const taskId = photoTaskId;
  const files = [...photoInput.files];
  photoInput.value = "";
  for (const file of files) {
    let resized;
    try {
      resized = await resizeImage(file);
    } catch (err) {
      console.error(err);
      showToast(t("photoError"));
      continue;
    }
    try {
      await tasks.addPhoto(taskId, resized);
      refresh();
    } catch (err) {
      showError(err);
    }
  }
});

initViewer({
  onDelete: async ({ taskId, photoId }) => {
    try {
      const removed = await tasks.removePhoto(taskId, photoId);
      forgetPhotoUrl(photoId);
      refresh();
      if (!removed) return;
      showToast(t("photoDeleted"), t("undo"), async () => {
        try {
          await tasks.restorePhoto(taskId, removed);
          refresh();
        } catch (err) {
          showError(err);
        }
      });
    } catch (err) {
      showError(err);
    }
  },
});

// --- Editing in the open card ---
// Notes are saved while typing (with a short delay); the name is saved when the field is left.

const noteTimers = new Map();

function saveNote(id, value) {
  clearTimeout(noteTimers.get(id));
  noteTimers.delete(id);
  tasks.setNote(id, value).catch(showError);
}

// Saves a pending note immediately (e.g. when the card closes).
function flushNote(id) {
  if (!noteTimers.has(id)) return;
  const note = cardById(id)?.querySelector(".card-note");
  if (note) saveNote(id, note.value);
}

// Saves what is typed in the open card (note and name) before the list is redrawn,
// otherwise the redraw would put the old text back into the fields.
function commitOpenCard() {
  const card = openId && cardById(openId);
  if (!card) return;
  flushNote(openId);
  const title = card.querySelector(".card-name")?.value.trim();
  if (title && title !== tasks.getTask(openId)?.title) {
    tasks.renameTask(openId, title).catch(showError);
  }
}

function scheduleNoteSave(id, value) {
  clearTimeout(noteTimers.get(id));
  noteTimers.set(id, setTimeout(() => saveNote(id, value), 500));
}

listEl.addEventListener("input", (event) => {
  const target = event.target;
  if (target.matches(".card-note")) {
    const card = cardOf(target);
    const id = card.dataset.id;
    autosize(target);
    scheduleNoteSave(id, target.value);
    updateNoteLinks(card, target.value);
    updateCardMeta(card, { ...tasks.getTask(id), note: target.value });
  }
});

listEl.addEventListener("change", async (event) => {
  const target = event.target;
  const card = cardOf(target);
  if (!card) return;
  const id = card.dataset.id;

  if (target.matches(".card-note")) {
    saveNote(id, target.value);
  }

  if (target.matches(".card-name")) {
    const title = target.value.trim();
    const titleButton = card.querySelector(".card-title");
    if (!title) {
      // An empty name is not saved: restore the old one.
      target.value = titleButton.textContent;
      return;
    }
    try {
      await tasks.renameTask(id, title);
      target.value = title;
      titleButton.textContent = title;
    } catch (err) {
      showError(err);
    }
  }
});

listEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.target.matches(".card-name")) {
    event.preventDefault();
    event.target.blur();
  }
});

// --- App goes to background / comes back ---

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    listEl.querySelectorAll(".card-note").forEach((note) => {
      const id = cardOf(note).dataset.id;
      if (noteTimers.has(id)) saveNote(id, note.value);
    });
  } else {
    autoPurge();
    if (!listEl.contains(document.activeElement) && document.activeElement !== searchInput) {
      // Refresh "Today/Yesterday" groups after a day change, unless the user is typing.
      refreshCurrentView();
    }
  }
});

// --- Automatic History cleanup (if enabled in Settings) ---

async function autoPurge() {
  const days = Number(getSettings().autoPurge);
  if (!days) return;
  const ids = tasks.getExpiredDeletedIds(days);
  if (ids.length === 0) return;
  try {
    const removed = await tasks.purgeTasks(ids);
    removed.photos.forEach((photo) => forgetPhotoUrl(photo.id));
    if (currentView() === "history") refreshHistory();
  } catch (err) {
    showError(err);
  }
}

// --- Swipe on cards (touch screens): left = delete, right = done ---

initSwipe(listEl, {
  onSwipeLeft: (id) => removeWithUndo(id).catch((err) => {
    showError(err);
    refresh();
  }),
  onSwipeRight: (id) => toggleWithAnimation(id).catch((err) => {
    showError(err);
    refresh();
  }),
});

// --- Pages (main list, History, Settings) ---
// The page comes from the URL hash (#history, #settings), so the phone's back button works.

const views = {
  main: document.getElementById("view-main"),
  history: document.getElementById("view-history"),
  settings: document.getElementById("view-settings"),
};
let cameFromMain = false;

function currentView() {
  const name = location.hash.slice(1);
  return name !== "main" && views[name] ? name : "main";
}

function refreshCurrentView() {
  const name = currentView();
  if (name === "history") refreshHistory();
  else if (name === "settings") {
    refreshSettings();
    refreshBackup();
  }
  else refresh();
}

function showView() {
  closeViewer();
  const name = currentView();
  for (const [key, view] of Object.entries(views)) view.hidden = key !== name;
  document.body.dataset.view = name;
  refreshCurrentView();
}

window.addEventListener("hashchange", showView);

// Links from the main list to sub-pages (History, Settings).
views.main.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => {
    cameFromMain = true;
  });
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => {
    if (cameFromMain) {
      cameFromMain = false;
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      showView();
    }
  });
});

// --- Start-up ---

initHistory({ onError: showError });
initSettings({
  // On language change every label is refreshed.
  onLanguageChange: () => {
    applyStaticTexts();
    refreshBackup();
  },
  onAutoPurgeChange: () => autoPurge(),
});
initBackup({
  onImported: () => {
    // A new list was imported: the open card and old photo URLs are no longer valid.
    openId = null;
    clearPhotoUrls();
  },
  onError: showError,
});

registerServiceWorker();
initInstallPrompt(() => renderNotices());
initUpdateCheck(() => renderNotices());

try {
  await tasks.loadTasks();
  if (tasks.getVisibleTasks().length + tasks.getDeletedTasks().length > 0) requestPersistence();
  await autoPurge();
  showView();
} catch (err) {
  showError(err);
}

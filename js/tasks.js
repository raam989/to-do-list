// Task logic: create, mark done, delete/restore, photos, search, grouping by day.
// Keeps an in-memory copy of all tasks; every change is also saved through db.js.

import * as db from "./db.js";

// All tasks in memory (loaded once at start-up).
let tasks = [];

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Fallback for non-secure (non-HTTPS) contexts.
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function findTask(id) {
  return tasks.find((t) => t.id === id);
}

export function getTask(id) {
  return findTask(id);
}

// Changes a task in memory right away, then saves it; on failure the change is rolled back.
// photoChanges can save or delete photos in the same database transaction.
async function update(id, changes, photoChanges = {}) {
  const task = findTask(id);
  if (!task) return;
  const previous = {};
  for (const key of Object.keys(changes)) previous[key] = task[key];
  Object.assign(task, changes);
  try {
    await db.write({ putTasks: [{ ...task }], ...photoChanges });
  } catch (err) {
    Object.assign(task, previous);
    throw err;
  }
}

// Updates several tasks with one save (e.g. delete all done tasks).
async function updateMany(ids, makeChanges) {
  const list = ids.map(findTask).filter(Boolean);
  const previous = list.map((task) => ({ ...task }));
  list.forEach((task) => Object.assign(task, makeChanges(task)));
  try {
    await db.write({ putTasks: list.map((task) => ({ ...task })) });
  } catch (err) {
    list.forEach((task, i) => Object.assign(task, previous[i]));
    throw err;
  }
}

export async function loadTasks() {
  tasks = await db.getAllTasks();
}

// Tasks shown on the main list (active and done).
export function getVisibleTasks() {
  return tasks.filter((t) => t.status !== "deleted");
}

// History: deleted tasks, most recently deleted first.
export function getDeletedTasks() {
  return tasks
    .filter((t) => t.status === "deleted")
    .sort((a, b) => b.deletedAt - a.deletedAt);
}

export async function addTask(title) {
  const task = {
    id: newId(),
    title,
    createdAt: Date.now(),
    status: "active",
    doneAt: null,
    deletedAt: null,
    note: "",
    photos: [],
  };
  await db.write({ putTasks: [task] });
  tasks.push(task);
  return task;
}

export function toggleDone(id) {
  const task = findTask(id);
  if (!task) return;
  return task.status === "done"
    ? update(id, { status: "active", doneAt: null })
    : update(id, { status: "done", doneAt: Date.now() });
}

// Delete = move to History (soft delete).
export function deleteTask(id) {
  return update(id, { status: "deleted", deletedAt: Date.now() });
}

// Restore puts the task back where it was: a done task stays done.
export function restoreTask(id) {
  const task = findTask(id);
  if (!task) return;
  return update(id, { status: task.doneAt ? "done" : "active", deletedAt: null });
}

export function deleteTasks(ids) {
  const now = Date.now();
  return updateMany(ids, () => ({ status: "deleted", deletedAt: now }));
}

export function restoreTasks(ids) {
  return updateMany(ids, (task) => ({ status: task.doneAt ? "done" : "active", deletedAt: null }));
}

// IDs of tasks deleted more than `days` days ago (for automatic History cleanup).
export function getExpiredDeletedIds(days, now = Date.now()) {
  const limit = days * 24 * 60 * 60 * 1000;
  return getDeletedTasks()
    .filter((task) => now - task.deletedAt > limit)
    .map((task) => task.id);
}

// --- Search: ignores case and accents (so "cafe" also finds the accented spelling) ---

function normalize(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function matchesSearch(task, query) {
  const q = normalize(query.trim());
  if (!q) return true;
  return normalize(task.title).includes(q) || normalize(task.note || "").includes(q);
}

export function renameTask(id, title) {
  return update(id, { title });
}

export function setNote(id, note) {
  return update(id, { note });
}

// --- Photos ---
// A photo: { id, taskId, blob, width, height, createdAt }. A task's `photos` list holds photo IDs.

export function getPhotos(task) {
  return db.getPhotos(task.photos || []);
}

export async function addPhoto(taskId, { blob, width, height }) {
  const task = findTask(taskId);
  if (!task) return null;
  const photo = { id: newId(), taskId, blob, width, height, createdAt: Date.now() };
  await update(taskId, { photos: [...(task.photos || []), photo.id] }, { putPhotos: [photo] });
  return photo;
}

// Deletes a photo; returns what undo needs (the photo and its position).
export async function removePhoto(taskId, photoId) {
  const task = findTask(taskId);
  if (!task) return null;
  const [photo] = await db.getPhotos([photoId]);
  const index = task.photos.indexOf(photoId);
  await update(taskId, { photos: task.photos.filter((id) => id !== photoId) }, { deletePhotoIds: [photoId] });
  return photo ? { photo, index } : null;
}

export async function restorePhoto(taskId, { photo, index }) {
  const task = findTask(taskId);
  if (!task) return;
  const photos = task.photos.filter((id) => id !== photo.id);
  photos.splice(index, 0, photo.id);
  await update(taskId, { photos }, { putPhotos: [photo] });
}

// Groups: Today, Yesterday, Earlier. Within a group active tasks come first, done tasks at the
// bottom; newest first in both parts. Empty groups are left out.
export function groupByDay(list, now = new Date()) {
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();

  const groups = { today: [], yesterday: [], earlier: [] };
  const isDone = (task) => (task.status === "done" ? 1 : 0);
  const sorted = [...list].sort((a, b) => isDone(a) - isDone(b) || b.createdAt - a.createdAt);
  for (const task of sorted) {
    if (task.createdAt >= startToday) groups.today.push(task);
    else if (task.createdAt >= startYesterday) groups.yesterday.push(task);
    else groups.earlier.push(task);
  }
  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([key, items]) => ({ key, tasks: items }));
}

// Permanent delete, including photos. Returns the removed data so undo can put it back.
export async function purgeTasks(ids) {
  const removed = tasks.filter((t) => ids.includes(t.id));
  const photoIds = removed.flatMap((t) => t.photos || []);
  const photos = await db.getPhotos(photoIds);
  await db.write({ deleteTaskIds: removed.map((t) => t.id), deletePhotoIds: photoIds });
  tasks = tasks.filter((t) => !ids.includes(t.id));
  return { tasks: removed, photos };
}

// Puts permanently deleted tasks (and their photos) back (undo).
export async function reinsertTasks({ tasks: list, photos }) {
  await db.write({ putTasks: list, putPhotos: photos });
  const ids = new Set(list.map((t) => t.id));
  tasks = tasks.filter((t) => !ids.has(t.id)).concat(list);
}

// Import: replaces the whole list.
export async function replaceAllTasks({ tasks: list, photos }) {
  await db.replaceAll({ tasks: list, photos });
  tasks = list;
}

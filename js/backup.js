// Export and import: one JSON file with everything (tasks, notes, photos as base64).
// This file only converts data; the buttons live in backup-view.js.

import * as db from "./db.js";

const APP_ID = "todolist";
export const BACKUP_VERSION = 1;
const STATUSES = ["active", "done", "deleted"];

export class BackupError extends Error {
  constructor(code) {
    super(code);
    this.code = code; // "invalid" or "tooNew"
  }
}

// --- Blob <-> base64 ---

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(data, type) {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

// --- Export ---

function localDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Builds the backup file piece by piece (one piece per task), so even with many photos
// no single huge text has to fit in memory. The content is the same JSON as before:
// { app, version, exportedAt, tasks: [...] }
export async function createBackupFile() {
  const header = { app: APP_ID, version: BACKUP_VERSION, exportedAt: new Date().toISOString() };
  const parts = [`${JSON.stringify(header).slice(0, -1)},"tasks":[`];
  const tasks = await db.getAllTasks();
  for (const [i, task] of tasks.entries()) {
    const photos = await db.getPhotos(task.photos || []);
    const item = {
      ...task,
      photos: await Promise.all(
        photos.map(async (photo) => ({
          id: photo.id,
          width: photo.width,
          height: photo.height,
          createdAt: photo.createdAt,
          type: photo.blob.type || "image/jpeg",
          data: await blobToBase64(photo.blob),
        }))
      ),
    };
    parts.push(new Blob([(i > 0 ? "," : "") + JSON.stringify(item)]));
  }
  parts.push("]}");
  return new File(parts, `todolist-${localDate()}.json`, { type: "application/json" });
}

function download(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// On phones the share sheet (on iOS this is how to save to Files), on desktop a normal download.
// Returns whether it happened (false if the user closed the share sheet).
export async function saveFile(file) {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (err) {
      if (err.name === "AbortError") return false;
      // E.g. if sharing is not allowed: fall back to a download.
    }
  }
  download(file);
  return true;
}

// --- Import ---

const isString = (v) => typeof v === "string";
const isTime = (v) => typeof v === "number" && Number.isFinite(v);
const timeOrNull = (v) => (isTime(v) ? v : null);

// Validates the file content. Throws BackupError on problems; nothing is changed then.
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError("invalid");
  }
  if (!data || data.app !== APP_ID || !Number.isInteger(data.version) || data.version < 1) {
    throw new BackupError("invalid");
  }
  if (data.version > BACKUP_VERSION) throw new BackupError("tooNew");
  if (!Array.isArray(data.tasks)) throw new BackupError("invalid");

  const ids = new Set();
  const photoIds = new Set();
  for (const task of data.tasks) {
    const valid =
      task &&
      isString(task.id) && task.id && !ids.has(task.id) &&
      isString(task.title) &&
      isTime(task.createdAt) &&
      STATUSES.includes(task.status) &&
      (task.note === undefined || isString(task.note)) &&
      (task.photos === undefined ||
        (Array.isArray(task.photos) &&
          task.photos.every((p) => p && isString(p.id) && isString(p.data) && isString(p.type) && p.type.startsWith("image/"))));
    if (!valid) throw new BackupError("invalid");
    ids.add(task.id);
    for (const photo of task.photos || []) {
      if (photoIds.has(photo.id)) throw new BackupError("invalid");
      photoIds.add(photo.id);
    }
  }
  return data;
}

// Turns the file content into tasks and photos (as Blobs) ready for the database.
export function prepareImport(data) {
  const tasks = [];
  const photos = [];
  try {
    for (const item of data.tasks) {
      const taskPhotos = (item.photos || []).map((p) => ({
        id: p.id,
        taskId: item.id,
        blob: base64ToBlob(p.data, p.type),
        width: Number(p.width) || 0,
        height: Number(p.height) || 0,
        createdAt: timeOrNull(p.createdAt) ?? Date.now(),
      }));
      photos.push(...taskPhotos);
      tasks.push({
        id: item.id,
        title: item.title,
        createdAt: item.createdAt,
        status: item.status,
        doneAt: timeOrNull(item.doneAt) ?? (item.status === "done" ? item.createdAt : null),
        deletedAt: timeOrNull(item.deletedAt) ?? (item.status === "deleted" ? Date.now() : null),
        note: item.note || "",
        photos: taskPhotos.map((p) => p.id),
      });
    }
  } catch {
    // E.g. broken base64 data in a photo.
    throw new BackupError("invalid");
  }
  return { tasks, photos };
}

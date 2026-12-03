// Data layer: a small IndexedDB wrapper. This is the only file that talks to the database.
// Two object stores: "tasks" and "photos" (photos as Blobs). A task only stores its photo IDs,
// so saving a note stays fast.

const DB_NAME = "todolist";
const DB_VERSION = 2;
const TASKS = "tasks";
const PHOTOS = "photos";

let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      // Runs when the database is new or DB_VERSION was increased: create missing stores.
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(TASKS)) {
          db.createObjectStore(TASKS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(PHOTOS)) {
          db.createObjectStore(PHOTOS, { keyPath: "id" });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        // If the connection closes (iOS can drop it in the background), open a new one next time.
        db.onclose = () => {
          dbPromise = null;
        };
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = null; // try again next time instead of failing forever
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

// Runs one transaction and resolves when everything is really saved.
// `action` may return a function that computes the result at the end.
async function runOnce(stores, mode, action) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const result = action(tx);
    tx.oncomplete = () => resolve(typeof result === "function" ? result() : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

// Errors that mean the connection itself is broken (not the data).
function isConnectionError(err) {
  return err?.name === "InvalidStateError" || err?.name === "UnknownError";
}

// If the connection was lost, reconnect and try once more.
async function run(stores, mode, action) {
  try {
    return await runOnce(stores, mode, action);
  } catch (err) {
    if (!isConnectionError(err)) throw err;
    dbPromise = null;
    return runOnce(stores, mode, action);
  }
}

export function getAllTasks() {
  return run([TASKS], "readonly", (tx) => {
    const request = tx.objectStore(TASKS).getAll();
    return () => request.result;
  });
}

// Loads photos by ID; missing ones are skipped.
export function getPhotos(ids) {
  return run([PHOTOS], "readonly", (tx) => {
    const store = tx.objectStore(PHOTOS);
    const requests = ids.map((id) => store.get(id));
    return () => requests.map((r) => r.result).filter(Boolean);
  });
}

// Every write goes through here, in a single transaction: all or nothing.
export function write({ putTasks = [], deleteTaskIds = [], putPhotos = [], deletePhotoIds = [] }) {
  return run([TASKS, PHOTOS], "readwrite", (tx) => {
    const tasks = tx.objectStore(TASKS);
    const photos = tx.objectStore(PHOTOS);
    putTasks.forEach((task) => tasks.put(task));
    deleteTaskIds.forEach((id) => tasks.delete(id));
    putPhotos.forEach((photo) => photos.put(photo));
    deletePhotoIds.forEach((id) => photos.delete(id));
  });
}

// Import: replaces all content in one transaction. If anything fails, nothing changes.
export function replaceAll({ tasks, photos }) {
  return run([TASKS, PHOTOS], "readwrite", (tx) => {
    const taskStore = tx.objectStore(TASKS);
    const photoStore = tx.objectStore(PHOTOS);
    taskStore.clear();
    photoStore.clear();
    tasks.forEach((task) => taskStore.put(task));
    photos.forEach((photo) => photoStore.put(photo));
  });
}

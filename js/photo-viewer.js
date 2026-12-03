// Full-screen photo viewer: paging, pinch/double-tap/wheel zoom, panning, delete.

const viewer = document.getElementById("viewer");
const stage = document.getElementById("viewer-stage");
const img = document.getElementById("viewer-img");
const counter = document.getElementById("viewer-count");
const closeBtn = document.getElementById("viewer-close");
const deleteBtn = document.getElementById("viewer-delete");
const prevBtn = document.getElementById("viewer-prev");
const nextBtn = document.getElementById("viewer-next");

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const SWIPE_DISTANCE = 60;

let photos = []; // [{ id, url }]
let index = 0;
let taskId = null;
let returnFocus = null;
let onDelete = () => {};

// Zoom and pan state.
let scale = 1;
let tx = 0;
let ty = 0;

const pointers = new Map();
let gesture = null;
let lastTap = { time: 0, x: 0, y: 0 };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function apply(animate) {
  img.style.transition = animate ? "transform 0.2s ease" : "none";
  img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
}

// Keeps a zoomed image from being dragged off screen.
function clampPan() {
  const rect = stage.getBoundingClientRect();
  const maxX = ((scale - 1) * rect.width) / 2;
  const maxY = ((scale - 1) * rect.height) / 2;
  tx = clamp(tx, -maxX, maxX);
  ty = clamp(ty, -maxY, maxY);
}

function resetZoom(animate) {
  scale = 1;
  tx = 0;
  ty = 0;
  apply(animate);
}

// Zooms around a given point (double tap, wheel).
function zoomAt(newScale, clientX, clientY, animate) {
  const rect = stage.getBoundingClientRect();
  const px = clientX - (rect.left + rect.width / 2);
  const py = clientY - (rect.top + rect.height / 2);
  const ratio = newScale / scale;
  tx = px - (px - tx) * ratio;
  ty = py - (py - ty) * ratio;
  scale = newScale;
  if (scale <= 1) resetZoom(animate);
  else {
    clampPan();
    apply(animate);
  }
}

function show(newIndex) {
  index = (newIndex + photos.length) % photos.length;
  img.src = photos[index].url;
  resetZoom(false);
  const several = photos.length > 1;
  counter.textContent = several ? `${index + 1} / ${photos.length}` : "";
  prevBtn.hidden = !several;
  nextBtn.hidden = !several;
}

// While the viewer is open, the page behind it can't be focused or clicked.
function setBackgroundInert(inert) {
  document.querySelectorAll(".view").forEach((view) => (view.inert = inert));
}

function onKey(event) {
  if (event.key === "Escape") closeViewer();
  if (photos.length > 1 && event.key === "ArrowLeft") show(index - 1);
  if (photos.length > 1 && event.key === "ArrowRight") show(index + 1);
}

export function openViewer({ taskId: id, photos: list, index: start }, opener) {
  if (!list.length) return;
  taskId = id;
  photos = list;
  returnFocus = opener;
  viewer.hidden = false;
  show(Math.max(0, start));
  setBackgroundInert(true);
  document.addEventListener("keydown", onKey);
  closeBtn.focus();
}

export function closeViewer() {
  if (viewer.hidden) return;
  viewer.hidden = true;
  img.removeAttribute("src");
  pointers.clear();
  gesture = null;
  setBackgroundInert(false);
  document.removeEventListener("keydown", onKey);
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  photos = [];
  returnFocus = null;
}

// --- Touch and mouse ---

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function startDrag(point) {
  gesture = { type: "drag", x: point.x, y: point.y, tx, ty, moved: false };
}

function onPointerDown(event) {
  if (event.target.closest("button")) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { type: "pinch", dist: distance(a, b), scale };
  } else if (pointers.size === 1) {
    startDrag({ x: event.clientX, y: event.clientY });
  }
}

function onPointerMove(event) {
  if (!pointers.has(event.pointerId) || !gesture) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (gesture.type === "pinch" && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    scale = clamp((gesture.scale * distance(a, b)) / gesture.dist, 1, MAX_SCALE);
    clampPan();
    apply(false);
    return;
  }

  if (gesture.type === "drag") {
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) gesture.moved = true;
    if (scale > 1) {
      tx = gesture.tx + dx;
      ty = gesture.ty + dy;
      clampPan();
    } else if (photos.length > 1) {
      tx = dx; // paging preview: the image follows the finger
      ty = 0;
    }
    apply(false);
  }
}

function onPointerUp(event) {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  const finished = gesture;

  if (finished?.type === "pinch") {
    if (scale < 1.05) resetZoom(true);
    // If one finger stays down, it continues as a drag.
    const rest = [...pointers.values()][0];
    if (rest) startDrag(rest);
    else gesture = null;
    return;
  }

  if (finished?.type !== "drag" || pointers.size > 0) return;
  gesture = null;

  if (scale === 1 && photos.length > 1 && Math.abs(tx) > SWIPE_DISTANCE && event.type !== "pointercancel") {
    show(index + (tx < 0 ? 1 : -1));
    return;
  }
  if (scale === 1) {
    tx = 0;
    ty = 0;
    apply(true);
  }

  // Double tap / double click: zoom in there, or back to normal size.
  if (!finished.moved && event.type !== "pointercancel") {
    const now = Date.now();
    const near = Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30;
    if (now - lastTap.time < 300 && near) {
      if (scale > 1) resetZoom(true);
      else zoomAt(DOUBLE_TAP_SCALE, event.clientX, event.clientY, true);
      lastTap = { time: 0, x: 0, y: 0 };
    } else {
      lastTap = { time: now, x: event.clientX, y: event.clientY };
    }
  }
}

function onWheel(event) {
  event.preventDefault();
  const newScale = clamp(scale * Math.exp(-event.deltaY * 0.002), 1, MAX_SCALE);
  zoomAt(newScale, event.clientX, event.clientY, false);
}

export function initViewer({ onDelete: handleDelete }) {
  onDelete = handleDelete;
  closeBtn.addEventListener("click", closeViewer);
  deleteBtn.addEventListener("click", () => {
    const photo = photos[index];
    const id = taskId;
    closeViewer();
    if (photo) onDelete({ taskId: id, photoId: photo.id });
  });
  prevBtn.addEventListener("click", () => show(index - 1));
  nextBtn.addEventListener("click", () => show(index + 1));

  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointermove", onPointerMove);
  stage.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("pointercancel", onPointerUp);
  stage.addEventListener("wheel", onWheel, { passive: false });
}

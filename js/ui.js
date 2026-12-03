// UI: builds the task cards and lists from data. No data handling here, only DOM.

import { t, formatDateTime } from "./i18n.js";

const GROUP_LABELS = { today: "groupToday", yesterday: "groupYesterday", earlier: "groupEarlier" };
const SVG_NS = "http://www.w3.org/2000/svg";

// Small line icons (SVG path data, 16×16 grid).
const ICONS = {
  close: "M4 4l8 8M12 4l-8 8",
  chevron: "M4 6l4 4 4-4",
  plus: "M8 3v10M3 8h10",
  trash: "M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5",
  check: "M4.5 8.3l2.3 2.3 4.7-4.9",
  note: "M3.5 4.5h9M3.5 8h9M3.5 11.5h5.5",
  camera: "M2 5.5h2.5l1.2-1.8h4.6l1.2 1.8H14v7H2zM10.2 8.8a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0",
};

// Display URLs (object URLs) of photos by ID, cached so redraws don't flicker.
const photoUrls = new Map();

export function photoUrl(photo) {
  if (!photoUrls.has(photo.id)) photoUrls.set(photo.id, URL.createObjectURL(photo.blob));
  return photoUrls.get(photo.id);
}

export function cachedPhotoUrl(id) {
  return photoUrls.get(id);
}

export function forgetPhotoUrl(id) {
  const url = photoUrls.get(id);
  if (url) URL.revokeObjectURL(url);
  photoUrls.delete(id);
}

// Small helper: creates an element with a class and optional text.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

function iconButton(className, action, label, iconName) {
  const button = el("button", `icon-btn ${className}`);
  button.type = "button";
  button.dataset.action = action;
  button.setAttribute("aria-label", label);
  button.title = label;
  button.append(icon(iconName));
  return button;
}

// Makes a textarea grow with its content.
export function autosize(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight + 2}px`;
}

function field(labelKey, control) {
  const label = el("label", "field");
  label.append(el("span", "field-label", t(labelKey)), control);
  return label;
}

// Photos: small square thumbnails + "Photo" button. Images are loaded afterwards by app.js.
function renderPhotos(task) {
  const wrap = el("div", "field");
  wrap.append(el("span", "field-label", t("photosLabel")));
  const grid = el("div", "photo-grid");

  for (const id of task.photos || []) {
    const tile = el("button", "photo-tile");
    tile.type = "button";
    tile.dataset.action = "photo";
    tile.dataset.photoId = id;
    tile.setAttribute("aria-label", t("openPhoto"));
    const img = el("img");
    img.alt = "";
    img.decoding = "async";
    const url = cachedPhotoUrl(id);
    if (url) img.src = url;
    tile.append(img);
    grid.append(tile);
  }

  const add = el("button", "photo-tile photo-add");
  add.type = "button";
  add.dataset.action = "add-photo";
  add.append(icon("plus"), el("span", "", t("addPhoto")));
  grid.append(add);

  wrap.append(grid);
  return wrap;
}

// --- Links in the note: a textarea can't show clickable links, so they are listed below it ---

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const MAX_LINKS = 10;

export function findLinks(text) {
  const found = (text.match(URL_PATTERN) || []).map((u) => u.replace(/[.,;:!?)\]}'"]+$/, ""));
  const links = [];
  for (const raw of new Set(found)) {
    try {
      const url = new URL(raw.toLowerCase().startsWith("www.") ? `https://${raw}` : raw);
      if (url.protocol === "http:" || url.protocol === "https:") links.push({ text: raw, href: url.href });
    } catch {
      // not a valid URL, skip it
    }
    if (links.length >= MAX_LINKS) break;
  }
  return links;
}

function fillNoteLinks(container, text) {
  const links = findLinks(text);
  container.hidden = links.length === 0;
  container.replaceChildren(
    ...links.map(({ text: label, href }) => {
      const a = el("a", "note-link", label);
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      return a;
    })
  );
}

export function updateNoteLinks(card, text) {
  const container = card.querySelector(".note-links");
  if (container) fillNoteLinks(container, text);
}

// --- Indicators on the closed card: has a note, number of photos ---

function renderIndicators(task) {
  const box = el("span", "card-indicators");
  if ((task.note || "").trim()) {
    const note = el("span", "indicator");
    note.setAttribute("role", "img");
    note.setAttribute("aria-label", t("hasNote"));
    note.title = t("hasNote");
    note.append(icon("note"));
    box.append(note);
  }
  const count = (task.photos || []).length;
  if (count > 0) {
    const photos = el("span", "indicator");
    photos.setAttribute("role", "img");
    photos.setAttribute("aria-label", t("photoCount", { count }));
    photos.title = t("photoCount", { count });
    photos.append(icon("camera"), el("span", "", String(count)));
    box.append(photos);
  }
  return box;
}

export function updateCardMeta(card, task) {
  card.querySelector(".card-indicators")?.replaceWith(renderIndicators(task));
}

// The editable part of an open card: name, note, photos, delete button.
function renderBody(task) {
  const body = el("div", "card-body");

  const name = el("input", "input card-name");
  name.type = "text";
  name.maxLength = 500;
  name.value = task.title;
  name.enterKeyHint = "done";

  const note = el("textarea", "input textarea card-note");
  note.rows = 3;
  note.value = task.note || "";
  note.placeholder = t("notePlaceholder");

  const noteField = field("noteLabel", note);
  const links = el("div", "note-links");
  fillNoteLinks(links, note.value);
  noteField.append(links);

  // Delete sits bottom-left, far from the expand arrow, so it can't be hit by accident.
  const footer = el("div", "card-body-footer");
  const del = el("button", "btn btn-danger btn-with-icon");
  del.type = "button";
  del.dataset.action = "delete";
  del.append(icon("trash"), el("span", "", t("deleteButton")));
  footer.append(del);

  body.append(field("nameLabel", name), noteField, renderPhotos(task), footer);
  return body;
}

// The editable part goes into a wrapper whose height is animated on open/close.
function renderBodyWrap(task) {
  const wrap = el("div", "card-body-wrap");
  wrap.append(renderBody(task));
  return wrap;
}

function setOpenState(card, isOpen) {
  card.classList.toggle("is-open", isOpen);
  const expand = card.querySelector(".card-expand");
  const label = t(isOpen ? "collapse" : "expand");
  expand.setAttribute("aria-expanded", String(isOpen));
  expand.setAttribute("aria-label", label);
  expand.title = label;
}

// --- Open/close animation ---

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const ANIMATION = { duration: 220, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" };

function animateHeight(node, from, to, keepEnd) {
  node.getAnimations().forEach((a) => a.cancel());
  if (reduceMotion.matches) return Promise.resolve();
  node.style.overflow = "hidden"; // clip only while animating, so focus rings stay visible otherwise
  const animation = node.animate(
    [
      { height: `${from}px`, opacity: from ? 1 : 0 },
      { height: `${to}px`, opacity: to ? 1 : 0 },
    ],
    { ...ANIMATION, fill: keepEnd ? "forwards" : "none" }
  );
  return animation.finished
    .catch(() => {})
    .finally(() => {
      node.style.overflow = "";
    });
}

// Opens a card in place (the rest of the list is not redrawn).
export function expandCard(card, task) {
  let wrap = card.querySelector(".card-body-wrap");
  let from = 0;
  if (wrap) {
    // It was just closing: reopen from its current height.
    from = wrap.offsetHeight;
    wrap.classList.remove("is-closing");
  } else {
    wrap = renderBodyWrap(task);
    card.querySelector(".card-expand").before(wrap);
    wrap.querySelectorAll(".card-note").forEach(autosize);
  }
  setOpenState(card, true);
  return animateHeight(wrap, from, wrap.scrollHeight, false);
}

export async function collapseCard(card) {
  const wrap = card.querySelector(".card-body-wrap");
  setOpenState(card, false);
  if (!wrap) return;
  wrap.classList.add("is-closing");
  await animateHeight(wrap, wrap.offsetHeight, 0, true);
  // If it was reopened meanwhile (no longer closing), keep it.
  if (wrap.classList.contains("is-closing")) wrap.remove();
}

// Builds one task card.
function renderCard(task, isOpen) {
  const card = el("li", "card");
  card.dataset.id = task.id;
  const done = task.status === "done";
  card.classList.toggle("is-done", done);
  card.classList.toggle("is-open", isOpen);

  // Circle before the name: empty = active, green with a check = done. It toggles like the name.
  const check = el("button", "card-check");
  check.type = "button";
  check.dataset.action = "toggle";
  check.setAttribute("aria-pressed", String(done));
  check.setAttribute("aria-label", t(done ? "markActive" : "markDone"));
  check.title = t(done ? "markActive" : "markDone");
  const circle = el("span", "check-circle");
  circle.append(icon("check"));
  check.append(circle);

  const title = el("button", "card-title", task.title);
  title.type = "button";
  title.dataset.action = "toggle";
  title.setAttribute("aria-pressed", String(done));

  const meta = el("div", "card-meta");
  const date = el("time", "card-date", formatDateTime(task.createdAt));
  date.dateTime = new Date(task.createdAt).toISOString();
  meta.append(date, renderIndicators(task));

  const expand = iconButton("card-expand", "expand", t(isOpen ? "collapse" : "expand"), "chevron");
  expand.setAttribute("aria-expanded", String(isOpen));

  card.append(check, title, meta);
  if (isOpen) card.append(renderBodyWrap(task));
  card.append(expand);
  return card;
}

// --- Animated reordering (e.g. a card sliding to the bottom of its group when done) ---
// Record card positions first; after the redraw, slide each card from its old place to the new one.

export function captureLayout(container) {
  const positions = new Map();
  container.querySelectorAll(".card[data-id]").forEach((card) => {
    positions.set(card.dataset.id, card.getBoundingClientRect().top);
  });
  return positions;
}

export function animateLayout(container, before) {
  if (reduceMotion.matches) return;
  container.querySelectorAll(".card[data-id]").forEach((card) => {
    const oldTop = before.get(card.dataset.id);
    if (oldTop === undefined) return;
    const delta = oldTop - card.getBoundingClientRect().top;
    if (Math.abs(delta) < 1) return;
    card.animate([{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }], {
      duration: 280,
      easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
    });
  });
}

// Draws the main list. groups: [{ key, tasks (cards to show), done, total }]
export function renderList(container, groups, openId) {
  const fragment = document.createDocumentFragment();
  for (const group of groups) {
    const section = el("section", "group");
    const heading = el("h2", "group-title", t(GROUP_LABELS[group.key]));
    heading.append(el("span", "group-count", ` · ${t("groupProgress", { done: group.done, total: group.total })}`));
    section.append(heading);
    const list = el("ul", "cards");
    group.tasks.forEach((task) => list.append(renderCard(task, task.id === openId)));
    section.append(list);
    fragment.append(section);
  }
  container.replaceChildren(fragment);
  container.querySelectorAll(".card-note").forEach(autosize);
}

// --- History page ---

function renderHistoryCard(task) {
  const card = el("li", "card history-card");
  card.dataset.id = task.id;
  card.classList.toggle("is-done", Boolean(task.doneAt));

  const date = el("time", "card-date", t("deletedOn", { date: formatDateTime(task.deletedAt) }));
  date.dateTime = new Date(task.deletedAt).toISOString();

  const actions = el("div", "card-actions");
  const restore = el("button", "btn", t("restore"));
  restore.type = "button";
  restore.dataset.action = "restore";
  const purge = el("button", "btn btn-danger", t("purge"));
  purge.type = "button";
  purge.dataset.action = "purge";
  actions.append(restore, purge);

  card.append(el("div", "card-text", task.title), date, actions);
  return card;
}

export function renderHistory(container, list) {
  container.replaceChildren(...list.map(renderHistoryCard));
}

// After an import the old photo URLs are no longer needed.
export function clearPhotoUrls() {
  for (const id of [...photoUrls.keys()]) forgetPhotoUrl(id);
}

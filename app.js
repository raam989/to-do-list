// --- Adatok (a böngészőben tárolva, offline is megmarad) ---
const KEY = "teendok";
let items = JSON.parse(localStorage.getItem(KEY) || "[]");

const form = document.getElementById("form");
const input = document.getElementById("input");
const list = document.getElementById("list");
const empty = document.getElementById("empty");
const status = document.getElementById("status");

function save() {
  localStorage.setItem(KEY, JSON.stringify(items));
}

function render() {
  list.innerHTML = "";
  items.forEach((item, i) => {
    const li = document.createElement("li");
    if (item.done) li.classList.add("done");

    const text = document.createElement("span");
    text.textContent = item.text;
    text.onclick = () => { item.done = !item.done; save(); render(); };

    const del = document.createElement("button");
    del.textContent = "✕";
    del.setAttribute("aria-label", "Törlés");
    del.onclick = () => { items.splice(i, 1); save(); render(); };

    li.append(text, del);
    list.append(li);
  });
  empty.classList.toggle("hidden", items.length > 0);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  items.push({ text, done: false });
  input.value = "";
  save();
  render();
});

// --- Online / offline jelzés ---
function updateStatus() {
  status.textContent = navigator.onLine ? "online" : "offline";
}
window.addEventListener("online", updateStatus);
window.addEventListener("offline", updateStatus);

// --- Service worker (offline működéshez) ---
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((err) =>
    console.warn("Service worker hiba:", err)
  );
}

updateStatus();
render();

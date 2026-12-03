// Swipe on cards (touch only): left = delete, right = done / not done.
// Not active for the mouse, so text stays selectable on desktop.

const START = 10; // px of movement before deciding the direction
const ANIMATION = { duration: 180, easing: "ease-out" };

function threshold(card) {
  return Math.min(120, card.offsetWidth * 0.35);
}

// While dragging, the card moves and gets tinted (red: delete, green: done).
function paint(card, dx) {
  const progress = Math.min(1, Math.abs(dx) / threshold(card));
  const color = dx < 0 ? "var(--DANGER)" : "var(--OK)";
  const mix = Math.round(progress * 28);
  card.style.transform = `translateX(${dx}px)`;
  card.style.background = `color-mix(in srgb, ${color} ${mix}%, var(--PANEL))`;
  card.style.borderColor = `color-mix(in srgb, ${color} ${mix * 2}%, var(--BORDER))`;
}

function reset(card) {
  card.classList.remove("is-swiping");
  card.style.transform = "";
  card.style.background = "";
  card.style.borderColor = "";
}

function slide(card, from, to) {
  return card
    .animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], {
      ...ANIMATION,
      fill: "forwards",
    })
    .finished.catch(() => {});
}

export function initSwipe(listEl, { onSwipeLeft, onSwipeRight }) {
  let state = null;
  let suppressClick = false;

  listEl.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || state) return;
    const card = event.target.closest(".card");
    // No swipe on the editing part of an open card (typing and scrolling happen there).
    if (!card || event.target.closest(".card-body-wrap")) return;
    state = { card, id: card.dataset.id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, active: false, passed: false };
  });

  listEl.addEventListener("pointermove", (event) => {
    if (!state || event.pointerId !== state.pointerId) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.active) {
      if (Math.abs(dy) > START && Math.abs(dy) >= Math.abs(dx)) {
        state = null; // vertical: scrolling, not a swipe
        return;
      }
      if (Math.abs(dx) <= START) return;
      state.active = true;
      state.card.classList.add("is-swiping");
      try {
        state.card.setPointerCapture(event.pointerId);
      } catch {
        // ignore
      }
    }
    state.dx = dx;
    paint(state.card, dx);
    // Short vibration when the threshold is reached (where supported).
    const passed = Math.abs(dx) > threshold(state.card);
    if (passed && !state.passed) navigator.vibrate?.(10);
    state.passed = passed;
  });

  async function end(event) {
    if (!state || event.pointerId !== state.pointerId) return;
    const { card, id, dx, active } = state;
    state = null;
    if (!active) return;

    // The browser may send a "click" at the end of a swipe; swallow it.
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 400);

    const cancelled = event.type === "pointercancel";
    const limit = threshold(card);
    if (!cancelled && dx < -limit) {
      await slide(card, dx, -card.offsetWidth);
      onSwipeLeft(id);
    } else if (!cancelled && dx > limit) {
      await slide(card, dx, 0);
      reset(card);
      card.getAnimations().forEach((a) => a.cancel());
      onSwipeRight(id);
    } else {
      await slide(card, dx, 0);
      reset(card);
      card.getAnimations().forEach((a) => a.cancel());
    }
  }

  listEl.addEventListener("pointerup", end);
  listEl.addEventListener("pointercancel", end);
  listEl.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.stopPropagation();
      event.preventDefault();
    },
    true
  );
}

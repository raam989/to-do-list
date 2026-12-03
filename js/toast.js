// Short notification at the bottom with an optional button (e.g. "Undo"). Only one at a time.

let timer = null;

function container() {
  return document.getElementById("toast");
}

export function hideToast() {
  clearTimeout(timer);
  timer = null;
  const box = container();
  box.hidden = true;
  box.replaceChildren();
}

export function showToast(message, actionLabel, onAction, duration = 8000) {
  hideToast();
  const box = container();

  const text = document.createElement("span");
  text.className = "toast-text";
  text.textContent = message;
  box.append(text);

  if (actionLabel && onAction) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toast-action";
    button.textContent = actionLabel;
    button.addEventListener("click", () => {
      hideToast();
      onAction();
    });
    box.append(button);
  }

  box.hidden = false;
  timer = setTimeout(hideToast, duration);
}

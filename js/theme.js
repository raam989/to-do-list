// Color themes: colors are set as CSS variables on the <html> element.
// No color is hard-coded in the CSS; everything comes from here.

const NEUTRALS = {
  // Default theme (key "IN", formerly "Indigo"): taken from the first test version of the app (dark), plus a matching light variant.
  "IN|dark": { BG: "#1e1e2e", PANEL: "#2a2a3c", BORDER: "#3a3a50", CONTROL: "#33334a", CONTROL_HOVER: "#40405a", TEXT: "#e6e6f0", GREY: "#8a8aa0", DANGER: "#ff6b81", DISABLED_BG: "#2f2f42", DISABLED_FG: "#6e6e85", SCROLL: "#4a4a62", CHIP: "#33334a", SEG_TRACK: "#222234", SEG_SEL: "#4a4a66", SIDEBAR: "#242436" },
  "IN|light": { BG: "#f3f2f9", PANEL: "#ffffff", BORDER: "#dcdae8", CONTROL: "#fbfbfe", CONTROL_HOVER: "#e9e7f3", TEXT: "#1e1e2e", GREY: "#67677d", DANGER: "#d70015", DISABLED_BG: "#e7e6ef", DISABLED_FG: "#a3a2b3", SCROLL: "#c3c2d2", CHIP: "#efeef6", SEG_TRACK: "#e5e3ef", SEG_SEL: "#fdfdff", SIDEBAR: "#eae9f2" },
  "PH|dark": { BG: "#1c1c1e", PANEL: "#2a2a2d", BORDER: "#3d3d41", CONTROL: "#38383c", CONTROL_HOVER: "#47474c", TEXT: "#f2f2f4", GREY: "#9d9da3", DANGER: "#ff6961", DISABLED_BG: "#313134", DISABLED_FG: "#737378", SCROLL: "#58585d", CHIP: "#35353a", SEG_TRACK: "#222225", SEG_SEL: "#5a5a60", SIDEBAR: "#232326" },
  "PH|light": { BG: "#f4f4f6", PANEL: "#ffffff", BORDER: "#dddde2", CONTROL: "#fbfbfc", CONTROL_HOVER: "#e8e8ed", TEXT: "#1d1d1f", GREY: "#6e6e73", DANGER: "#d70015", DISABLED_BG: "#e6e6eb", DISABLED_FG: "#a3a3a8", SCROLL: "#c2c2c7", CHIP: "#efeff4", SEG_TRACK: "#e3e3e9", SEG_SEL: "#fdfdfe", SIDEBAR: "#ebebef" },
  "YT|dark": { BG: "#0f0f0f", PANEL: "#1e1e1e", BORDER: "#333333", CONTROL: "#272727", CONTROL_HOVER: "#3a3a3a", TEXT: "#f1f1f1", GREY: "#aaaaaa", DANGER: "#ff4e45", DISABLED_BG: "#222222", DISABLED_FG: "#717171", SCROLL: "#4d4d4d", CHIP: "#2c2c2c", SEG_TRACK: "#181818", SEG_SEL: "#505050", SIDEBAR: "#141414" },
  "YT|light": { BG: "#f9f9f9", PANEL: "#ffffff", BORDER: "#e5e5e5", CONTROL: "#f2f2f2", CONTROL_HOVER: "#e4e4e6", TEXT: "#0f0f0f", GREY: "#606060", DANGER: "#c00010", DISABLED_BG: "#ececec", DISABLED_FG: "#a0a0a0", SCROLL: "#c8c8c8", CHIP: "#efefef", SEG_TRACK: "#e9e9e9", SEG_SEL: "#fefefe", SIDEBAR: "#f1f1f1" },
  "TV|dark": { BG: "#0e0e10", PANEL: "#18181b", BORDER: "#2f2f35", CONTROL: "#26262c", CONTROL_HOVER: "#35353b", TEXT: "#efeff1", GREY: "#adadb8", DANGER: "#ff6b6b", DISABLED_BG: "#1f1f23", DISABLED_FG: "#6e6e78", SCROLL: "#45454d", CHIP: "#2a2a30", SEG_TRACK: "#131315", SEG_SEL: "#4a4a52", SIDEBAR: "#1a1a1e" },
  "TV|light": { BG: "#f7f7f8", PANEL: "#ffffff", BORDER: "#dedee3", CONTROL: "#f2f2f4", CONTROL_HOVER: "#e6e6ea", TEXT: "#0e0e10", GREY: "#53535f", DANGER: "#d4152e", DISABLED_BG: "#ececef", DISABLED_FG: "#a3a3ad", SCROLL: "#c4c4cc", CHIP: "#efeff2", SEG_TRACK: "#e8e8ec", SEG_SEL: "#fdfdfe", SIDEBAR: "#efeff1" },
  "VD-mac|dark": { BG: "#1e1e1e", PANEL: "#2c2c2e", BORDER: "#414144", CONTROL: "#3a3a3c", CONTROL_HOVER: "#4a4a4d", TEXT: "#f5f5f7", GREY: "#a1a1a6", DANGER: "#ff6961", DISABLED_BG: "#343437", DISABLED_FG: "#76767b", SCROLL: "#5a5a5e", CHIP: "#3a3a3d", SEG_TRACK: "#2d2d30", SEG_SEL: "#636366", SIDEBAR: "#262628" },
  "VD-mac|light": { BG: "#f2f2f7", PANEL: "#ffffff", BORDER: "#dcdce1", CONTROL: "#fcfcfd", CONTROL_HOVER: "#e9e9ee", TEXT: "#1d1d1f", GREY: "#6e6e73", DANGER: "#d70015", DISABLED_BG: "#e5e5ea", DISABLED_FG: "#a1a1a6", SCROLL: "#c1c1c6", CHIP: "#f0f0f5", SEG_TRACK: "#e4e4ea", SEG_SEL: "#fdfdfe", SIDEBAR: "#e8e8ed" },
};

const ACCENTS = {
  "IN|dark": "#7c6cf2", "IN|light": "#6a5ae0",
  "PH|dark": "#ff9001", "PH|light": "#e67e00", "YT|dark": "#ff0033", "YT|light": "#e5002d",
  "TV|dark": "#9146ff", "TV|light": "#772ce8", "VD-mac|dark": "#0a84ff", "VD-mac|light": "#007aff",
};

// Card corner radius per theme. Buttons (--radius) are 4 px less.
const CARD_RADIUS = { IN: 12, "VD-mac": 9, PH: 10, YT: 5, TV: 6 };

export const STYLES = ["IN", "VD-mac", "PH", "YT", "TV"];
export const MODES = ["system", "light", "dark"];

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
let current = { style: "IN", mode: "system" };

// --- small color helpers ---
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(rgb) {
  return "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}
function mix(hex, targetHex, amount) {
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  return rgbToHex(a.map((v, i) => v + (b[i] - v) * amount));
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveMode(mode) {
  if (mode === "light" || mode === "dark") return mode;
  return darkQuery.matches ? "dark" : "light";
}

// Accent color of a theme (for the small dot in the picker).
export function getAccent(style) {
  return ACCENTS[`${style}|${resolveMode(current.mode)}`];
}

export function applyTheme(options = {}) {
  current = { ...current, ...options };
  if (!STYLES.includes(current.style)) current.style = "IN";
  if (!MODES.includes(current.mode)) current.mode = "system";
  const mode = resolveMode(current.mode);
  const key = `${current.style}|${mode}`;
  const colors = { ...NEUTRALS[key] };
  const accent = ACCENTS[key];
  const isDark = mode === "dark";

  colors.ACCENT = accent;
  colors.ACCENT_HOVER = isDark ? mix(accent, "#ffffff", 0.14) : mix(accent, "#000000", 0.1);
  colors.ACCENT_FG = luminance(accent) > 0.5 ? "#1d1d1f" : "#ffffff";
  colors.ACCENT_TEXT = accent;
  colors.OK = isDark ? "#30d158" : "#248a3d";

  const root = document.documentElement;
  for (const [name, value] of Object.entries(colors)) {
    root.style.setProperty(`--${name}`, value);
  }
  root.style.setProperty("--radius", `${CARD_RADIUS[current.style] - 4}px`);
  root.style.colorScheme = mode;
  // Color of the browser bar (and of the installed app's status bar).
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colors.BG);
}

// Follow the system light/dark mode when it changes (in "system" mode).
darkQuery.addEventListener("change", () => {
  if (current.mode === "system") applyTheme();
});

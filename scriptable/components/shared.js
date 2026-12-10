// ─────────────────────────────────────────────────────────────────────────────
// components/shared.js
// Shared UI primitives used across multiple Scriptable widgets.
// ─────────────────────────────────────────────────────────────────────────────

const theme = importModule("lib/theme");
const layout = importModule("lib/layout");

const { t } = theme;
const { font } = layout;

module.exports = {
  safeColor,
  capPeriod,
  footer,
  budgetBar,
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper: safely create a Color, fallback to gray if hex is invalid.
// Scriptable throws on bad hex, so we never let a widget crash on color.
// ─────────────────────────────────────────────────────────────────────────────
function safeColor(value) {
  try {
    return new Color(value || "#999999");
  } catch {
    return new Color("#999999");
  }
}

// Capitalizes period strings: "monthly" → "Monthly"
function capPeriod(s) {
  const str = String(s || "");
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
}

// ─────────────────────────────────────────────────────────────────────────────
// Footer row: left + right small muted text, used for totals
// ─────────────────────────────────────────────────────────────────────────────
function footer(parent, { left, right }) {
  const row = parent.addStack();
  row.layoutHorizontally();
  const l = row.addText(left);
  l.font = font("regular", 11);
  l.textColor = t("muted");
  row.addSpacer();
  const r = row.addText(right);
  r.font = font("regular", 11);
  r.textColor = t("muted");
  return row;
}

// ─────────────────────────────────────────────────────────────────────────────
// Budget progress bar (sibling filled + track, flush left, no gap)
// Shared by all budget widgets — hero, card, summary
// ─────────────────────────────────────────────────────────────────────────────
function budgetBar(parent, { pct, width = 320, trackColor, spent, target, height = 6 } = {}) {
  const raw = Number(pct) || 0;
  const clamped = Math.max(0, Math.min(100, raw));
  const ratio = clamped / 100;
  const fill = Math.round(width * ratio);
  const track = trackColor || t("border");
  const isOver =
    raw >= 100 || (typeof spent === "number" && typeof target === "number" && spent > target);
  const fillColor = isOver ? t("danger") : clamped > 85 ? t("warning") : t("success");
  const row = parent.addStack();
  row.layoutHorizontally();
  if (fill > 0) {
    const filled = row.addStack();
    filled.size = new Size(Math.min(fill, width), height);
    filled.cornerRadius = height / 2;
    filled.backgroundColor = fillColor;
  }
  if (fill < width) {
    const rest = row.addStack();
    rest.size = new Size(width - Math.min(fill, width), height);
    rest.cornerRadius = height / 2;
    rest.backgroundColor = track;
  }
  return row;
}

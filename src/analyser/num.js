// Number helpers shared by the analyser. Blank or junk input is 0, never NaN.
export function toNum(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (v === null || v === undefined) return 0;
  const n = Number(String(v).replace(/[\sR,]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function rand(n) {
  const v = Math.round(toNum(n));
  return (v < 0 ? "−R" : "R") + Math.abs(v).toLocaleString("en-ZA").replace(/,/g, " ");
}

// ---- Typed numbers with thousand separators (Kobus, 2026-11-28) ----
// Input boxes show "1 000 000" while typing, so the zeros are easy to count.
// A decimal comma or point is kept ("11.25", "11,25" both mean 11.25).

// Clean what was typed: digits and at most one decimal point.
export function cleanTyped(raw) {
  let s = String(raw ?? "").replace(/,/g, ".").replace(/[^\d.]/g, "");
  const dot = s.indexOf(".");
  if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
  return s;
}

// "1000000.5" → "1 000 000.5" (ordinary spaces, so copy/paste stays simple).
export function groupTyped(raw) {
  const s = cleanTyped(raw);
  const [int, dec] = s.split(".");
  const grouped = int.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return dec === undefined ? grouped : `${grouped || "0"}.${dec}`;
}

// The number a typed (possibly grouped) string stands for; blank → 0.
export function parseTyped(raw) {
  const n = Number(cleanTyped(raw));
  return Number.isFinite(n) ? n : 0;
}

// Where the caret belongs in `formatted` so it stays after the same count of
// digits/points it was after in the raw text (spaces don't count).
export function caretAfterGrouping(raw, caret, formatted) {
  const meaningful = cleanTyped(String(raw).slice(0, caret)).length;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (seen === meaningful) return i;
    if (formatted[i] !== " ") seen++;
  }
  return formatted.length;
}

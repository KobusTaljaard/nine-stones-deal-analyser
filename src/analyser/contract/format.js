// How values are written on the contract templates. Moved from the old app's
// src/lib/contractFill.js and src/lib/docFields.js (which #18 deletes) so the
// filled PDFs read exactly as before. Pure.
import { toNum } from "../num.js";

// Blank (null, undefined, "") stays blank on the contract: the old toNum kept
// "no value" apart from 0, which the analyser's toNum doesn't.
function numOrNull(v) {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  return toNum(v);
}

// "R 1 250 000": whole rand, space thousands, a space after the R (as before).
export function pdfRand(v) {
  const n = numOrNull(v);
  if (n === null) return "";
  const w = Math.round(Math.abs(n));
  return (n < 0 ? "-R " : "R ") + String(w).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function threeDigits(n) {
  let out = "";
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) out += ONES[h] + " Hundred";
  if (r) {
    if (out) out += " and ";
    if (r < 20) out += ONES[r];
    else { out += TENS[Math.floor(r / 10)]; if (r % 10) out += "-" + ONES[r % 10]; }
  }
  return out;
}

export function intToWords(n) {
  n = Math.round(Math.abs(n));
  if (n === 0) return "Zero";
  const scales = ["", " Thousand", " Million", " Billion"];
  const g = [];
  while (n > 0) { g.push(n % 1000); n = Math.floor(n / 1000); }
  const parts = [];
  for (let i = g.length - 1; i >= 0; i--) if (g[i]) parts.push(threeDigits(g[i]) + scales[i]);
  return parts.join(" ");
}

// "One Million Two Hundred and Fifty Thousand Rand", cents when there are any.
export function randWords(v) {
  const n = numOrNull(v);
  if (n === null) return "";
  const w = Math.floor(Math.abs(n));
  const c = Math.round((Math.abs(n) - w) * 100);
  let s = intToWords(w) + " Rand";
  if (c) s += " and " + intToWords(c) + " Cent" + (c === 1 ? "" : "s");
  return s;
}

// 7 → "7% per year".
export function pctWords(v) {
  const n = numOrNull(v);
  if (n === null) return "";
  return Math.round(n * 100) / 100 + "% per year";
}

// 360 → "360 months (30 years)"; 100 → "100 months".
export function monthsWords(v) {
  const n = numOrNull(v);
  if (n === null) return "";
  const m = Math.round(n);
  const yr = m / 12;
  if (Number.isInteger(yr)) return m + " months (" + yr + " year" + (yr === 1 ? "" : "s") + ")";
  return m + " months";
}

// ISO yyyy-mm-dd, `days` after `now`.
export function todayPlus(days, now = new Date()) {
  const d = new Date(now.getTime());
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// First Friday on or after (now + days), ISO yyyy-mm-dd (commit 48e1c90).
export function fridayOnOrAfter(days, now = new Date()) {
  const d = new Date(todayPlus(days, now) + "T12:00:00Z"); // noon UTC: no timezone day-shift
  d.setUTCDate(d.getUTCDate() + ((5 - d.getUTCDay() + 7) % 7));
  return d.toISOString().slice(0, 10);
}

// Characters Windows / macOS won't take in a filename.
export function sanitiseFilename(s) {
  return String(s || "").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
}

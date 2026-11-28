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

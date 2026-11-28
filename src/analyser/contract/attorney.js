// Conveyancing attorney by region (DECISIONS "Corrections": attorneys by region). Pure.
//   Cape Town metro → MMD Attorneys (Anneme van Berge)
//   KwaZulu-Natal   → McGarr & Co. (Elsabé Els)
//   anywhere else   → blank (Kobus is finding new attorneys)
// The deal's attorney_* fields are blank by default. The attorney that goes on the
// contract is the typed one when any of the four fields is filled, else the default
// for the deal's address.
import { regionFromAddress, isKwaZuluNatal } from "../region.js";
import { ATTORNEY_KEYS } from "../model/contract.js";

export const REGIONAL_ATTORNEYS = {
  capeTown: {
    label: "Cape Town",
    attorney_firm: "MMD Attorneys – Anneme van Berge",
    attorney_phone: "021 204 3379 (office) / 082 851 7903 (cell)",
    attorney_email: "anneme@mmdlaw.co.za",
    attorney_address: "1 Lourensford Road, Somerset West, 7129",
  },
  kzn: {
    label: "KZN",
    attorney_firm: "McGarr & Co. – Elsabé Els",
    attorney_phone: "039 312 2662 (office) / 082 257 5684 (cell)",
    attorney_email: "",
    attorney_address: "41 Boyes Lane, Margate, 4275",
  },
};

// The old default every deal saved before this change carries. A deal whose four
// attorney fields are exactly this was never typed by hand, so it counts as blank
// and picks up the regional default.
export const LEGACY_STBB = {
  attorney_firm: "STBB — Lauren Sullivan",
  attorney_phone: "021 521 4000",
  attorney_email: "laurensu@stbb.co.za",
  attorney_address: "24 Blaauwberg Road, Blouberg",
};

const trim = (v) => String(v ?? "").trim();

// The address the region is read from: the Input tab address, else the
// property's street fields (Contracts tab).
function dealAddress(deal) {
  const d = deal || {};
  if (trim(d.address)) return trim(d.address);
  const street = [trim(d.ls_street_no), trim(d.ls_street_name)].filter(Boolean).join(" ");
  return [street, trim(d.ls_suburb), trim(d.ls_city), trim(d.ls_municipality)].filter(Boolean).join(", ");
}

// "capeTown" | "kzn" | null.
export function attorneyRegion(deal) {
  const address = dealAddress(deal);
  if (!address) return null;
  const r = regionFromAddress(address);
  if (r.recognised && r.region === "capeTown") return "capeTown";
  if (isKwaZuluNatal(address)) return "kzn";
  return null;
}

export function regionalAttorney(deal) {
  const region = attorneyRegion(deal);
  const a = region ? REGIONAL_ATTORNEYS[region] : null;
  return Object.fromEntries(ATTORNEY_KEYS.map((k) => [k, a ? a[k] : ""]));
}

function isLegacyDefault(d) {
  return ATTORNEY_KEYS.every((k) => trim(d[k]) === LEGACY_STBB[k]);
}

export function attorneyTyped(deal) {
  const d = deal || {};
  return ATTORNEY_KEYS.some((k) => trim(d[k])) && !isLegacyDefault(d);
}

// { attorney_firm, attorney_phone, attorney_email, attorney_address, source, region }
//   source "typed" | "regional" | "none"
export function effectiveAttorney(deal) {
  const d = deal || {};
  const region = attorneyRegion(d);
  if (attorneyTyped(d)) {
    return { ...Object.fromEntries(ATTORNEY_KEYS.map((k) => [k, trim(d[k])])), source: "typed", region };
  }
  return { ...regionalAttorney(d), source: region ? "regional" : "none", region };
}

// "Default for Cape Town" / "Default for KZN" / "No default attorney for this region".
export function attorneyNote(deal) {
  const region = attorneyRegion(deal);
  return region ? `Default for ${REGIONAL_ATTORNEYS[region].label}` : "No default attorney for this region";
}

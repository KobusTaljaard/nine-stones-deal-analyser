# Nine Stones Deal Analyser – Simplification Spec

Golden rule: keep it simple, in the code and in the output.

Detailed rules, tables and the reasons behind them are in DECISIONS.md; where the two differ, DECISIONS.md wins. This spec was last aligned with it on 2026-11-28.

Purpose: (1) a fast answer on what kind of deal it is, (2) a tool others can use, (3) automated contract writing.

## 1. Structure

- One **Input** tab, then one tab per product: **On-sale**, **Bond takeover**, **Property partnership**.
- Only the Input tab is editable. Every other tab is calculated.
- No comparison summary. Each product stays in its own tab.
- Uniform layout and colour scheme on every tab: muted, easy on the eyes, not bright, not too pastel.
- Colours mean the same on every tab: green = fine, yellow = warning (still a Yes), red = No.

## 2. Input tab (unchangeables only)

- Property type (freestanding/freehold, townhouse, apartment), size (m²) and doors (separate properties; default 1)
- Market (as-is) value (Kobus's value after the comps; start from the Lightstone average price) and ARV
- Area, condition and occupancy scores, each 1–5
- Bond balance and bond instalment
- Rates, levies (incl. special levies), insurance (default R500/month), other loans (monthly)
- Arrears kept separate: rates, levies and bond arrears
- Rent as a range (low–high); average = midpoint
- Seller's asking price / numbers agreed in the conversation, and deposit requested (R or %)
- Repair tick-list (replacement only, see §3)
- Remove: owner floor, maximum, minimum and all other seller-wants fields
- Bottom: **Confirm details are correct** button and **Product selector** (one or more; each product carries its own price)

**Area scale:** 5 = dense metro (e.g. Durbanville); 2 = slow rural town (e.g. Kuruman); 1 = rural township – never buy.
**Condition scale:** 5 = perfect; 1 = complete makeover. Dilapidated, unfinished houses and vacant land are a hard No.
**Occupancy scale:** 5 = vacant / leaving willingly; 1 = eviction needed (hard No). Area 1 is also a hard No on every product.

## 3. Automatic costs

- Transfer duty from the current SARS brackets.
- Attorney fees from the LSSA conveyancing guideline (banded table) + VAT, plus Deeds Office fees and lodgement. No disbursement buffer: rates and levy clearance are the seller's cost.
- Seller's costs (never reduce Kobus's price; shown as what the seller nets): bond cancellation, agent commission, arrears.
- Every maximum offer is rounded down to the nearest R5,000.

**Repair estimates (tick = replace; real quotes come in the inspection period):**

| Item | Estimate |
|---|---|
| Kitchen | R250,000 |
| Main bathroom | R125,000 |
| En-suite (shower) | R75,000 |
| Painting in + out | ~R60,000 for 3–4 bed; ~R70,000 for 300 m²; scaled by size |
| Painting, flats (inside only) | ~R15,000 for a small 2-bed |
| Flooring | R500/m² houses; R300/m² apartments |

Roof and garden are excluded.

## 4. On-sale tab

- Two rev-counter gauges side by side: **Area** and **Condition**, plus a one-line comment on the combination (e.g. "Good property, weak area – you'll need a partner or agent to sell"). The gauges don't disqualify; they show how low to go.
- **Fee:** R100,000 when market value is below R1m, otherwise 10% of market value.
- **Maximum offer (the 70% rule):** 70% of ARV − fee − acquisition costs − repairs. The exits below are shown for information.
- **Exit A – Retail buyer:** 90% of as-is value (no repairs deducted). Works best with higher area and condition scores.
- **Exit B – Landlord-investor:** rent midpoint × 12 ÷ yield − repairs; yield 10% Cape Town, 12% Gauteng (incl. Pretoria), 14% rest of SA. Region is read from the address.
- **Exit C – Fix-and-flipper:** 70% of ARV − repairs; 80% when area = 5. Never more.

## 5. Bond takeover tab

- **Instalment vs average rent:** bond instalment alone vs rent midpoint. Green ≤ rent; amber up to +20%; red beyond. A lower price does not fix this.
- **Price vs market value:** hard cap 90%. Maximum offer = 90% of market value − repairs.
- **Purchase price band:** R500k–R2m. Ideal ~R750k; yellow below R750k shading to green, green to R1.5m, yellow (warning) from R1.5m to R2m. Above R2m = red, hard no. Market value may exceed R2m.
- **Area gauge:** depth of the rental and tenant-buyer pool.
- **Condition gauge:** ticked repairs come off the maximum price.
- **Deposit:** an agreed amount, aimed at R0; it may cover arrears, moving costs or other debt. Cash you need = deposit + R15,000 recordal fee. No transfer costs shown.
- **Price below bond + arrears:** a yellow warning (the seller may choose to pay in), not a No.
- **Exit to tenant buyer:** tenant-buyer pays market value (no markup). Option fee by term: 2.5% / 3% / 5% / 7.5% / 10% for 1–5 years. Tenant-buyer rent = (midpoint + top of range) ÷ 2, rising 7% a year. Kobus's monthly cash flow shown for years 1–5.

## 6. Property partnership tab

- Seller-finance instalment sale; existing bond or not, the transaction is the same.
- **Max price:** (100% − deposit %) × market value − repairs; with a 0% deposit, 120% of market value (no early settlement, minimum term 20 years). A rand deposit is converted to a % of market value.
- **Instalment:** 7% interest over 30 years.
- **Earliest settlement:** deposit under 10% = 15 years; 10% or more = 10 years; 0% = none. An agreed early settlement date sets the settlement amount on the contract; otherwise it runs the full term.
- **Cash flow:** rent midpoint − instalment − rates − levies − insurance − other loans − 5% maintenance − 5% vacancy must be at least R500 a month per door, or it's a No.
- **Cash you need:** deposit + R15,000 recordal fee. No transfer costs shown.
- If paid off, may take transfer immediately and register a bond in the seller's favour.

## 7. Output rules (every product tab)

- Headline first: **Yes** or **No**, with one line, e.g. "Yes – R80,000 headroom" or "No – instalment 28% above rent".
- On a **No**: still show all figures; the broken rule in bright red with the reason. Warnings show in yellow.
- On a **Yes**: show how well it works – the gap between the seller's ask and your maximum, in rand and %. Never pay more than the seller asks.
- A No on one product never hides the others.

## 8. Explainers

- A small light-bulb icon next to every rule and formula.
- Click (not hover) opens a pop-up with a thorough explanation; click outside closes it.
- All explainer text lives in one place, so it changes with the rules.

## 9. Contracts

- Source: the property report (Lightstone, sometimes Loom or WinDeed), typed in by hand, for legal names, ID numbers, marital status and property details. Kobus's details are the default and editable.
- If the lead's seller name isn't among the registered owners, flag it in red. Don't silently use the report.
- Contract price: the agreed price, otherwise that product's maximum offer (red warning if above the maximum; the PDF can still be generated).
- Attorneys: Cape Town – MMD Attorneys; KwaZulu-Natal – McGarr & Co.; elsewhere blank until new attorneys are found.

| Product | Documents |
|---|---|
| On-sale | OTP |
| Bond takeover | OTP + Addendum B (instalment sale) |
| Property partnership | OTP + Addendum A (Kustingsbrief) + Addendum B |

- Output: one merged PDF per product. Two products chosen = two PDFs.
- The three templates stay separate files. The Drive sync is not a constraint.

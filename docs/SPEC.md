# Nine Stones Deal Analyser – Simplification Spec

Golden rule: keep it simple, in the code and in the output.

Purpose: (1) a fast answer on what kind of deal it is, (2) a tool others can use, (3) automated contract writing.

## 1. Structure

- One **Input** tab, then one tab per product: **On-sale**, **Bond takeover**, **Property partnership**.
- Only the Input tab is editable. Every other tab is calculated.
- No comparison summary. Each product stays in its own tab.
- Uniform layout and colour scheme on every tab: muted, easy on the eyes, not bright, not too pastel.

## 2. Input tab (unchangeables only)

- Property type (freestanding/freehold, townhouse, apartment) and size (m²)
- Market (as-is) value and ARV
- Area score 1–5 and condition score 1–5
- Bond balance and bond instalment
- Rates, levies (incl. special levies), arrears
- Rent as a range (low–high); average = midpoint
- Seller's asking price / numbers agreed in the conversation, and deposit requested (R or %)
- Repair tick-list (replacement only, see §3)
- Remove: owner floor, maximum, minimum and all other seller-wants fields
- Bottom: **Confirm details are correct** button and **Product selector** (one or more; each product carries its own price)

**Area scale:** 5 = dense metro (e.g. Durbanville); 2 = slow rural town (e.g. Kuruman); 1 = rural township – never buy.
**Condition scale:** 5 = perfect; 1 = complete makeover. Never: dilapidated, unfinished houses, vacant land.

## 3. Automatic costs

- Transfer duty from the current SARS brackets.
- Attorney fees from the Law Society guideline tariff, plus deeds office fees, plus a disbursement buffer (rates clearance, FICA, etc.). Replaces the fixed R14,860.
- Bond cancellation costs where there's an existing bond.
- Agent commission when an agent is involved.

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
- **Base offer:** 70% of ARV − fee − acquisition costs − repairs.
- **Exit A – Retail buyer:** sell ~10% below as-is value. Works best with higher area and condition scores.
- **Exit B – Landlord-investor:** minimum gross yield 10% Cape Town, 12% Gauteng (incl. Pretoria), 14% rest of SA. Yield sets the maximum price.
- **Exit C – Fix-and-flipper:** 70% of ARV; up to 80% only when area = 5. Never more.

## 5. Bond takeover tab

- **Instalment vs average rent:** bond instalment alone vs rent midpoint. Green ≤ rent; amber up to +20%; red beyond. A lower price does not fix this.
- **Price vs market value:** hard cap 90%.
- **Purchase price band:** R500k–R2m. Ideal ~R750k; colours shade from yellow (R600k) to green (~R750k) to orange (R1.5m+) to red (R1.8m–R2m). Above R2m = hard no. Market value may exceed R2m.
- **Area gauge:** depth of the rental and tenant-buyer pool.
- **Condition gauge:** work needed means either a rent-ready budget or an option-fee discount; either lowers the price.
- **Exit to tenant buyer:** sell at about market value with just enough markup to cover a quick exit. Option fee sliding scale by term, 2.5% (1 yr) up to 10% (5 yr), per leasetobuysa.co.za.

## 6. Property partnership tab

- Seller-finance instalment sale; existing bond or not, the transaction is the same.
- **Max price % = 100% − deposit %.** A rand deposit is converted to a % of market value.
- **Instalment:** 7% interest over 30 years.
- **Earliest settlement:** 0% deposit = 7.5 years; under 10% = 10 years; 10% or more = 15 years.
- If paid off, may take transfer immediately and register a bond in the seller's favour.

## 7. Output rules (every product tab)

- Headline first: **Yes** or **No**, with one line, e.g. "Yes – R80,000 headroom" or "No – instalment 28% above rent".
- On a **No**: still show all figures; the broken rule in bright red with the reason.
- On a **Yes**: show how well it works – the gap between the seller's ask and your maximum, in rand and %. Never pay more than the seller asks.
- A No on one product never hides the others.

## 8. Explainers

- A small light-bulb icon next to every rule and formula.
- Click (not hover) opens a pop-up with a thorough explanation; click outside closes it.
- All explainer text lives in one place, so it changes with the rules.

## 9. Contracts

- Source priority: **Lightstone** for legal names, ID numbers, marital status and property details. Kobus's details are the default and editable.
- If Lightstone and the seller's details don't match, flag it in red. Don't silently use Lightstone.

| Product | Documents |
|---|---|
| On-sale | OTP |
| Bond takeover | OTP + Addendum B (instalment sale) |
| Property partnership | OTP + Addendum A (Kustingsbrief) + Addendum B |

- Output: one merged PDF per product. Two products chosen = two PDFs.
- The three templates stay separate in the background, synced to the Google Drive originals. The existing Drive-to-analyzer sync must stay intact.

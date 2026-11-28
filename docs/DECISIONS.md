# Rebuild decisions

Decisions made while preparing the rebuild. SPEC.md says what the app does. This file records the choices behind it and what was decided about the old app.

## Scope

- **Hermes is out.** It was used early on and isn't used for the Deal Analyser any more; reports are done with Claude. Drop the `window.NSC` API, tab-number commands and HERMES-INTEGRATION.md. No Hermes compatibility work.
- **Drive ↔ analyser template sync is not a constraint.** The business doesn't depend on it. If it breaks, rebuild it.
- **Delete, don't blend.** Everything not in SPEC.md goes: Due Diligence, Negotiation (log + voice notes), Cash Offer, Installment, Disposition and Summary tabs, the summary PDF, seller contact links, preferred method, and the old ISA/BTL/STR/BRRRR/RTO exits.
- **Kept from the old app:** the Danger Zone delete-deal (behind a confirmation naming the deal).
- **Confirm details are correct = approval.** It replaces the old approve gate and moves the deal card to the approved lane.

## Inputs

- **Property report is the source of truth** for legal names (people and property). It's a PDF in the lead folder: usually Lightstone, sometimes Loom or WinDeed. There is no live Lightstone link; details are entered from the report.
- **Occupancy / eviction risk** becomes a third score, rated 1–5, next to Area and Condition. It feeds the dials that decide whether the property can be bought.

## Money rules

- **Transfer duty:** use the current SARS table (see "Cost tables" below).
- **Attorney fees:** use the Law Society (LPC) conveyancing guideline fee table, a banded table rather than a percentage. This replaces the old `(8500 + 1.1% × price) × 1.15` formula and the "fixed R14,860" mentioned in the spec.
- **Option-fee scale (bond takeover):** 2.5% / 3% / 5% / 7.5% / 10% for 1–5 years, as on leasetobuysa.co.za. The analyser and the website must always agree.

## Old deals

1. Export every deal in Supabase (pending and approved) to a CSV download.
2. Delete all of them from the current setup. Confirm the count first, because this can't be undone.
3. Only after the rebuild is tested and working, re-import them from the CSV, keeping only the fields the new data model uses.

## Cost tables

### Transfer duty (SARS)

Source: [sars.gov.za/tax-rates/transfer-duty](https://www.sars.gov.za/tax-rates/transfer-duty/), read 2026-11-20. SARS shows this table "with effect from 1 April 2025" and says the 1 April 2026 year has "no changes". The same table applies to people, companies and trusts.

| Value of property | Duty |
|---|---|
| R0 – R1 210 000 | 0% |
| R1 210 001 – R1 663 800 | 3% of the value above R1 210 000 |
| R1 663 801 – R2 329 300 | R13 614 + 6% of the value above R1 663 800 |
| R2 329 301 – R2 994 800 | R53 544 + 8% of the value above R2 329 300 |
| R2 994 801 – R13 310 000 | R106 784 + 11% of the value above R2 994 800 |
| Above R13 310 000 | R1 241 456 + 13% of the value above R13 310 000 |

### Conveyancing (transfer) fee: LSSA guideline

Source: LSSA *Guideline of Fees, Conveyancing*, effective 1 July 2026 ([PDF](https://www.lssa.org.za/wp-content/uploads/2026/06/CONVEYANCING-FEE-GUIDELINES-2026-FINAL.pdf)), Schedule column B. The same schedule covers sectional title. Fees are excl. VAT, so add 15%.

| Value of property | Fee (excl. VAT) |
|---|---|
| R100 000 or less | R6 875 |
| Over R100 000 to R500 000 | R6 875 + R1 100 per R50 000 *or part thereof* above R100 000 |
| Over R500 000 to R1 million | R15 675 + R2 120 per R100 000 *or part thereof* above R500 000 |
| Over R1 million to R5 million | R26 275 + R2 120 per R200 000 *or part thereof* above R1 million |
| Over R5 million | R68 675 + R5 340 per R1 million *or part thereof* above R5 million |

"Or part thereof" means each started step counts in full (round up). The base amounts at each band edge agree, e.g. R6 875 + 8 × R1 100 = R15 675.

### Bond cancellation: LSSA guideline

R3 375 excl. VAT for the consent to cancellation of a bond (Section on cancellation, item 1(a)).

### Deeds Office fees

Source: Government Notice 7180, Gazette 54225 of 27 February 2026 (Deeds Registries Act, reg. 84 schedule). It takes effect one month after publication, about 27 March 2026; conveyancers quote 1 April. The band is set by the greater of the price and the fair value.

| Value | Transfer fee |
|---|---|
| ≤ R100 000 | R50 |
| > R100 000 – R200 000 | R114 |
| > R200 000 – R300 000 | R727 |
| > R300 000 – R600 000 | R956 |
| > R600 000 – R800 000 | R1 346 |
| > R800 000 – R1m | R1 546 |
| > R1m – R2m | R1 738 |
| > R2m – R4m | R2 408 |
| > R4m – R6m | R2 922 |
| > R6m – R8m | R3 480 |
| > R8m – R10m | R4 068 |
| > R10m – R15m | R4 844 |
| > R15m – R20m | R5 818 |
| > R20m | R7 751 |

Other fees in the schedule:

- Lodgement: R52 per deed.
- Bond cancellation: R178.

### Lease to Buy SA terms (leasetobuysa.co.za homepage, read 2026-11-20)

- **Option fee by term:**

  | Term | Option fee |
  |---|---|
  | 1 yr | 2.5% |
  | 2 yrs | 3% |
  | 3 yrs | 5% |
  | 4 yrs | 7.5% |
  | 5 yrs | 10% |

  It is a % of the price, not refundable, and comes off the price on purchase.
- **Tenant-buyer price:** 20% above current market value, fixed for the lease.
- **Tenant-buyer rent:** 20% above the top of market rent, rising 7% a year. The tenant also pays rates, levies and maintenance.
- **Other fees:** R1 495 application fee, plus a refundable deposit of one month's rent.
- **Seller finance on the site:** 30 years at 12%–15.25% depending on deposit. This is the tenant-buyer's loan, not the partnership rule of 7%.

### No disbursement buffer

There is no disbursement buffer. Rates and levy clearance (the full outstanding amounts) are always the seller's cost, so they don't go into Kobus's costs. They only reduce what the seller nets.

## Grilling: round 1 answers (2026-11-20)

### On-sale

- **Structure:** a simultaneous transfer ("double close"). You can't assign contracts in SA. Kobus pays the costs of his own transfer (seller → Kobus) and the end buyer pays for theirs.
  - **Kobus's acquisition costs** = transfer duty + LSSA conveyancing fee + 15% VAT + Deeds Office fee (incl. the R52 lodgement fee), all worked out on his purchase price.
  - These costs depend on the price itself, so the maximum offer is found by solving for the price at which price + costs fit.
- **Fee:** R100 000 when market (as-is) value is below R1 million, otherwise 10% of market value. It is never based on ARV or on the purchase price. At exactly R1m both rules give R100 000.
- **Maximum offer:** the lower of:
  - the base offer (70% ARV − fee − acquisition costs − repairs), and
  - the best exit price, less the fee and acquisition costs.

  Every exit is shown with its own price. The headline is Yes when the seller's ask is at or below the maximum offer. Never offer more than the ask.
- **Landlord exit:** gross yield on the rent midpoint. Exit price = midpoint rent × 12 ÷ yield.
  - Cape Town metro: 10%
  - Gauteng, including Pretoria: 12%
  - Rest of SA: 14%
- **Region:** read from the property address. There is no dropdown.

### Scores

- **Area, Condition and Occupancy** are each set by hand, 1–5, with the scale shown next to each picker.
- **Occupancy scale:**
  - 5 = vacant, or the owner is leaving willingly
  - 4 = cooperative tenant, short notice
  - 3 = tenant on a long lease
  - 2 = difficult occupant
  - 1 = eviction needed

  Occupancy is shown as a dial only, with no rand cost. Occupancy 1 is a hard No on every product, as is area 1.

### Seller side

- **The seller pays:** agent commission, bond cancellation, and rates and levy arrears or clearance amounts. None of these reduce Kobus's price.
- **Seller net:** each tab shows what the seller nets at Kobus's price: price − bond balance − cancellation costs − commission − arrears. A shortfall shows in red.
- **Bond cancellation cost:** R3 375 + VAT (LSSA) + R178 (Deeds Office).
- **Commission:** a "% incl. VAT" field that appears only when "agent involved" is ticked. Default 7.5%.

### Bond takeover

- **Any red is a No:**
  - instalment more than 20% above the rent midpoint
  - price above 90% of market value
  - price above R2m
  - area 1 or occupancy 1

  Amber is a Yes with a warning line.
- **Instalment check:** stays on the rent **midpoint**. It's the safer test: if the tenant-buyer leaves, an ordinary tenant has to cover the instalment.
- **Option fee:** the website table above is correct.
- **Tenant-buyer price and rent:** the website's "+20% on market value" and "+20% on top rent" are **wrong**, and the website must be updated to match the analyser. The tenant-buyer pays **market value**, nothing more; Kobus pays at most 90%. Tenant-buyer rent sits halfway between the midpoint and the top of the rent range, rising 7% a year.

### Property partnership

- **Maximum price:**
  - Normally (100% − deposit %) × market value.
  - Up to **120% of market value** when all three hold: zero deposit, no early settlement, and a term of 20 years or more.
- **Cash-flow rule:** the rent must exceed the instalment (after the deposit) by at least **R500 a month per door**. A partnership is meant to cash-flow for a long time, grow the value, and pay the seller a regular, predictable return with no hassle.

## Grilling: round 2 answers (2026-11-20)

- **Region from address:** match the 4-digit postal code first, then place names. If neither matches, show "Region not recognised" in red and use Rest of SA (14%).
- **Repairs on on-sale exits:**
  - A, retail = 90% of as-is value, with no repairs deducted.
  - B, landlord = rent ÷ yield − repairs.
  - C, flipper = 70% ARV − repairs.
- **Partnership terms:**

  | Deposit | Maximum price | Earliest settlement |
  |---|---|---|
  | Above 0% | (100% − deposit %) × market value | 10 years (deposit under 10%) or 15 years (10% or more) |
  | 0% | 120% of market value | None, minimum term 20 years |

  The instalment is always 7% over 30 years on the price less the deposit. The 7.5-year rule is dropped.
- **Partnership cash flow:** the minimum *net* cash flow is R500 a month per door, after all expenses: the instalment and any other loans, rates, levies, maintenance savings (5%) and vacancy (5%).
- **Doors:** a door means a separate property. A house with a flat is 1 door, two semis are 2 doors, and each flat in a block is 1 door. New Input field **Doors**, default 1.
- **Bond takeover:** keeps the instalment-vs-midpoint colour bands; the R500 rule doesn't apply. The exit (tenant-buyer) section must show Kobus's monthly cash flow.
- **Transfer costs on bond takeover and partnership:** not shown. Instead, a flat **R15 000 recordal fee**, negotiated, is payable within 6 months of occupation and counts as Kobus's cost.

## Grilling: round 3 answers (2026-11-20)

- **Tenant-buyer rent** = (rent midpoint + rent top) ÷ 2, rising 7% a year.
- **Partnership net cash flow, per month:**
  - rent midpoint
  - − instalment
  - − rates
  - − levies, including special levies
  - − insurance (new Input field, default R500 a month, editable)
  - − 5% of rent for maintenance
  - − 5% of rent for vacancy
- **Bond takeover cash flow, per month:** the tenant-buyer pays everything else (rates, levies, insurance and so on), so it is:
  - tenant-buyer rent
  - − bond instalment
  - − 5% maintenance
  - − 5% vacancy

  It is shown for each of years 1–5.
- **Below R500 a door is a hard No** for a partnership, with the shortfall shown in rand.
- **R15 000 recordal fee:** applies to both bond takeover and partnership. It is shown under "Cash you need" (with the deposit, for partnership) and doesn't change the maximum price or the Yes/No.

## Grilling: round 4 answers (2026-11-20)

- **Repairs:** the ticked repairs come off the maximum price on bond takeover and partnership too. For bond takeover that gives 90% of market value − repairs. There's no separate option-fee discount calculation.
- **Seller's equity on bond takeover** (price − bond balance − arrears) is paid at signing, under "Cash you need" along with the R15 000 recordal fee. If the price is below bond + arrears, there's a red shortfall.
- **Rounding:** every maximum offer is rounded **down** to the nearest R5 000.
- **Contract mismatch flag:** red when the lead's seller name isn't among the registered owners typed from the property report. The comparison ignores capitals and spacing.
- **Contract price:** the agreed price from the Input tab, otherwise that product's maximum offer. If the agreed price is above the maximum offer, there's a red warning, but the PDF can still be generated.

## Corrections (2026-11-28, while building)

- **Earliest settlement (partnership) is the other way round.** The lower deposit has the later settlement: deposit above 0% and under 10% = **15 years**; 10% or more = **10 years**. 0% stays: no early settlement, minimum term 20 years. This replaces the table in round 2.
- **Colours mean the same on every tab:** green = fine, yellow = warning (still a Yes), red = No. On the bond takeover price band, R1.5m–R2m is yellow with a warning (no orange, and R1.8m–R2m is not red); only above R2m is red, a hard No. Below R500k is yellow with a warning.
- **Seller shortfall** (price below bond + arrears) is a warning, not a No: the seller can choose to pay in.
- **On-sale maximum:** the 70% rule (70% of ARV − fee − repairs − acquisition costs) sets the most Kobus can pay. The three exits are shown for information. The offer is the seller's price when that is lower.
- **Other loans:** new Input field (monthly), deducted in the partnership net cash flow.
- **Occupancy dial** shows on every product tab.
- **Arrears are kept separate:** three Input fields, rates arrears, levies arrears and bond arrears (`ratesArrears`, `leviesArrears`, `bondArrears`), never mixed into one figure. Some can be caught up over time; an urgent one that needs settling may change the deal's numbers. Every place that used arrears shows each type on its own line. Seller nets = price − bond balance − bond arrears − bond cancellation − commission − rates arrears − levies arrears (rates and levies arrears are the seller's cost; bond arrears are settled with the bond). Bond takeover: price vs bond balance + bond arrears + rates arrears + levies arrears; below that is the seller's shortfall, a yellow warning. Deals saved with the old single `arrears` field read it as rates arrears, only when none of the three new fields is saved. No "urgent" flag yet: the types are only kept separate and visible.
- **Never-buy property is a hard No:** dilapidated houses, unfinished houses and vacant land are a No on every product, like area 1 and occupancy 1. New choice in the Scores section of the Input tab, "Never-buy property" (`neverBuyCondition`: blank, dilapidated, unfinished or vacant land). The headline names which one.
- **Bond takeover: cash you need = agreed deposit + R15 000 recordal fee**, not the seller's equity. "Bond takeover" is a marketing term: Kobus buys on an instalment sale and keeps paying the bond. The deposit (the Input tab deposit) is agreed with the seller and may be zero; it is always aimed at R0, and added to only as the seller's situation needs: toward any or all of the arrears (or enough to bring one out of the red), moving costs, or other debt. Balance paid by instalments = price − deposit. The price vs bond + arrears shortfall stays a yellow warning (the seller's issue, not a No). None of this changes the maximum offer or the Yes/No.

<!-- Contract corrections (Contracts tab / documents) -->
- **Bond takeover deposit on the Deed** is the agreed deposit from the Input tab (may be zero, and is aimed at zero; it goes toward arrears, moving costs or other debt), not the seller's equity. Addendum B balance = price − deposit for both bond takeover and partnership. A zero deposit leaves the Deed's deposit fields blank.
- **Bond takeover rate and term.** "Our interest must match the bank's and/or be just above, and the remaining term must only be a few months extra to ensure we cover their payment first; 2–3 months are fine." The Contracts tab takes the bank's rate and remaining months from the bond statement. The Addendum B rate defaults to the bank's rate and the term to the bank's remaining months + 3; both stay editable. Addendum B instalment = standard amortisation of (price − deposit) at the contract rate over the contract term, shown next to the bank instalment from the Input tab. Yellow warnings: contract rate below the bank's; term shorter than the bank's remaining term or more than 3 months longer; contract instalment below the bank instalment ("doesn't cover the seller's bond payment").
- **Settlement on the contract.** The registration (transfer) date is the start. If an early settlement date is agreed, it is typed on the Contracts tab (any product with Addendum B) and fills the addenda's balloon fields: balloon date = that date, balloon amount = the balance still owed on it (standard amortisation of the financed balance at the contract rate; every monthly instalment due on or before the date counts as paid, counted from the first instalment date – the typed one, else one month after the transfer date; no part-month interest). Blank = no balloon, the sale runs its full term. Earliest-settlement rules are not written into the special conditions. Partnership: yellow warning when the agreed date is before the earliest settlement allowed, counted from the transfer date (deposit under 10% → 15 years, 10% or more → 10 years, 0% → no early settlement, 20-year minimum). To check: the amount against Kobus's Excel example on his Drive.
- **Attorneys by region** (replaces the STBB default). Cape Town metro: MMD Attorneys – Anneme van Berge (anneme@mmdlaw.co.za, 021 204 3379 office / 082 851 7903 cell, 1 Lourensford Road, Somerset West, 7129). KwaZulu-Natal: McGarr & Co. – Elsabé Els (039 312 2662 office / 082 257 5684 cell, no email, 41 Boyes Lane, Margate, 4275). Everywhere else: blank until Kobus has new attorneys. The deal's attorney fields are blank by default; the contract uses the typed attorney if any field is filled, else the default for the deal's address (Input tab address, else the property's street fields). Deals saved with the old STBB default unchanged count as blank. KZN is detected by postal code 2900–4709 (approximate) or place name; the Cape Town / Gauteng / Rest of SA region and yields are unchanged.
- **Contract warnings are yellow** (no price yet, agreed price above maximum, seller name mismatch, more than 2 owners): none of them is a No, and the PDF can always be generated. This replaces "red" for the mismatch flag and the above-maximum warning in round 4.
- **Settlement amount checked against Kobus's Excel sheet** ("Repayment Calculators", Seller Finance tab): R1m, 5% deposit, 7% over 20 years, settled after 90 instalments → R734 947.56 owed; the analyser matches to the cent.
- **The settlement amount is final, not an estimate.** For instalment agreements it comes from Kobus's monthly repayment schedule (the same maths as the Repayment Calculators sheet), which he sends to the attorney. Never word it as "approximately" or "to be confirmed by the attorney". The app never writes early-settlement text into the special conditions; deal 45 had such text from the old app, removed 2026-11-28 (the original is still in `deals_backup_20261128`).
- **Thousand separators while typing:** every number box shows spaces between thousands as you type ("1 000 000"); a decimal comma or point is accepted. The stored value is the plain number.

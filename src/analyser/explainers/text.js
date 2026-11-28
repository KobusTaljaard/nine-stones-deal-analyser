// Every explainer in the analyser, in one place (SPEC §8), so the text changes
// with the rules. Keyed by a stable id; the tabs refer to these ids with
// <Explainer id="…" />, and the verdict rules map to them through
// RULE_EXPLAINERS below.
//
// Each entry: { title, body }. body is a list of blocks:
//   "a string"          – a paragraph
//   ["item", "item"]    – a bulleted list
// Plain text only, no HTML. Rand amounts are written R1 000 style.
//
// Sources: docs/SPEC.md and docs/DECISIONS.md (DECISIONS wins), and the code
// in products/, costs/, model/ and region.js. If a rule changes there, change
// its explainer here.

export const EXPLAINERS = {
  // ─── Verdicts ──────────────────────────────────────────────────────────────

  "onSale.verdict": {
    title: "How the On-sale Yes or No is decided",
    body: [
      "The headline answers one question: can you buy this property at the seller's price and still make your fee when you sell it on?",
      "It is worked out in this order:",
      [
        "Area 1, occupancy 1, or a dilapidated house, unfinished house or vacant land is a No straight away, whatever the numbers say.",
        "Until ARV, market (as-is) value and the asking price are entered, it says \"Can't assess yet\" and lists what's missing.",
        "Otherwise it is Yes when the seller's price (the agreed on-sale price if there is one, otherwise the asking price) is at or below your maximum offer, and No when it is above it.",
      ],
      "Your maximum offer comes from the 70% rule: 70% of ARV − fee − repairs − your acquisition costs, rounded down to R5 000. The three exits are shown for information; they don't change the maximum.",
      "On a Yes, the headroom is your maximum offer less the seller's price, in rand and as a % of the seller's price. Example: the seller asks R750 000 and your maximum offer is R850 000, so the headroom is R100 000 (13.3%). You still offer only R750 000: never more than the seller asks.",
      "On a No, every figure is still shown below, and the broken rule is in red with the reason.",
      "If it's a No: check that the inputs are right (ARV, as-is value, rent range, repairs), then try for a lower price. The \"above the maximum\" amount is how far the seller has to come down. A No here doesn't rule out a bond takeover or a partnership on the same property.",
    ],
  },

  "bondTakeover.verdict": {
    title: "How the Bond takeover Yes or No is decided",
    body: [
      "A bond takeover works when the bond instalment you take over can be covered by rent, and you're buying well below market value.",
      "Any red line is a No:",
      [
        "Area 1, occupancy 1, or a dilapidated house, unfinished house or vacant land (checked first, whatever the numbers say).",
        "The bond instalment is more than 20% above the rent midpoint.",
        "The seller's price is above 90% of market value.",
        "The seller's price is above your maximum offer (90% of market value less repairs, rounded down to R5 000). This line only shows when the 90% check passes, so the same problem isn't shown twice.",
        "Your price is above R2 million.",
      ],
      "Colours mean the same on every tab: green is fine, yellow is a warning (still a Yes), red is a No. The warnings here are an instalment up to 20% above the rent midpoint (labelled amber, in the same warning colour), and a price below R500 000 or from R1.5 million to R2 million.",
      "A seller shortfall (your price below the bond balance plus the bond, rates and levies arrears) is also a warning, not a No: it's the seller's issue, and the seller can choose to pay in the difference.",
      "Until market value, the asking price, the bond instalment and the rent range are entered, it says \"Can't assess yet\".",
      "On a Yes, the headroom is your maximum offer less the seller's price, in rand and as a % of the seller's price. You never offer more than the seller asks.",
      "The agreed deposit (aim for R0) and the R15 000 recordal fee are shown under \"Cash you need\". They don't change the Yes or No.",
    ],
  },

  "partnership.verdict": {
    title: "How the Partnership Yes or No is decided",
    body: [
      "A property partnership is a seller-financed instalment sale: you pay the seller a deposit and a monthly instalment at 7% over 30 years. It has to pay its way every month for a long time.",
      "Any broken rule is a No:",
      [
        "Area 1, occupancy 1, or a dilapidated house, unfinished house or vacant land (checked first, whatever the numbers say).",
        "The seller's price is above your maximum price (set by the deposit, less repairs, rounded down to R5 000).",
        "The net cash flow is less than R500 a month per door, after the instalment and every running cost.",
      ],
      "Until market value, the asking price and the rent range are entered, it says \"Can't assess yet\".",
      "On a Yes, the headroom is your maximum price less the seller's price, in rand and as a % of the seller's price. You never pay more than the seller asks.",
      "The deposit and the R15 000 recordal fee are shown under \"Cash you need\". The recordal fee doesn't change the Yes or No.",
      "If it's a No on cash flow, a lower price, a bigger deposit or a higher rent are the levers: each one lowers the instalment or raises the income.",
    ],
  },

  // ─── Rules shared by every product ─────────────────────────────────────────

  "hardNo.neverBuy": {
    title: "Never buy: area 1, occupancy 1, or a never-buy property",
    body: [
      "These rule a deal out on every product, whatever the figures say:",
      [
        "Area 1 – a rural township. There is no buyer or tenant pool deep enough to get out again.",
        "Occupancy 1 – an eviction is needed. Evictions in South Africa are slow, costly and uncertain (the PIE Act process runs through the courts), and you can't plan an exit around them.",
        "A dilapidated house, an unfinished house or vacant land – marked under \"Never-buy property\" in the Scores section of the Input tab. The headline names which one.",
      ],
      "This is checked before anything else, even before all the figures are entered, so the headline says No straight away.",
      "Every other score (area 2–5, condition 1–5, occupancy 2–5) never disqualifies a deal: it only shows how low you need to go.",
      "What to do: if a score or the never-buy property was set wrongly, correct it on the Input tab. If it's right, walk away from this one.",
    ],
  },

  sellerPrice: {
    title: "The seller's price",
    body: [
      "Each product is tested against the price the seller wants for that product:",
      [
        "the agreed price for this product, when one is entered on the Input tab (numbers agreed in the conversation), otherwise",
        "the seller's asking price.",
      ],
      "Each product carries its own price, because a seller may accept a lower price for a quick cash sale than for a bond takeover or a partnership.",
    ],
  },

  neverAboveAsk: {
    title: "Your offer: never more than the seller asks",
    body: [
      "Your offer is the lower of the seller's price and your maximum.",
      "Offer = lower of (seller's price, maximum)",
      "The maximum is the most the deal can stand. If the seller asks less, you pay what they ask and keep the difference as headroom. Example: maximum R850 000, seller asks R750 000, so you offer R750 000 and have R100 000 of headroom.",
      "Costs, the seller-net block and cash you need are all worked out at this offer price.",
    ],
  },

  rounding5k: {
    title: "Rounded down to R5 000",
    body: [
      "Every maximum offer (On-sale, Bond takeover and Partnership) is rounded down to the nearest R5 000.",
      "Maximum = R5 000 × whole number of (unrounded maximum ÷ R5 000)",
      "Examples: R853 999 becomes R850 000; R849 999 becomes R845 000. A maximum of zero or less becomes R0: an offer is never negative.",
      "It always rounds down, never to the nearest, so the rounding can only make the offer safer. It also gives a clean number to put to the seller.",
    ],
  },

  repairs: {
    title: "Repairs",
    body: [
      "Repairs are the items ticked on the Input tab. A tick means \"replace\". These are estimates for deciding the deal; real quotes come in the inspection period.",
      [
        "Kitchen: R250 000",
        "Main bathroom: R125 000",
        "En-suite (shower): R75 000",
        "Painting inside and out (freestanding and townhouses): R46 000 + R80 per m². About R60 000 for a 3–4 bed (175 m²), R70 000 for 300 m².",
        "Painting inside only (apartments): R250 per m², at least R8 000. About R15 000 for a small 2-bed (60 m²).",
        "Flooring: R500 per m² for houses and townhouses, R300 per m² for apartments.",
      ],
      "Painting and flooring are priced by size, so they count as R0 until the size in m² is entered. Roof and garden are not included.",
      "Where repairs come off:",
      [
        "On-sale: the base offer (70% of ARV − fee − costs − repairs), and the landlord and flipper exits. Not the retail exit, which is based on the as-is value.",
        "Bond takeover: 90% of market value − repairs.",
        "Partnership: the deposit rule × market value − repairs.",
      ],
      "If a deal fails only because of repairs, get real quotes before you walk away; the estimates are deliberately round.",
    ],
  },

  rentMidpoint: {
    title: "Rent midpoint",
    body: [
      "The rent is entered as a range, low to high. The midpoint is the average:",
      "Rent midpoint = (low rent + high rent) ÷ 2",
      "Example: R8 000 – R10 000 gives a midpoint of R9 000.",
      "The midpoint is the safe figure for what an ordinary tenant will pay. It's used for the landlord exit (On-sale), the instalment check (Bond takeover) and the monthly cash flow (Partnership).",
    ],
  },

  recordalFee: {
    title: "Recordal fee: R15 000",
    body: [
      "On a bond takeover and a partnership there's no transfer at the start, so no transfer duty or conveyancing is shown. Instead you pay a flat R15 000 recordal fee, negotiated, payable within 6 months of occupation.",
      "It's your cost, so it shows under \"Cash you need\". It doesn't change the maximum price or the Yes/No.",
    ],
  },

  region: {
    title: "Region from the address",
    body: [
      "The region sets the landlord yield (Cape Town metro 10%, Gauteng 12%, rest of SA 14%). There is no dropdown; it's read from the property address:",
      [
        "First the 4-digit postal code. For example 7100–7159, 7400–7599 and 7700–8099 are in the Cape Town metro; 0001–0199 (Pretoria) and most of 1400–2199 (Ekurhuleni, West Rand, Soweto, Sedibeng, Johannesburg) are in Gauteng. Any other code is the rest of SA.",
        "If there's no postal code, place names (suburbs and towns) are matched.",
      ],
      "If neither matches, it shows \"Region not recognised\" in red and uses the rest of SA yield of 14%, the strictest one.",
      "What to do: add the postal code to the address on the Input tab.",
    ],
  },

  // ─── Scores ────────────────────────────────────────────────────────────────

  "scores.area": {
    title: "Area score",
    body: [
      "Set by hand on the Input tab, 1 to 5. It measures how deep the pool of buyers and tenants is.",
      [
        "5 – dense metro (e.g. Durbanville)",
        "4 – established suburb or large town, steady demand",
        "3 – smaller town or outer suburb, moderate demand",
        "2 – slow rural town (e.g. Kuruman)",
        "1 – rural township: never buy",
      ],
      "The gauge doesn't disqualify a deal (except area 1); it shows how low to go. The weaker the area, the fewer buyers, so the lower your price has to be.",
      "On-sale: area 5 lets the flipper exit go to 80% of ARV instead of 70%.",
    ],
  },

  "scores.condition": {
    title: "Condition score",
    body: [
      "Set by hand on the Input tab, 1 to 5.",
      [
        "5 – perfect",
        "4 – cosmetic only: paint and minor fixes",
        "3 – some rooms need replacing (e.g. kitchen or bathroom)",
        "2 – major work: several rooms plus roof, plumbing or electrics",
        "1 – complete makeover",
      ],
      "Never buy dilapidated or unfinished houses, or vacant land. These aren't a condition score: mark them under \"Never-buy property\" on the Input tab, and every product gives a hard No.",
      "The gauge doesn't disqualify a deal; it shows how low to go. The money side of condition is the repair tick-list, which comes off your maximum.",
    ],
  },

  "scores.occupancy": {
    title: "Occupancy score",
    body: [
      "Set by hand on the Input tab, 1 to 5. It measures the risk of getting the occupant out.",
      [
        "5 – vacant, or the owner is leaving willingly",
        "4 – cooperative tenant, short notice",
        "3 – tenant on a long lease",
        "2 – difficult occupant",
        "1 – eviction needed: never buy",
      ],
      "Occupancy has no rand cost in the analyser. It's shown as a dial on every product tab. Occupancy 1 is a hard No on every product. Scores 2–5 never disqualify, but the lower the score, the longer and costlier vacant occupation may be, so go lower on price.",
    ],
  },

  "onSale.combination": {
    title: "Area and condition together",
    body: [
      "The line under the gauges reads the area and condition scores together and says who is likely to buy and how low to go. For example:",
      [
        "Strong area, good property – easy to sell to any buyer.",
        "Good property, weak area – you'll need a partner or agent to sell.",
        "Weak area, full makeover – the hardest sell; only at a rock-bottom price.",
      ],
      "It's guidance, not a rule: the gauges never disqualify a deal, except area 1, which is never buy whatever the condition. Occupancy isn't part of this line.",
    ],
  },

  "bondTakeover.area": {
    title: "Area on a bond takeover",
    body: [
      "On a bond takeover the area score shows the depth of the rental and tenant-buyer pool. You need a tenant-buyer to take the property, and if they leave, an ordinary tenant to cover the instalment.",
      "5 is a dense metro with plenty of tenants; 2 is a slow rural town; 1 (rural township) is never buy.",
      "The gauge doesn't disqualify a deal (except area 1). A weak area means it will take longer to find a tenant-buyer, so be stricter on the instalment and the price.",
    ],
  },

  "bondTakeover.condition": {
    title: "Condition on a bond takeover",
    body: [
      "Work needed means a rent-ready budget before a tenant-buyer moves in. That budget is the repair tick-list, and it comes off your maximum offer: 90% of market value − repairs.",
      "There's no separate option-fee discount calculation.",
      "The gauge itself doesn't disqualify a deal; it shows how low to go.",
    ],
  },

  // ─── On-sale ───────────────────────────────────────────────────────────────

  "onSale.fee": {
    title: "On-sale fee",
    body: [
      "Your fee for finding and closing the deal is built into the offer:",
      [
        "R100 000 when the market (as-is) value is below R1 million,",
        "otherwise 10% of market value.",
      ],
      "It's always based on the as-is market value, never on ARV and never on your purchase price. At exactly R1 million both rules give R100 000.",
      "Examples: as-is value R800 000 gives a fee of R100 000; R1 500 000 gives R150 000.",
      "The fee comes off the base offer (the 70% rule that sets your maximum), so it's built into every offer you make.",
    ],
  },

  "onSale.baseOffer": {
    title: "Base offer",
    body: [
      "The 70% rule. The base offer is the most you can pay: it leaves room for a buyer's margin, your fee, your costs and the repairs. It sets your maximum offer.",
      "Budget = 70% of ARV − fee − repairs",
      "Base offer = the highest price where price + your acquisition costs ≤ budget",
      "Your costs (transfer duty, conveyancing, VAT, Deeds Office) depend on the price itself, so the analyser solves for the price that fits rather than subtracting a fixed amount.",
      "Example: ARV R1 400 000, fee R100 000, no repairs. Budget = R980 000 − R100 000 = R880 000. The price that fits is R850 623, with about R29 377 of costs on top.",
      "ARV (after-repair value) is what the property is worth once fixed up. If the base offer looks low, check the ARV and the repairs first.",
    ],
  },

  "onSale.exitCap": {
    title: "Best exit less fee and costs",
    body: [
      "What you could pay if you priced off the best-paying exit and still kept your fee after your costs.",
      "Budget = best exit price − fee",
      "Limit = the highest price where price + your acquisition costs ≤ budget",
      "The best exit is the highest-priced of the three exits (retail, landlord, flipper) that can be priced from what's entered.",
      "Example: the landlord exit is R1 080 000 and the fee is R100 000, so the budget is R980 000 and the limit is R948 185.",
      "This is shown for information. The most you can pay is set by the 70% rule (the base offer), not by the exits. With an ARV entered this figure is never below the base offer anyway: the flipper exit alone (70% of ARV − repairs) less the fee is the same budget as the base offer, and the best exit is at least that.",
      "Use it to see how much room the best exit leaves above your offer.",
    ],
  },

  "onSale.maximumOffer": {
    title: "On-sale maximum offer",
    body: [
      "The 70% rule sets the most you can pay:",
      "Maximum offer = base offer (70% of ARV − fee − repairs − your acquisition costs), rounded down to R5 000",
      "Example: a base offer of R850 623 rounds down to R850 000.",
      "The three exits (retail, landlord, flipper) are shown for information: they tell you who is likely to buy and at what price, but they don't change the maximum. The \"best exit less fee and costs\" line is never below the base offer when an ARV is entered, so the lower of the two is always the base offer.",
      "Your offer is the seller's price when that is lower than the maximum.",
      "If the seller asks more than this, the headline is a No and shows how far above the maximum the ask is.",
    ],
  },

  "onSale.withinMaximum": {
    title: "Seller's price within the maximum offer",
    body: [
      "The On-sale rule: the seller's price (agreed or asking) must be at or below your maximum offer.",
      "Passes when: seller's price ≤ maximum offer",
      "The maximum offer is the 70% rule: 70% of ARV − fee − repairs − your acquisition costs, rounded down to R5 000.",
      "If it fails, the reason says how much the seller's price is above the maximum. That's how far the seller needs to come down for the deal to work. If the maximum is R0, the fee, repairs and costs leave no room at all.",
    ],
  },

  "onSale.exitRetail": {
    title: "Exit A – Retail buyer",
    body: [
      "Selling to an ordinary home buyer, about 10% below the as-is value so it sells quickly. Shown for information: the exits don't change your maximum offer.",
      "Retail exit = 90% of market (as-is) value",
      "No repairs are deducted: a retail buyer buys the property as it is.",
      "Example: as-is value R1 000 000 gives R900 000.",
      "Works best with higher area and condition scores. In a weak area or with lots of work, retail buyers are scarce.",
    ],
  },

  "onSale.exitLandlord": {
    title: "Exit B – Landlord-investor",
    body: [
      "Selling to an investor who buys for rent. A landlord pays what the rent justifies at their minimum gross yield, so the yield sets the price. Shown for information: the exits don't change your maximum offer.",
      "Landlord exit = rent midpoint × 12 ÷ yield − repairs",
      [
        "Cape Town metro: 10%",
        "Gauteng, including Pretoria: 12%",
        "Rest of SA: 14%",
      ],
      "The region is read from the address. If it isn't recognised, the 14% rest of SA yield is used.",
      "Example: rent R8 000 – R10 000 (midpoint R9 000) in Bellville, no repairs: R9 000 × 12 ÷ 10% = R1 080 000. The same rent in Gauteng gives R900 000, and in the rest of SA R771 429.",
      "Gross yield is the year's rent as a % of the price, before any costs.",
    ],
  },

  "onSale.exitFlipper": {
    title: "Exit C – Fix-and-flipper",
    body: [
      "Selling to someone who renovates and resells. A flipper pays at most 70% of ARV, less the repairs they'll have to do. Shown for information: the exits don't change your maximum offer.",
      "Flipper exit = 70% of ARV − repairs",
      "Only when area = 5 can it go up to 80% of ARV − repairs. Never more.",
      "Example: ARV R1 400 000, no repairs: R980 000 (or R1 120 000 at 80% in an area 5).",
      "Your maximum offer always uses 70% of ARV, so the 80% figure shows what a flipper could pay in a top area but doesn't raise your maximum offer.",
    ],
  },

  // ─── Acquisition costs (On-sale) ────────────────────────────────────────────

  "costs.acquisition": {
    title: "Your acquisition costs",
    body: [
      "An on-sale is a simultaneous transfer (\"double close\"): the property transfers from the seller to you, and from you to the end buyer. Contracts can't be assigned in South Africa. You pay the costs of your own transfer; the end buyer pays for theirs.",
      "Your costs = transfer duty + conveyancing fee + 15% VAT on it + Deeds Office fee + R52 lodgement",
      "All of them are worked out on your purchase price, so they're shown at your offer.",
      "Examples:",
      [
        "At R800 000: no duty, conveyancing R22 035, VAT R3 305, Deeds Office R1 346, lodgement R52. Total R26 738.",
        "At R1 500 000: duty R8 700, conveyancing R32 635, VAT R4 895, Deeds Office R1 738, lodgement R52. Total R48 020.",
      ],
      "There's no disbursement buffer. Rates and levy clearance, bond cancellation and agent commission are the seller's costs and don't reduce your price.",
    ],
  },

  "costs.transferDuty": {
    title: "Transfer duty (SARS)",
    body: [
      "Tax on buying property, from the current SARS table (with effect from 1 April 2025, no change for 2026/27). It is the same for people, companies and trusts.",
      [
        "R0 – R1 210 000: 0%",
        "R1 210 001 – R1 663 800: 3% of the value above R1 210 000",
        "R1 663 801 – R2 329 300: R13 614 + 6% of the value above R1 663 800",
        "R2 329 301 – R2 994 800: R53 544 + 8% of the value above R2 329 300",
        "R2 994 801 – R13 310 000: R106 784 + 11% of the value above R2 994 800",
        "Above R13 310 000: R1 241 456 + 13% of the value above R13 310 000",
      ],
      "Examples: R1 000 000 pays no duty. R1 500 000 pays 3% × R290 000 = R8 700. R2 000 000 pays R13 614 + 6% × R336 200 = R33 786.",
    ],
  },

  "costs.conveyancing": {
    title: "Conveyancing fee (LSSA guideline)",
    body: [
      "The transferring attorney's fee, from the LSSA conveyancing fee guideline (effective 1 July 2026, schedule column B). It's a banded table, excluding VAT:",
      [
        "R100 000 or less: R6 875",
        "Over R100 000 to R500 000: R6 875 + R1 100 per R50 000 or part thereof above R100 000",
        "Over R500 000 to R1 million: R15 675 + R2 120 per R100 000 or part thereof above R500 000",
        "Over R1 million to R5 million: R26 275 + R2 120 per R200 000 or part thereof above R1 million",
        "Over R5 million: R68 675 + R5 340 per R1 million or part thereof above R5 million",
      ],
      "\"Or part thereof\" means every step you start counts in full.",
      "Example: R800 000 is R300 000 above R500 000, so 3 steps: R15 675 + 3 × R2 120 = R22 035 excl. VAT. R820 000 would be 4 steps: R24 155.",
    ],
  },

  "costs.vat": {
    title: "VAT on conveyancing",
    body: [
      "The LSSA fee is quoted excluding VAT, so 15% VAT is added.",
      "VAT = 15% × conveyancing fee",
      "Example: on a R22 035 fee, VAT is R3 305.25, so the attorney's bill is R25 340.25.",
      "Transfer duty and Deeds Office fees carry no VAT.",
    ],
  },

  "costs.deedsOffice": {
    title: "Deeds Office transfer fee",
    body: [
      "The registration fee charged by the Deeds Office (Government Notice 7180, 27 February 2026). The band is set by the greater of the price and the fair value; the analyser uses the market (as-is) value as the fair value.",
      [
        "Up to R100 000: R50",
        "Over R100 000 – R200 000: R114",
        "Over R200 000 – R300 000: R727",
        "Over R300 000 – R600 000: R956",
        "Over R600 000 – R800 000: R1 346",
        "Over R800 000 – R1m: R1 546",
        "Over R1m – R2m: R1 738",
        "Over R2m – R4m: R2 408",
        "Over R4m – R6m: R2 922",
        "Over R6m – R8m: R3 480",
        "Over R8m – R10m: R4 068",
        "Over R10m – R15m: R4 844",
        "Over R15m – R20m: R5 818",
        "Over R20m: R7 751",
      ],
      "Example: you buy at R800 000 but the as-is value is R1 000 000, so the R1 546 band applies.",
    ],
  },

  "costs.lodgement": {
    title: "Lodgement fee",
    body: [
      "A flat R52 Deeds Office fee for lodging each deed, from the same schedule as the transfer fee. One deed is lodged for your transfer.",
    ],
  },

  // ─── Seller side ───────────────────────────────────────────────────────────

  sellerNet: {
    title: "What the seller nets",
    body: [
      "What the seller walks away with at your offer. These are all the seller's costs: none of them reduce your price.",
      "Seller nets = price − bond balance − bond arrears − bond cancellation − agent commission − rates arrears − levies arrears",
      "Each type of arrears is shown on its own line: they are never lumped together, because some can be caught up over time and others may need settling now.",
      "Example: price R850 000, bond R600 000, bond arrears R6 000, cancellation R4 059, no agent, rates arrears R10 000: the seller nets R229 941.",
      "If the result is below zero there's a shortfall: the seller has to bring in that amount to cancel the bond and pay the costs. It's a warning, not a No: the seller can choose to pay in.",
      "Use it in the conversation: it shows the seller exactly what they'll receive, and if there's a shortfall, that you can't simply pay more than the deal allows to cover it.",
    ],
  },

  "sellerNet.bondCancellation": {
    title: "Bond cancellation",
    body: [
      "Cancelling the seller's existing bond costs the seller:",
      "R3 375 (LSSA guideline) + 15% VAT + R178 Deeds Office fee = R4 059.25",
      "It only applies when there's a bond balance. It's the seller's cost and doesn't reduce your price.",
    ],
  },

  "sellerNet.commission": {
    title: "Agent commission",
    body: [
      "Only when \"agent involved\" is ticked on the Input tab. The rate is entered incl. VAT; the default is 7.5%.",
      "Commission = commission % × your price",
      "Example: 7.5% of R850 000 is R63 750.",
      "The seller pays the agent out of the price. It doesn't reduce your price.",
    ],
  },

  "sellerNet.ratesArrears": {
    title: "Rates arrears",
    body: [
      "Outstanding municipal rates, entered on the Input tab. Rates clearance (the full outstanding amount) is always the seller's cost, so it comes out of what the seller nets, not out of your price.",
      "Kept separate from levies and bond arrears: one may be caught up over time while another needs settling now.",
    ],
  },

  "sellerNet.leviesArrears": {
    title: "Levies arrears",
    body: [
      "Outstanding levies (including special levies), entered on the Input tab. Levy clearance (the full outstanding amount) is always the seller's cost, so it comes out of what the seller nets, not out of your price.",
      "Kept separate from rates and bond arrears: one may be caught up over time while another needs settling now.",
    ],
  },

  "sellerNet.bondArrears": {
    title: "Bond arrears",
    body: [
      "Missed bond instalments, on top of the bond balance, entered on the Input tab. To cancel the bond the bank must be paid the balance and the arrears, so the arrears also reduce what the seller nets.",
      "Kept separate from rates and levies arrears: one may be caught up over time while another needs settling now.",
    ],
  },

  // ─── Bond takeover ─────────────────────────────────────────────────────────

  "bondTakeover.instalmentVsRent": {
    title: "Instalment vs rent",
    body: [
      "The bond instalment you take over, against the rent midpoint.",
      [
        "Green: instalment at or below the rent midpoint.",
        "Amber (the yellow warning colour): up to 20% above it. Still a Yes, with a warning.",
        "Red: more than 20% above it. A No.",
      ],
      "Example: rent R8 000 – R10 000 gives a midpoint of R9 000. An instalment up to R9 000 is green, up to R10 800 is amber, above R10 800 is red.",
      "Why the midpoint and not the tenant-buyer rent: it's the safer test. If the tenant-buyer leaves, an ordinary tenant has to cover the instalment.",
      "A lower price doesn't fix this: the instalment is what it is when you take the bond over. If it's red, the only fixes are a higher realistic rent, or a different product (an on-sale or a partnership with its own instalment).",
    ],
  },

  "bondTakeover.priceVsMarket": {
    title: "Price vs market value: 90% cap",
    body: [
      "On a bond takeover you pay at most 90% of market value. That's a hard cap.",
      "Passes when: seller's price ≤ 90% × market value",
      "Example: market value R1 000 000 gives a cap of R900 000. A seller asking R920 000 (92%) is a No.",
      "Why: the tenant-buyer pays market value and nothing more. The 10% gap is your margin for the risk, the holding period and a quick exit.",
      "If it fails, the seller's price has to come down to 90% of market value or below.",
    ],
  },

  "bondTakeover.withinMaximum": {
    title: "Seller's price within the maximum offer",
    body: [
      "Repairs and the R5 000 rounding can pull your maximum offer below the 90% cap. This rule checks the seller's price against the maximum itself.",
      "Maximum offer = 90% of market value − repairs, rounded down to R5 000",
      "Passes when: seller's price ≤ maximum offer",
      "It only shows when the 90% check passes, so an over-priced deal doesn't show two red lines for the same thing.",
      "If it fails, the reason says how far above the maximum the seller's price is.",
    ],
  },

  "bondTakeover.priceBand": {
    title: "Purchase price band",
    body: [
      "Bond takeovers work best in a price range where tenant-buyers are plentiful and the bond is manageable. The band runs R500 000 to R2 million, ideal around R750 000. It's tested at your price (the lower of the seller's price and your maximum).",
      [
        "Below R500 000: yellow, below the target band. A Yes with a warning.",
        "R500 000 – R750 000: yellow shading to green, approaching the ideal.",
        "R750 000 – R1.5 million: green, the ideal range.",
        "R1.5 million – R2 million (R2 million itself included): yellow, the high end. A Yes with a warning.",
        "Above R2 million: red, a hard No.",
      ],
      "The market value may be more than R2 million; only your price counts. As on every tab, green is fine, yellow is a warning and red is a No.",
    ],
  },

  "bondTakeover.maximumOffer": {
    title: "Bond takeover maximum offer",
    body: [
      "Maximum offer = 90% of market value − repairs, rounded down to R5 000",
      "Example: market value R1 000 000 and a kitchen to replace (R250 000): R900 000 − R250 000 = R650 000.",
      "The repairs are your rent-ready budget. No transfer costs are deducted: on a bond takeover you pay the R15 000 recordal fee instead, and it doesn't change the maximum.",
    ],
  },

  "bondTakeover.cashYouNeed": {
    title: "Cash you need (bond takeover)",
    body: [
      "The cash you put in at the start:",
      "Cash you need = agreed deposit + R15 000 recordal fee",
      "\"Bond takeover\" is a marketing term: you don't really take over the bond. You buy on an instalment sale and keep paying the seller's bond. So you don't pay the seller's equity at signing; you pay only the deposit you agree with the seller.",
      "Example: an agreed deposit of R20 000 to bring the bond arrears out of the red, plus the recordal fee: R35 000. With no deposit it's the R15 000 recordal fee alone.",
      "This doesn't change the maximum offer or the Yes/No. It tells you how much cash the deal ties up.",
    ],
  },

  "bondTakeover.deposit": {
    title: "Deposit (bond takeover)",
    body: [
      "An amount agreed with the seller, entered as the deposit on the Input tab (in rand, or as a % of market value). It may be zero.",
      "Always aim for R0. Add to it only when the seller's situation calls for it. It typically goes toward any or all of:",
      [
        "arrears – all of them, or just enough to bring an account out of the red zone",
        "the seller's moving costs",
        "other debt of the seller's",
      ],
      "The deposit is part of the price: the rest is paid by instalments.",
    ],
  },

  "bondTakeover.balance": {
    title: "Balance paid by instalments",
    body: [
      "Balance = your price − deposit",
      "The part of the price you don't pay up front. It's paid off by instalments: you keep paying the seller's bond instalment.",
      "Example: price R850 000 and a R20 000 deposit: a balance of R830 000.",
    ],
  },

  "bondTakeover.priceVsOwed": {
    title: "Price vs bond and arrears",
    body: [
      "Your price against everything owed on the property, each on its own line:",
      "Price less bond and arrears = your price − bond balance − bond arrears − rates arrears − levies arrears",
      "The arrears are kept separate because some can be caught up over time while another may need settling now. Check each one with the seller.",
      "Below zero is a shortfall. It's a yellow warning, not a No: it's the seller's issue, and the seller can choose to pay it in, or part of the arrears can be cleared from the agreed deposit. Don't raise your price to cover it.",
      "Example: price R850 000, bond R800 000, bond arrears R30 000, rates arrears R25 000: a shortfall of R5 000.",
    ],
  },

  // ─── Tenant-buyer exit ─────────────────────────────────────────────────────

  "tenantBuyer.price": {
    title: "Tenant-buyer price",
    body: [
      "The tenant-buyer buys at market value, fixed for the lease. Nothing more.",
      "Tenant-buyer price = market value",
      "You've paid at most 90% of market value, so your margin is the gap between your price and market value, plus the option fee and monthly cash flow.",
      "Note: the Lease to Buy SA website's \"20% above market value\" is wrong and is to be updated to match the analyser.",
    ],
  },

  "tenantBuyer.optionFee": {
    title: "Option fee by term",
    body: [
      "The tenant-buyer pays an option fee for the right to buy at the fixed price. It's a % of the tenant-buyer price, set by the term (as on leasetobuysa.co.za):",
      [
        "1 year: 2.5%",
        "2 years: 3%",
        "3 years: 5%",
        "4 years: 7.5%",
        "5 years: 10%",
      ],
      "It's not refundable, and it comes off the price when the tenant-buyer buys: balance on purchase = price − option fee.",
      "Example: market value R900 000. 1 year: R22 500. 3 years: R45 000. 5 years: R90 000, leaving R810 000 to pay on purchase.",
      "The analyser and the website must always use the same table.",
    ],
  },

  "tenantBuyer.rent": {
    title: "Tenant-buyer rent",
    body: [
      "The tenant-buyer pays more than ordinary market rent, but not much more:",
      "Year 1 rent = (rent midpoint + top of the rent range) ÷ 2",
      "Year n rent = year 1 rent × 1.07 to the power of (n − 1): it rises 7% a year.",
      "Example: rent R8 000 – R10 000. Midpoint R9 000, so year 1 is (R9 000 + R10 000) ÷ 2 = R9 500, year 2 R10 165, year 3 R10 877.",
      "The tenant-buyer also pays rates, levies, insurance and maintenance of their own home. Note: the website's \"20% above the top of market rent\" is wrong.",
    ],
  },

  "tenantBuyer.cashFlow": {
    title: "Your monthly cash flow (tenant-buyer)",
    body: [
      "What you keep each month while the tenant-buyer rents, for each of years 1 to 5:",
      "Cash flow = tenant-buyer rent − bond instalment − 5% maintenance − 5% vacancy",
      "Maintenance and vacancy are each 5% of that year's tenant-buyer rent. Rates, levies and insurance are paid by the tenant-buyer, so they aren't in it. The bond instalment is taken over as is and held flat.",
      "Example: tenant-buyer rent R9 500, instalment R8 000: R9 500 − R8 000 − R475 − R475 = R550 in year 1. In year 2 the rent is R10 165, so R1 149.",
      "A negative year shows in red: you'd be paying in each month. The R500-a-door rule doesn't apply to a bond takeover, but a negative year means the instalment is too heavy for the rent. A lower price won't change it, because the instalment is taken over as is.",
    ],
  },

  // ─── Partnership ───────────────────────────────────────────────────────────

  "partnership.depositRule": {
    title: "Deposit rule for the maximum price",
    body: [
      "The deposit you pay sets the most you can agree to pay in total:",
      [
        "Deposit above 0%: maximum = (100% − deposit %) × market value.",
        "Zero deposit: maximum = 120% of market value, on condition of no early settlement and a minimum term of 20 years.",
      ],
      "A rand deposit is converted to a % of market value first.",
      "Examples, market value R1 000 000: a 5% deposit (R50 000) gives R950 000; a 10% deposit gives R900 000; no deposit gives R1 200 000.",
      "Why: a bigger deposit buys you a lower price. With no deposit the seller is paid in full over time, so a higher price is fair in exchange for a long, locked-in term.",
      "Repairs then come off, and the result is rounded down to R5 000.",
    ],
  },

  "partnership.maximumPrice": {
    title: "Partnership maximum price",
    body: [
      "Maximum price = deposit rule × market value − repairs, rounded down to R5 000",
      "Example: market value R1 000 000, 5% deposit, a main bathroom to replace (R125 000): R950 000 − R125 000 = R825 000.",
      "The seller's price must be at or below this, and the monthly cash flow at your price must still clear R500 a door.",
    ],
  },

  "partnership.withinMaximum": {
    title: "Seller's price within the maximum price",
    body: [
      "Passes when: seller's price ≤ maximum price",
      "Maximum price = (100% − deposit %) × market value − repairs, or 120% of market value − repairs with zero deposit, rounded down to R5 000.",
      "If it fails, the reason shows how far above the maximum the seller's price is. A bigger deposit lowers the maximum further, so the fix is a lower price, not more deposit.",
    ],
  },

  "partnership.deposit": {
    title: "Deposit",
    body: [
      "The deposit you pay the seller at the start. It can be entered in rand or as a %; either way it's also shown as a % of market value.",
      "Deposit % = deposit in rand ÷ market value × 100",
      "Example: a R50 000 deposit on a market value of R1 000 000 is 5%.",
      "The deposit % sets the maximum price and the earliest settlement, and the instalment is worked out on the price less the deposit.",
    ],
  },

  "partnership.financed": {
    title: "Financed by the seller",
    body: [
      "The part of the price the seller finances, which you pay off in instalments:",
      "Financed = your price − deposit",
      "Example: price R950 000, deposit R50 000: R900 000 financed.",
    ],
  },

  "partnership.instalment": {
    title: "Partnership instalment: 7% over 30 years",
    body: [
      "The instalment you pay the seller is always worked out at 7% a year over 30 years on the price less the deposit, like an ordinary bond repayment:",
      "Instalment = P × r ÷ (1 − (1 + r) to the power of −360), where P = price − deposit and r = 7% ÷ 12",
      "Example: R900 000 financed gives R5 988 a month; R1 000 000 gives R6 653.",
      "It's a seller-finance instalment sale. Whether there's an existing bond or not, the transaction is the same.",
      "It's not the 12%–15.25% on the Lease to Buy SA site: that is the tenant-buyer's loan, not the partnership rule.",
    ],
  },

  "partnership.settlement": {
    title: "Earliest settlement",
    body: [
      "How soon you may pay the seller off in full depends on the deposit:",
      [
        "Deposit above 0% and under 10%: earliest settlement after 15 years.",
        "Deposit 10% or more: earliest settlement after 10 years.",
        "Zero deposit: no early settlement, and a minimum term of 20 years.",
      ],
      "The lower the deposit, the longer the seller waits for the rest of the money, so the later you may settle. A bigger deposit puts more in the seller's hands up front and earns an earlier settlement.",
      "Why: the seller gets a regular, predictable return for a known number of years. The 7.5-year rule in the original spec has been dropped.",
    ],
  },

  "partnership.transferOnPayoff": {
    title: "Transfer once paid off",
    body: [
      "Once the seller has been paid in full, you may take transfer immediately and register a bond in the seller's favour.",
    ],
  },

  "partnership.ratesLevies": {
    title: "Rates and levies",
    body: [
      "The monthly rates and levies (including special levies) from the Input tab. On a partnership you carry them, so they come off the cash flow.",
    ],
  },

  "partnership.insurance": {
    title: "Insurance",
    body: [
      "Monthly building insurance from the Input tab. It's R500 a month unless you enter something else (an entered R0 stays R0). On a partnership you carry it, so it comes off the cash flow.",
    ],
  },

  "partnership.otherLoans": {
    title: "Other loans",
    body: [
      "Any other monthly loan repayments on the property, from the Other loans field on the Input tab (R0 if none). On a partnership they're yours to carry, so they come off the net cash flow along with the instalment.",
    ],
  },

  "partnership.maintenanceVacancy": {
    title: "Maintenance and vacancy: 5% each",
    body: [
      "Two savings set aside every month from the rent midpoint:",
      [
        "Maintenance: 5% of rent, for repairs as things wear.",
        "Vacancy: 5% of rent, for the months between tenants.",
      ],
      "Example: rent midpoint R9 000 gives R450 each, R900 in total.",
    ],
  },

  "partnership.doors": {
    title: "Doors",
    body: [
      "A door is a separate property that brings in rent. A house with a flat is 1 door, two semis are 2 doors, and each flat in a block is 1 door. Set on the Input tab; the default is 1.",
      "Cash flow needed = R500 × doors",
      "Example: 3 doors need at least R1 500 a month net.",
    ],
  },

  "partnership.cashFlowPerDoor": {
    title: "Net cash flow: at least R500 a month per door",
    body: [
      "A partnership has to pay its way for a long time, grow in value, and pay the seller a regular, predictable return with no hassle. So after every expense it must leave at least R500 a month for each door.",
      "Net cash flow = rent midpoint − instalment − rates − levies − insurance − other loans − 5% maintenance − 5% vacancy",
      "Passes when: net cash flow ≥ R500 × doors",
      "Example (1 door): rent midpoint R9 000, instalment R5 988, rates R800, no levies, insurance R500, no other loans, maintenance R450, vacancy R450. Net = R812, so it passes.",
      "The same property with no deposit at 120% of market value (R1 200 000) has an instalment of R7 984, and the net drops to −R1 184: a No.",
      "Below R500 a door is a hard No, with the shortfall shown in rand. To fix it: a lower price, a bigger deposit (smaller instalment), or check the rent range.",
    ],
  },

  "partnership.cashYouNeed": {
    title: "Cash you need (partnership)",
    body: [
      "The cash you put in at the start:",
      "Cash you need = deposit + R15 000 recordal fee",
      "Example: a R50 000 deposit plus the recordal fee is R65 000.",
      "There are no transfer costs at the start of a partnership. The recordal fee doesn't change the maximum price or the Yes/No.",
    ],
  },
};

// Verdict rule id → explainer id, per product. Every rule id that
// analyseOnSale / analyseBondTakeover / analysePartnership can produce must
// be here (a test checks it).
export const RULE_EXPLAINERS = {
  onSale: {
    neverBuy: "hardNo.neverBuy",
    withinMaximum: "onSale.withinMaximum",
  },
  bondTakeover: {
    neverBuy: "hardNo.neverBuy",
    instalment: "bondTakeover.instalmentVsRent",
    priceVsMarket: "bondTakeover.priceVsMarket",
    withinMaximum: "bondTakeover.withinMaximum",
    priceBand: "bondTakeover.priceBand",
  },
  partnership: {
    neverBuy: "hardNo.neverBuy",
    withinMaximum: "partnership.withinMaximum",
    cashFlow: "partnership.cashFlowPerDoor",
  },
};

export function explainer(id) {
  return Object.prototype.hasOwnProperty.call(EXPLAINERS, id) ? EXPLAINERS[id] : null;
}

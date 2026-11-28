// Region from the property address (DECISIONS round 1 "Region", round 2
// "Region from address"). No dropdown: the 4-digit postal code wins, then
// place names. Nothing recognised -> Rest of SA, flagged as not recognised.
//
// Postal-code ranges are South African Post Office street/box codes, worked
// out from the SAPO code list and well-known town codes. They are ranges, not
// a full code list, so they are approximate at the edges. Assumptions:
//
// City of Cape Town metro
//   7100-7159  Blue Downs, Eerste River, Delft, Kleinvlei, Somerset West 7130,
//              Sir Lowry's Pass 7133, Macassar 7134, Strand / Gordon's Bay 7140-7150.
//              (7160 Grabouw and up is Overberg, not the metro.)
//   7304       Philadelphia
//   7347-7350  Mamre, Atlantis   (rest of 73xx is Swartland / West Coast)
//   7400-7599  Milnerton, Table View, Melkbosstrand 7441, Goodwood, Parow,
//              Bellville, Durbanville 7550, Brackenfell, Kraaifontein, Kuils River.
//              (7600-7699 is Stellenbosch / Paarl / Wellington, not the metro.)
//   7700-8099  Southern suburbs, Cape Flats, False Bay, Woodstock / Observatory
//              79xx, City Bowl, Atlantic seaboard 80xx.
//
// Gauteng
//   0001-0199  Pretoria / Tshwane (Centurion 0157, Brooklyn 0181, Mamelodi,
//              Soshanguve, Mabopane 0190, Winterveld)
//   0208       Ga-Rankuwa (Tshwane). 0200-0299 otherwise is mostly North West
//              (Hartbeespoort 0216, Brits 0250), so it is left out.
//   0400-0407  Hammanskraal, Temba (Tshwane)
//   1000-1026  Cullinan, Rayton, Bronkhorstspruit, Ekangala (Tshwane east).
//              1035 Witbank and up is Mpumalanga.
//   1400-1699  Ekurhuleni (Germiston, Alberton, Heidelberg, Boksburg, Nigel,
//              Benoni, Brakpan, Springs, Edenvale, Kempton Park, Tembisa) and
//              Midrand 1682-1686.
//   1700-1899  West Rand and Soweto / Lenasia / Orange Farm (Roodepoort,
//              Krugersdorp, Randfontein, Westonaria, Magaliesburg).
//   1900-1999  Sedibeng (Vanderbijlpark, Vereeniging, Meyerton, Sebokeng,
//              Evaton) EXCEPT 1932 Deneysville and 1940-1949 Sasolburg / Vaalpark /
//              Zamdela, which are Free State.
//   2000-2199  Johannesburg (CBD 2001, Sandton 2196, Randburg, Fourways,
//              Bedfordview). 2200 and up (Delmas, Balfour) is Mpumalanga.
//   2499-2519  Carletonville, Khutsong, Fochville, Kokosi (West Rand).
//              2520 Potchefstroom and up is North West.
//
// Any other 4-digit code is treated as a real code elsewhere in SA, so it is a
// recognised Rest of SA address (e.g. Stellenbosch 7600, Durban 4001).

export const REGION_YIELD = { capeTown: 0.10, gauteng: 0.12, rest: 0.14 };

export const REGION_LABEL = {
  capeTown: "Cape Town metro",
  gauteng: "Gauteng",
  rest: "Rest of SA",
};

const POSTAL_RANGES = {
  capeTown: [[7100, 7159], [7304, 7304], [7347, 7350], [7400, 7599], [7700, 8099]],
  gauteng: [
    [1, 199], [208, 208], [400, 407], [1000, 1026], [1400, 1931], [1933, 1939],
    [1950, 2199], [2499, 2519],
  ],
};

// Place names, normalised (lower case, apostrophes dropped, hyphens as spaces).
// Left out on purpose because they exist in both metros: Kenilworth,
// Observatory, Kensington, Rosebank, Brooklyn, Belgravia, Highlands, Claremont.
const PLACES = {
  capeTown: [
    "cape town", "kaapstad", "city bowl", "cbd cape town",
    "atlantis", "athlone", "bantry bay", "belhar", "bellville", "bergvliet", "bishopscourt",
    "bloubergstrand", "blouberg", "bluedowns", "blue downs", "bonteheuwel", "bothasig",
    "brackenfell", "camps bay", "clifton", "constantia", "crawford", "delft", "diep river",
    "durbanville", "edgemead", "eerste river", "elsies river", "fish hoek", "fresnaye",
    "gardens", "goodwood", "gordons bay", "grassy park", "green point", "gugulethu",
    "hanover park", "harfield village", "heathfield", "higgovale", "hout bay", "kalk bay",
    "khayelitsha", "kommetjie", "kraaifontein", "kuils river", "kuilsrivier", "langa",
    "lansdowne", "llandudno", "macassar", "maitland", "mamre", "manenberg", "meadowridge",
    "melkbosstrand", "mfuleni", "milnerton", "mitchells plain", "mowbray", "muizenberg",
    "newlands", "noordhoek", "nyanga", "oranjezicht", "panorama", "parklands", "parow",
    "philadelphia", "philippi", "pinelands", "plattekloof", "plumstead", "retreat",
    "rondebosch", "rondebosch east", "rosebank cape town", "salt river", "scarborough",
    "sea point", "simons town", "somerset west", "st james", "steenberg", "strand",
    "strandfontein", "sunningdale", "table view", "tamboerskloof", "thornton", "tokai",
    "tygervalley", "tyger valley", "vredehoek", "welgemoed", "woodstock", "wynberg",
    "zonnebloem", "sir lowrys pass", "pelican park", "lavender hill", "ottery",
    "kleinvlei", "blackheath", "protea heights", "sonstraal", "big bay", "sunset beach",
    "west beach", "de waterkant", "three anchor bay", "mouille point", "university estate",
  ],
  gauteng: [
    "gauteng", "johannesburg", "joburg", "jozi", "jhb", "pretoria", "tshwane", "ekurhuleni",
    "alberton", "alexandra", "auckland park", "bedfordview", "benoni", "boksburg",
    "brakpan", "bronkhorstspruit", "bryanston", "centurion", "cullinan", "diepsloot",
    "edenvale", "eldorado park", "fourways", "germiston", "greenside", "hatfield",
    "heidelberg gauteng", "houghton", "hillbrow", "illovo", "kempton park", "krugersdorp",
    "lenasia", "linden", "lonehill", "lynnwood", "mamelodi", "melville", "meyerton",
    "midrand", "mogale city", "morningside", "muldersdrift", "nigel", "northcliff",
    "parkhurst", "parktown", "randburg", "randfontein", "rivonia", "roodepoort",
    "sandton", "sebokeng", "soshanguve", "soweto", "springs", "sunninghill", "sunnyside",
    "tembisa", "vanderbijlpark", "vereeniging", "waterkloof", "westonaria",
    "carletonville", "fochville", "akasia", "atteridgeville", "garsfontein", "faerie glen",
    "menlo park", "montana", "silverton", "arcadia", "rosettenville", "kibler park",
    "mondeor", "boksburg north", "bassonia", "glenvista", "ferndale", "craighall",
    "dainfern", "kyalami", "olivedale", "honeydew", "florida", "weltevreden park",
    "ga rankuwa", "mabopane", "hammanskraal", "irene", "olympus", "moreleta park",
    "woodmead", "paulshof", "bramley", "orange grove", "observatory johannesburg",
    "kenilworth johannesburg", "brooklyn pretoria", "rosebank johannesburg",
    "kensington johannesburg", "claremont pretoria", "katlehong", "thokoza", "vosloorus",
    "daveyton", "kwathema", "tsakane", "duduza", "orange farm", "evaton", "sharpeville",
    "boipatong", "walkerville", "henley on klip", "magaliesburg", "kagiso", "mohlakeng",
    "bekkersdal", "khutsong", "eersterust", "laudium", "wierda park", "rooihuiskraal",
    "zwartkop", "lyttelton", "doornpoort", "wonderboom", "sinoville",
  ],
  rest: [
    // Province words that are wholly outside both metros.
    "kwazulu natal", "kzn", "eastern cape", "northern cape", "free state", "limpopo",
    "mpumalanga", "north west",
    // Western Cape towns outside the City of Cape Town metro.
    "stellenbosch", "paarl", "wellington", "franschhoek", "malmesbury", "worcester",
    "hermanus", "george", "knysna", "mossel bay", "plettenberg bay", "plett", "oudtshoorn",
    "langebaan", "saldanha", "vredenburg", "darling", "yzerfontein", "caledon", "grabouw",
    "swellendam", "robertson", "montagu", "ceres", "tulbagh", "beaufort west", "riversdale",
    "kleinmond", "betty's bay", "gansbaai", "struisbaai", "bredasdorp", "clanwilliam",
    "vredendal", "citrusdal", "piketberg", "klapmuts", "wilderness",
    // Elsewhere in SA.
    "durban", "umhlanga", "ballito", "pietermaritzburg", "richards bay", "newcastle",
    "port shepstone", "margate", "amanzimtoti", "pinetown", "westville", "hillcrest",
    "gqeberha", "port elizabeth", "east london", "mthatha", "makhanda", "grahamstown",
    "jeffreys bay", "uitenhage", "kariega", "queenstown", "komani",
    "kimberley", "kuruman", "upington", "springbok", "de aar",
    "bloemfontein", "welkom", "bethlehem", "kroonstad", "sasolburg", "parys", "harrismith",
    "polokwane", "tzaneen", "mokopane", "thohoyandou", "bela bela", "modimolle", "musina",
    "mbombela", "nelspruit", "emalahleni", "witbank", "middelburg", "secunda", "white river",
    "hazyview", "delmas", "ermelo", "barberton",
    "rustenburg", "mahikeng", "mafikeng", "potchefstroom", "klerksdorp", "brits",
    "hartbeespoort", "hartbeespoortdam", "vryburg", "lichtenburg",
  ],
};

// Words that, right after a place name, mean it is a street name ("George St").
const STREET_WORDS = new Set([
  "st", "street", "rd", "road", "ave", "avenue", "dr", "drive", "lane", "ln", "cres",
  "crescent", "way", "close", "cl", "blvd", "boulevard", "place", "pl", "terrace",
]);

// Words before a 4-digit number that mean it is not a postal code ("Unit 1203").
const NOT_POSTAL_BEFORE = new Set(["unit", "flat", "no", "number", "erf", "stand", "portion", "door", "apt", "suite"]);

function normalise(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function result(region, recognised, matchedBy = null, match = null) {
  return { region, label: REGION_LABEL[region], recognised, matchedBy, match };
}

function regionForCode(code) {
  for (const region of ["capeTown", "gauteng"]) {
    if (POSTAL_RANGES[region].some(([lo, hi]) => code >= lo && code <= hi)) return region;
  }
  return "rest";
}

// The postal code is the last 4-digit number in the address, unless it is the
// very first word (a street number) or follows "unit", "erf" and the like.
function findPostalCode(words) {
  for (let i = words.length - 1; i >= 0; i--) {
    if (!/^\d{4}$/.test(words[i])) continue;
    if (i === 0 || NOT_POSTAL_BEFORE.has(words[i - 1])) return null;
    return words[i];
  }
  return null;
}

// Every place-name hit, with the word index where it ends. The hit nearest
// the end of the address wins: towns come after street names.
function findPlace(words) {
  let best = null;
  for (const [region, names] of Object.entries(PLACES)) {
    for (const name of names) {
      const parts = normalise(name).split(" ");
      for (let i = 0; i + parts.length <= words.length; i++) {
        if (!parts.every((p, k) => words[i + k] === p)) continue;
        const end = i + parts.length - 1;
        if (STREET_WORDS.has(words[end + 1])) continue;
        // Longer names beat shorter ones ending at the same word
        // ("rosebank johannesburg" over "johannesburg").
        if (!best || end > best.end || (end === best.end && parts.length > best.len)) {
          best = { region, name, end, len: parts.length };
        }
      }
    }
  }
  return best;
}

export function regionFromAddress(address) {
  const words = normalise(address).split(" ").filter(Boolean);
  const code = findPostalCode(words);
  if (code) return result(regionForCode(Number(code)), true, "postal", code);
  const place = findPlace(words);
  if (place) return result(place.region, true, "place", place.name);
  return result("rest", false);
}

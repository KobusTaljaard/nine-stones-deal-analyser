// Builds real PDFs from public/templates with pdf-lib and reads them back.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as PDFLib from "pdf-lib";
import { buildContractPdf } from "./pdf.js";
import { documentsFor, DOCUMENTS, deedFields, addendumFields } from "./documents.js";
import { sampleDeal } from "./sampleDeal.fixture.js";
import { amortisedInstalment, balanceAfter } from "./settlement.js";
import { pdfRand } from "./format.js";

const TEMPLATES = fileURLToPath(new URL("../../../public/templates/", import.meta.url));
const loadTemplate = async (file) => new Uint8Array(readFileSync(TEMPLATES + file));

async function pageCount(file) {
  return (await PDFLib.PDFDocument.load(await loadTemplate(file))).getPageCount();
}

// Field names whose widgets sit on each page (widgets are the page's /Annots).
function fieldNamesPerPage(pdf) {
  const byWidget = new Map();
  for (const f of pdf.getForm().getFields()) {
    for (const w of f.acroField.getWidgets()) byWidget.set(w.dict, f.getName());
  }
  return pdf.getPages().map((page) => {
    const annots = page.node.Annots();
    const names = [];
    for (let i = 0; annots && i < annots.size(); i++) {
      const name = byWidget.get(pdf.context.lookup(annots.get(i)));
      if (name) names.push(name);
    }
    return names;
  });
}

// The first page's text fields, so we can tell which template a merged page came from.
async function firstPageFieldNames(file) {
  const pdf = await PDFLib.PDFDocument.load(await loadTemplate(file));
  return fieldNamesPerPage(pdf)[0];
}

// Map each merged page to the "<doc>" prefix of the fields on it.
function pageDocs(merged) {
  return fieldNamesPerPage(merged).map((names) => [...new Set(names.map((n) => n.split("-")[0]))]);
}

const deal = sampleDeal({ bond_interest_rate: "11.75", bond_term_months: "240" });

describe.each(["onSale", "bondTakeover", "partnership"])("merged contract: %s", (product) => {
  it("has every page of its templates, in order deed → addA → addB, with the fields filled", async () => {
    const bytes = await buildContractPdf(PDFLib, loadTemplate, deal, product);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    const merged = await PDFLib.PDFDocument.load(bytes);
    const docs = documentsFor(product);

    const counts = await Promise.all(docs.map((k) => pageCount(DOCUMENTS[k].file)));
    expect(merged.getPageCount()).toBe(counts.reduce((a, b) => a + b, 0));

    // Every page belongs to one document, and they run in documentsFor order.
    const perPage = pageDocs(merged);
    const expected = docs.flatMap((k, i) => Array(counts[i]).fill(k));
    perPage.forEach((keys, i) => {
      if (keys.length) expect(keys).toEqual([expected[i]]);
    });
    // Each document's first page is where it should be (it has fields on it).
    let at = 0;
    for (let i = 0; i < docs.length; i++) {
      const names = await firstPageFieldNames(DOCUMENTS[docs[i]].file);
      expect(names.length).toBeGreaterThan(0);
      expect(perPage[at]).toEqual([docs[i]]);
      at += counts[i];
    }

    // Field values read back from the merged AcroForm.
    const form = merged.getForm();
    const text = (doc, name) => form.getTextField(`${doc}-${name}`).getText() || "";
    const deed = deedFields(deal, product);
    for (const name of ["seller_name_1", "seller_id_1", "seller_name_2", "buyer_name_1", "property_address",
      "price_amount", "price_words", "deposit_amount", "attorney_firm", "transfer_date", "occupation_date",
      "inspection_days", "buyer1_name"]) {
      expect(text("deed", name)).toBe(deed[name]);
    }
    expect(text("deed", "price_amount")).toMatch(/^R \d/);
    expect(text("deed", "seller_sign_place")).toBe("");
    for (const doc of docs.filter((k) => k !== "deed")) {
      const add = addendumFields(deal, product);
      for (const name of ["seller_name", "buyer_name", "property_desc", "loan_amount", "amount_words",
        "interest_rate", "loan_period", "instalment", "dos_date", "buyer1_name"]) {
        expect(text(doc, name)).toBe(add[name]);
      }
      expect(text(doc, "loan_amount")).toMatch(/^R \d/);
    }
    // No fields from documents that aren't part of this product.
    const prefixes = new Set(form.getFields().map((f) => f.getName().split("-")[0]));
    expect([...prefixes].sort()).toEqual([...docs].sort());
  });
});

describe("merged contract details", () => {
  it("partnership addenda A and B carry the same numbers", async () => {
    const merged = await PDFLib.PDFDocument.load(await buildContractPdf(PDFLib, loadTemplate, deal, "partnership"));
    const form = merged.getForm();
    expect(form.getTextField("addA-instalment").getText()).toBe(form.getTextField("addB-instalment").getText());
    expect(form.getTextField("addA-loan_period").getText()).toBe("360 months (30 years)");
  });
  it("bond takeover: price − deposit amortised at the contract rate and term on Addendum B", async () => {
    const merged = await PDFLib.PDFDocument.load(await buildContractPdf(PDFLib, loadTemplate, deal, "bondTakeover"));
    const form = merged.getForm();
    expect(form.getTextField("addB-instalment").getText()).toBe(pdfRand(amortisedInstalment(700_000, 11.75, 240)));
    expect(form.getTextField("addB-loan_amount").getText()).toBe("R 700 000");
    expect(form.getTextField("addB-interest_rate").getText()).toBe("11.75% per year");
    expect(form.getTextField("deed-deposit_amount").getText()).toBe("R 50 000");
    expect(form.getTextField("addB-balloon_amt").getText() ?? "").toBe("");
  });
  it("an agreed settlement date fills the balloon fields", async () => {
    const d = sampleDeal({ transfer_date: "2027-01-29", agreed_settlement_date: "2042-02-01" });
    const merged = await PDFLib.PDFDocument.load(await buildContractPdf(PDFLib, loadTemplate, d, "partnership"));
    const form = merged.getForm();
    expect(form.getTextField("addB-balloon_date").getText()).toBe("2042-02-01");
    expect(form.getTextField("addB-balloon_amt").getText()).toBe(pdfRand(balanceAfter(750_000, 7, 360, 180)));
    expect(form.getTextField("addA-balloon_amt").getText()).toBe(form.getTextField("addB-balloon_amt").getText());
  });
  it("characters Helvetica can't draw don't break generation", async () => {
    const odd = sampleDeal({ special_conditions: "Line one\r\nPrice − R5 000 ✓", owners: [{ name: "Ŵ Smith", idNumber: "", maritalStatus: "" }] });
    const merged = await PDFLib.PDFDocument.load(await buildContractPdf(PDFLib, loadTemplate, odd, "onSale"));
    const form = merged.getForm();
    expect(form.getTextField("deed-special_conditions").getText()).toBe("Line one\nPrice - R5 000 ?");
    expect(form.getTextField("deed-seller_name_1").getText()).toBe("? Smith");
  });
});

describe("two products", () => {
  it("give two separate PDFs", async () => {
    const a = await PDFLib.PDFDocument.load(await buildContractPdf(PDFLib, loadTemplate, deal, "onSale"));
    const b = await PDFLib.PDFDocument.load(await buildContractPdf(PDFLib, loadTemplate, deal, "partnership"));
    expect(a.getPageCount()).toBe(await pageCount("deed.pdf"));
    expect(b.getPageCount()).toBe(await pageCount("deed.pdf") + await pageCount("addA.pdf") + await pageCount("addB.pdf"));
  });
});

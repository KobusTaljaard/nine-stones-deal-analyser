// Fill the contract templates and merge them into one PDF per product (SPEC §9).
// The fill rules are the old generator's (src/lib/contractFill.js, deleted by #18),
// so a filled page looks the same as before.
//
// pdf-lib is passed in, so the browser can import it lazily (it stays out of the
// main bundle) and the tests can use it straight from node_modules.
//
// Merging: the templates reuse field names (the addenda share all of theirs, and the
// signature fields appear in all three), and a PDF can only have one field per name.
// So each document's fields are renamed "<doc>-<field>" (e.g. "deed-price_amount",
// "addB-instalment") before its pages are copied in. The merged PDF keeps working,
// editable form fields.
import { documentsFor, documentFields, DOCUMENTS } from "./documents.js";

// Multi-line / signature fields keep a fixed 10pt on the deed; the rest auto-size.
const DEED_FIXED_10PT = new Set([
  "special_conditions", "property_excluded",
  "buyer_sign_place", "buyer_sign_date", "seller1_name", "seller2_name", "buyer1_name", "buyer2_name",
]);

// Standard Helvetica only has the WinAnsi characters (é, ê, ë, ², – and — are fine).
// Anything else would make pdf-lib throw, so common look-alikes are swapped and the
// rest become "?". Line breaks are kept for the multi-line fields.
const LOOKALIKES = { "−": "-", "‐": "-", "‑": "-", "ʼ": "'", " ": " ", " ": " ", "\t": " " };
function encodable(font) {
  const ok = new Set(font.getCharacterSet());
  return (value) => [...String(value ?? "").replace(/\r/g, "")]
    .map((c) => (c === "\n" || ok.has(c.codePointAt(0)) ? c : LOOKALIKES[c] ?? "?"))
    .join("");
}

// Fill one template. Returns the (unsaved) pdf-lib document.
export async function fillTemplate(PDFLib, templateBytes, docKey, fields) {
  const pdf = await PDFLib.PDFDocument.load(templateBytes);
  const form = pdf.getForm();
  const textField = (name) => {
    try { return form.getTextField(name); } catch { return null; } // not on this template
  };
  const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
  const clean = encodable(font);
  if (docKey === "deed") {
    for (const name of Object.keys(fields)) {
      const f = textField(name);
      if (!f) continue;
      f.setText(clean(fields[name]));
      try { f.setFontSize(DEED_FIXED_10PT.has(name) ? 10 : 0); } catch { /* keep the template's size */ }
    }
    form.updateFieldAppearances(font);
    return pdf;
  }
  // Addenda: a fixed 10pt so amounts never shrink or grow; a single-line value wider
  // than its box (a long amount in words) steps down until it fits, to 7pt at least.
  for (const name of Object.keys(fields)) {
    const f = textField(name);
    if (!f) continue;
    const val = clean(fields[name]);
    f.setText(val);
    let size = 10;
    if (val && !f.isMultiline()) {
      const box = f.acroField.getWidgets()[0].getRectangle().width - 6;
      while (size > 7 && font.widthOfTextAtSize(val, size) > box) size -= 0.5;
    }
    f.setFontSize(size);
  }
  form.updateFieldAppearances(font);
  return pdf;
}

// Copy every page of `parts` (in order) into one new document, with all their form fields.
// Each part is { key, pdf }; its fields are renamed "<key>-<name>" first.
export async function mergeDocuments(PDFLib, parts) {
  const { PDFDocument, PDFName, PDFDict, StandardFonts } = PDFLib;
  const out = await PDFDocument.create();
  for (const { key, pdf } of parts) {
    for (const f of pdf.getForm().getFields()) f.acroField.setPartialName(`${key}-${f.getName()}`);
    const pages = await out.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  // Register the copied fields with the merged document's form: walk each page's
  // widget annotations up to their top-level field.
  const acroForm = out.getForm().acroForm;
  const seen = new Set();
  for (const page of out.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    for (let i = 0; i < annots.size(); i++) {
      const ref = annots.get(i);
      const annot = out.context.lookup(ref, PDFDict);
      if (String(annot.get(PDFName.of("Subtype"))) !== "/Widget") continue;
      let fieldRef = ref;
      let field = annot;
      while (field.get(PDFName.of("Parent"))) {
        fieldRef = field.get(PDFName.of("Parent"));
        field = out.context.lookup(fieldRef, PDFDict);
      }
      const id = String(fieldRef);
      if (seen.has(id)) continue;
      seen.add(id);
      acroForm.addField(fieldRef);
    }
  }
  // The templates' fields use /Helv: give the merged form that font so viewers can edit them.
  const helv = await out.embedFont(StandardFonts.Helvetica);
  acroForm.dict.set(PDFName.of("DA"), PDFLib.PDFString.of("/Helv 0 Tf 0 g"));
  acroForm.dict.set(PDFName.of("DR"), out.context.obj({ Font: { Helv: helv.ref } }));
  return out;
}

// One product's contract: its documents filled and merged in order (deed → addA → addB).
// loadTemplate(file) resolves to the template's bytes (fetch in the browser, fs in tests).
export async function buildContractPdf(PDFLib, loadTemplate, deal, productKey) {
  const parts = [];
  for (const key of documentsFor(productKey)) {
    const bytes = await loadTemplate(DOCUMENTS[key].file);
    const pdf = await fillTemplate(PDFLib, bytes, key, documentFields(deal, productKey, key));
    parts.push({ key, pdf });
  }
  const merged = await mergeDocuments(PDFLib, parts);
  return merged.save();
}

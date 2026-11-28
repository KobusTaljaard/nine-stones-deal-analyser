import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { explainer } from "./text.js";
import "./explainer.css";

// Light-bulb button next to a rule or formula (SPEC §8). Click (not hover)
// opens a pop-up with the explainer's title and body; a click outside, Esc or
// the close button shuts it. Only one is open at a time. On narrow screens the
// pop-up is a bottom sheet; on wider ones it sits next to the bulb, kept
// inside the viewport.
//
//   <Explainer id="onSale.fee" />
//
// The id must exist in explainers/text.js. In dev (and tests) an unknown id
// throws; in production it logs and renders nothing.

const isDev = typeof import.meta !== "undefined" && import.meta.env ? !!import.meta.env.DEV : false;

// The close function of the one open pop-up, if any.
let closeOpen = null;

const POP_WIDTH = 360;
const MARGIN = 8;

export default function Explainer({ id }) {
  const entry = explainer(id);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const titleId = useId();

  const close = useCallback(() => setOpen(false), []);

  // Keep the module-level "one open" pointer in step.
  useEffect(() => {
    if (!open) return undefined;
    if (closeOpen && closeOpen !== close) closeOpen();
    closeOpen = close;
    return () => { if (closeOpen === close) closeOpen = null; };
  }, [open, close]);

  // Outside click and Esc.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (popRef.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Place the pop-up next to the bulb, inside the viewport; follow scrolls.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const b = btnRef.current?.getBoundingClientRect();
      if (!b) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(POP_WIDTH, vw - 2 * MARGIN);
      const left = Math.min(Math.max(MARGIN, b.left + b.width / 2 - width / 2), vw - width - MARGIN);
      const below = vh - b.bottom - MARGIN;
      const above = b.top - MARGIN;
      const placeBelow = below >= 240 || below >= above;
      setPos(placeBelow
        ? { left, width, top: b.bottom + 6, maxHeight: Math.max(160, below - 6) }
        : { left, width, bottom: vh - b.top + 6, maxHeight: Math.max(160, above - 6) });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Move focus into the pop-up once, when it first shows.
  const focused = useRef(false);
  useEffect(() => {
    if (!open) { focused.current = false; return; }
    if (pos && !focused.current) {
      focused.current = true;
      popRef.current?.focus({ preventScroll: true });
    }
  }, [open, pos]);

  if (!entry) {
    const msg = `Explainer: unknown id "${id}". Add it to src/analyser/explainers/text.js.`;
    if (isDev) throw new Error(msg);
    console.error(msg);
    return null;
  }

  const style = pos
    ? {
        "--nsx-left": `${pos.left}px`,
        "--nsx-width": `${pos.width}px`,
        "--nsx-top": pos.top === undefined ? "auto" : `${pos.top}px`,
        "--nsx-bottom": pos.bottom === undefined ? "auto" : `${pos.bottom}px`,
        "--nsx-max-h": `${pos.maxHeight}px`,
      }
    : { visibility: "hidden" };

  const host = open && typeof document !== "undefined"
    ? btnRef.current?.closest(".nsa") || document.body
    : null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={"nsx-bulb" + (open ? " on" : "")}
        aria-label={`Explain: ${entry.title}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={`Explain: ${entry.title}`}
        onClick={() => setOpen((v) => !v)}
      >
        <BulbIcon />
      </button>
      {host && createPortal(
        <>
          <div className="nsx-backdrop" aria-hidden="true" />
          <div
            ref={popRef}
            className="nsx-pop"
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            tabIndex={-1}
            style={style}
          >
            <ExplainerContent entry={entry} titleId={titleId} onClose={() => { setOpen(false); btnRef.current?.focus(); }} />
          </div>
        </>,
        host,
      )}
    </>
  );
}

// Title, close button and body. Exported for tests and reuse.
export function ExplainerContent({ entry, titleId, onClose }) {
  return (
    <>
      <div className="nsx-head">
        <h4 className="nsx-title" id={titleId}>{entry.title}</h4>
        {onClose && (
          <button type="button" className="nsx-close" aria-label="Close" onClick={onClose}>×</button>
        )}
      </div>
      <div className="nsx-body">
        {entry.body.map((block, i) =>
          Array.isArray(block)
            ? <ul key={i}>{block.map((item, k) => <li key={k}>{keepAmounts(item)}</li>)}</ul>
            : <p key={i}>{keepAmounts(block)}</p>,
        )}
      </div>
    </>
  );
}

// "R1 080 000" must not wrap between its digit groups: use no-break spaces.
function keepAmounts(text) {
  return text.replace(/R\d{1,3}(?: \d{3})+/g, (m) => m.replace(/ /g, "\u00a0"));
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

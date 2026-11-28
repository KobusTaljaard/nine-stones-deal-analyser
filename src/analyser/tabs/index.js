import OnSaleTab from "./OnSaleTab.jsx";
import BondTakeoverTab from "./BondTakeoverTab.jsx";
import PartnershipTab from "./PartnershipTab.jsx";

// Product tabs in display order. `key` is the product id used by the product selector.
export const PRODUCT_TABS = [
  { key: "onSale", label: "On-sale", Component: OnSaleTab },
  { key: "bondTakeover", label: "Bond takeover", Component: BondTakeoverTab },
  { key: "partnership", label: "Property partnership", Component: PartnershipTab },
];

// Which product tabs this deal shows. Ticket #7 narrows this to the selected products.
export function visibleProductTabs(_deal) {
  return PRODUCT_TABS;
}

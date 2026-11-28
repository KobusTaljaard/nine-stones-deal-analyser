import OnSaleTab from "./OnSaleTab.jsx";
import BondTakeoverTab from "./BondTakeoverTab.jsx";
import PartnershipTab from "./PartnershipTab.jsx";
import { isProductSelected } from "../model/products.js";

// Product tabs in display order. `key` is the product id used by the product selector.
export const PRODUCT_TABS = [
  { key: "onSale", label: "On-sale", Component: OnSaleTab },
  { key: "bondTakeover", label: "Bond takeover", Component: BondTakeoverTab },
  { key: "partnership", label: "Property partnership", Component: PartnershipTab },
];

// Which product tabs this deal shows: only the selected products, in PRODUCT_TABS order.
export function visibleProductTabs(deal) {
  return PRODUCT_TABS.filter((t) => isProductSelected(deal, t.key));
}

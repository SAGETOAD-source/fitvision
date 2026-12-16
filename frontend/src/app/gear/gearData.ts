export const CATEGORIES = {
  weights: "Weights",
  bands: "Resistance bands",
  mats: "Mats",
  accessories: "Accessories",
  other: "Other",
} as const;

export const CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;
export type Category = keyof typeof CATEGORIES;
export type Currency = typeof CURRENCIES[number];

export interface ListingInput {
  title: string;
  category: Category;
  description: string;
  price_minor: number;
  currency: Currency;
  merchant_url: string;
}

export interface Listing extends ListingInput {
  id: number;
  seller_name: string;
}

export interface SellerListing extends Listing {
  active: boolean;
  moderation_held?: boolean;
}

export interface Seller {
  enabled: boolean;
  enrollment_open?: boolean;
  display_name: string | null;
  listings: SellerListing[];
}

export function parsePriceMinor(text: string): number | null {
  const sanitized = text.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(sanitized)) return null;
  const [units, fractions = ""] = sanitized.split(".");
  const minor = Number(units) * 100 + Number(fractions.padEnd(2, "0"));
  return minor >= 1 && minor <= 100_000_000 ? minor : null;
}

export function checkoutDestination(href: string): URL | null {
  try {
    const url = new URL(href);
    if (
      url.protocol !== "https:" || url.username || url.password || url.port ||
      !/^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(url.hostname)
    ) return null;
    return url;
  } catch {
    return null;
  }
}

export function formatPrice(minor: number, currency: Currency) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(minor / 100);
}

export const REPORT_REASONS = {
  unsafe_link: "Unsafe or suspicious link",
  misleading: "Misleading listing",
  counterfeit: "Suspected counterfeit",
  other: "Other",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

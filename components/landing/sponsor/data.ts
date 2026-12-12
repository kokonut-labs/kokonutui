import { CONTACT_EMAIL } from "@/components/layout/legal-page";

/** Per month. A placeholder until a price is set. */
export const PRICE = "$400";

export const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Sponsoring Kokonut UI")}`;

/**
 * The Stripe Payment Link for the slot. Until there is one, "Book the slot"
 * opens an email instead.
 */
const CHECKOUT_URL: string | null = null;
export const BOOK_URL = CHECKOUT_URL ?? MAILTO;

/** The red of the old Pro banner, the brand's loud colour. */
export const RED = "#FF2D55";

/**
 * kokonutui.com over the last 30 days, from Vercel Web Analytics, rounded
 * down. Nov 12 to Dec 11, 2026: 53,087 visitors, 767,511 page views.
 * Stars: 2,477 on 2026-12-12.
 */
export const FACTS = [
  { value: "50K+", label: "visitors a month" },
  { value: "750K+", label: "page views a month" },
  { value: "100+", label: "component pages carry the line" },
  { value: "2.4K+", label: "stars on GitHub" },
];

export const TRAFFIC_SOURCE =
  "Vercel Web Analytics, Nov 12 to Dec 11, 2026, rounded down.";

export const INCLUDED = [
  "Your mark and name in the line, beside Kokonut UI Pro and Postrippl",
  "Your one-line pitch, shown in place when someone points at your logo",
  "A link with your own UTM tags, so you can count what it sends",
  "Month to month. Stop whenever you like",
];

export const FIT =
  "It fits tools people building React and AI apps would use anyway: hosting, databases, auth, email, AI APIs. No crypto or gambling.";

import { PRO_TAGLINE } from "@/lib/pro-showcase";

/**
 * The other things the maker of Kokonut UI sells, for every place the site
 * names them. Links carry where they sit in utm_medium, so the Pro and
 * Postrippl click events (lib/track.ts) can tell the placements apart.
 */
export interface OurProduct {
  name: string;
  /** A short code beside the name, like Pro's red PRO. */
  code?: string;
  pitch: string;
  /** A square mark in `public/`. */
  mark: string;
  url: (placement: string) => string;
}

export const OUR_PRODUCTS: OurProduct[] = [
  {
    name: "Kokonut UI",
    code: "PRO",
    pitch: PRO_TAGLINE,
    mark: "/logo.svg",
    url: (placement) =>
      `https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=${placement}&utm_content=more-from-us`,
  },
  {
    name: "Postrippl",
    pitch: "Post to 10 platforms from Claude, ChatGPT or Cursor",
    mark: "/used-in/postrippl-icon.svg",
    url: (placement) =>
      `https://postrippl.com/?utm_source=kokonutui&utm_medium=${placement}&utm_content=more-from-us`,
  },
];

/** Pro's red, for its code. */
export const PRO_RED = "text-[#FF2D55]";

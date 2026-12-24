import type { Part } from "./parts";

/** The part in the middle of the shelf, under the headline. */
export const EXHIBIT = "ai-composer";

/**
 * Under the headline, one row of live parts across the whole width: the
 * composer in the middle and more either side, running off the edges of the
 * screen. `room` is the height (px) that shows a part at its own size, and
 * `width` the column it gets.
 */
export const SHELF = [
  { name: "ai-loading", room: 180, width: 360 },
  { name: "smooth-tab", room: 280, width: 340 },
  { name: "now-playing", room: 264, width: 280 },
  { name: EXHIBIT, room: 191, width: 576 },
  { name: "ai-voice", room: 200, width: 280 },
  { name: "ai-tool-calls", room: 220, width: 360 },
  { name: "ai-token-alternatives", room: 270, width: 360 },
];

/**
 * Two walls under the shelf, split the way the headline is: AI first, each
 * part a turn in a chat, then UI. Three curated columns each; `room` is the
 * height (px) that shows a part at its own size (for a chat part, its
 * card's), so nothing shifts as the parts load. Narrower screens read them
 * row by row. Parts the shelf already shows aren't repeated here.
 */
export const WALLS: Wall[] = [
  {
    id: "ai",
    title: "AI Components",
    columns: [
      [
        { name: "ai-connect", room: 488 },
        { name: "ai-checkout", room: 492 },
        { name: "ai-attachment", room: 424 },
      ],
      [
        { name: "ai-code-run", room: 672 },
        { name: "ai-send", room: 544 },
      ],
      [
        { name: "ai-schedule", room: 524 },
        { name: "ai-handoff", room: 440 },
        { name: "ai-order-status", room: 520 },
      ],
    ],
  },
  {
    id: "ui",
    title: "UI Components",
    columns: [
      [
        { name: "spending-ring", room: 430 },
        { name: "liquid-slider", room: 370 },
        { name: "uptime-card", room: 370 },
      ],
      [
        { name: "receipt-printer", room: 490 },
        { name: "amount-pad", room: 420 },
        { name: "slide-to-confirm", room: 160 },
      ],
      [
        { name: "boarding-pass", room: 350 },
        { name: "stay-picker", room: 500 },
        { name: "metric-card", room: 470 },
      ],
    ],
  },
];

interface Wall {
  id: string;
  title: string;
  columns: { name: string; room: number }[][];
}

export interface CategoryLink {
  title: string;
  url: string;
}

/** One link per docs category, AI first, in docs order otherwise. */
function categoriesOf(parts: Part[]): CategoryLink[] {
  const seen = new Map<string, CategoryLink>();
  for (const part of parts) {
    if (!seen.has(part.categorySlug)) {
      seen.set(part.categorySlug, {
        title: part.category,
        url: `/docs/${part.categorySlug}`,
      });
    }
  }
  return [...seen.values()];
}

/** The fields the page draws; the rest of a part stays on the server. */
export type GalleryPart = Pick<
  Part,
  "name" | "title" | "url" | "category" | "categorySlug"
>;

/**
 * What the homepage sends to the browser: the parts it shows and the category
 * links, instead of the whole catalog.
 */
export function galleryProps(parts: Part[]) {
  const shown = new Set(
    [...SHELF, ...WALLS.flatMap((wall) => wall.columns.flat())].map(
      (item) => item.name
    )
  );
  return {
    parts: parts
      .filter((part) => shown.has(part.name))
      .map(
        ({ name, title, url, category, categorySlug }): GalleryPart => ({
          name,
          title,
          url,
          category,
          categorySlug,
        })
      ),
    categories: categoriesOf(parts),
  };
}

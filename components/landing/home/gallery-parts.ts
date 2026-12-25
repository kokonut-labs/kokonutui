import type { Category } from "./data";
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
  { name: "star-rating", room: 208, width: 360 },
  { name: "event-card", room: 215, width: 400 },
  { name: "before-after-slider", room: 250, width: 400 },
  { name: EXHIBIT, room: 191, width: 576 },
  { name: "download-progress", room: 222, width: 400 },
  { name: "ai-voice", room: 200, width: 280 },
  { name: "toggle-switch", room: 284, width: 380 },
];

/**
 * Two walls under the shelf, split the way the headline is: AI first,
 * then UI. Three curated columns each; `room` is the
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
        { name: "ai-image-generator", room: 443 },
        { name: "ai-checkout", room: 492 },
        { name: "ai-translate", room: 392 },
      ],
      [
        { name: "ai-music", room: 457 },
        { name: "ai-connect", room: 488 },
        { name: "ai-handoff", room: 440 },
      ],
      [
        { name: "ai-voice-agent", room: 403 },
        { name: "ai-schedule", room: 524 },
        { name: "ai-vision", room: 504 },
      ],
    ],
  },
  {
    id: "ui",
    title: "UI Components",
    columns: [
      [
        { name: "product-card", room: 532 },
        { name: "line-chart", room: 410 },
        { name: "scratch-card", room: 329 },
      ],
      [
        { name: "event-calendar", room: 569 },
        { name: "pomodoro-timer", room: 388 },
        { name: "color-palette", room: 352 },
      ],
      [
        { name: "bar-chart", room: 498 },
        { name: "boarding-pass", room: 350 },
        { name: "notification-center", room: 534 },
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

/** The fields the page draws; the rest of a part stays on the server. */
export type GalleryPart = Pick<Part, "name" | "title" | "url" | "category">;

/**
 * What the homepage sends to the browser: the parts it shows and the category
 * links, instead of the whole catalog.
 */
export function galleryProps(parts: Part[], categories: Category[]) {
  const shown = new Set(
    [...SHELF, ...WALLS.flatMap((wall) => wall.columns.flat())].map(
      (item) => item.name
    )
  );
  return {
    parts: parts
      .filter((part) => shown.has(part.name))
      .map(
        ({ name, title, url, category }): GalleryPart => ({
          name,
          title,
          url,
          category,
        })
      ),
    categories: categories.map(
      ({ slug, title }): CategoryLink => ({ title, url: `/docs/${slug}` })
    ),
  };
}

import type { Category } from "./data";
import type { Part } from "./parts";

export interface WallPart {
  name: string;
  /** Height (px) the part takes in its column, held before it loads. */
  room: number;
  /** Left out on phones and tablets, where the columns stack. */
  desktop?: boolean;
}

export interface WallColumn {
  /** Where it starts (px): the outer columns stand beside the headline. */
  top: number;
  /** How far it drifts up over the wall's scroll (px). */
  drift: number;
  /** Leads the page where the columns stack, on phones and tablets. */
  first?: boolean;
  parts: WallPart[];
}

/**
 * The wall around the headline, left to right. Every column opens with an AI
 * part, so they fill the first screen, and the UI parts follow. The middle
 * column opens with the shortest one, so it's seen whole.
 */
export const WALL: WallColumn[] = [
  {
    top: 0,
    drift: 260,
    parts: [
      { name: "ai-vision", room: 380 },
      { name: "ai-translate", room: 379, desktop: true },
      { name: "product-card", room: 508 },
      { name: "color-picker", room: 432, desktop: true },
    ],
  },
  {
    top: 588,
    drift: 120,
    parts: [
      { name: "ai-image-generator", room: 297 },
      { name: "ai-checkout", room: 425, desktop: true },
      { name: "bar-chart", room: 490 },
    ],
  },
  {
    top: 640,
    drift: 0,
    first: true,
    parts: [
      { name: "ai-composer", room: 191 },
      { name: "ai-product-picks", room: 380 },
      { name: "event-calendar", room: 569 },
    ],
  },
  {
    top: 588,
    drift: 120,
    parts: [
      { name: "ai-voice-agent", room: 395 },
      { name: "weather-card", room: 440 },
      { name: "spending-ring", room: 414, desktop: true },
    ],
  },
  {
    top: 0,
    drift: 260,
    parts: [
      { name: "ai-music", room: 396 },
      { name: "notification-center", room: 561 },
      { name: "pomodoro-timer", room: 376, desktop: true },
      { name: "photo-filters", room: 383, desktop: true },
    ],
  },
];

export interface CategoryLink {
  title: string;
  url: string;
}

/** The fields the page draws; the rest of a part stays on the server. */
export type GalleryPart = Pick<Part, "name" | "title" | "url">;

/**
 * What the homepage sends to the browser: the parts it shows and the category
 * links, instead of the whole catalog.
 */
export function galleryProps(parts: Part[], categories: Category[]) {
  const shown = new Set(
    WALL.flatMap((column) => column.parts.map((part) => part.name))
  );
  return {
    parts: parts
      .filter((part) => shown.has(part.name))
      .map(
        ({ name, title, url }): GalleryPart => ({
          name,
          title,
          url,
        })
      ),
    categories: categories.map(
      ({ slug, title }): CategoryLink => ({ title, url: `/docs/${slug}` })
    ),
  };
}

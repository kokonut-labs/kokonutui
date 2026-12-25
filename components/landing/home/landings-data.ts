import type { Wall } from "./gallery-parts";

// The parts each homepage proposal shows. `room` is the height (px) that
// shows a part at its own size; `narrow` replaces it where a wide part stacks.

export const LANDINGS = [
  { id: "a", title: "Same page, new parts" },
  { id: "b", title: "Pick what you're building" },
  { id: "c", title: "Big parts" },
  { id: "d", title: "A shelf per category" },
  { id: "e", title: "Made of its own parts" },
] as const;

export type LandingId = (typeof LANDINGS)[number]["id"];

export interface ShelfItem {
  name: string;
  room: number;
  width: number;
}

export const A_SHELF: ShelfItem[] = [
  { name: "star-rating", room: 208, width: 360 },
  { name: "event-card", room: 215, width: 400 },
  { name: "before-after-slider", room: 250, width: 400 },
  { name: "ai-composer", room: 191, width: 576 },
  { name: "download-progress", room: 222, width: 400 },
  { name: "ai-voice", room: 200, width: 280 },
  { name: "toggle-switch", room: 284, width: 380 },
];

export const A_WALLS: Wall[] = [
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

/** One wall per kind of app; the page shows one at a time. */
export const B_WALLS: Wall[] = [
  {
    id: "ai",
    title: "An AI app",
    columns: [
      [
        { name: "ai-image-generator", room: 443 },
        { name: "ai-checkout", room: 492 },
      ],
      [
        { name: "ai-voice-agent", room: 403 },
        { name: "ai-connect", room: 488 },
      ],
      [
        { name: "ai-music", room: 457 },
        { name: "ai-translate", room: 392 },
      ],
    ],
  },
  {
    id: "shop",
    title: "A shop",
    columns: [
      [
        { name: "product-card", room: 532 },
        { name: "scratch-card", room: 329 },
      ],
      [
        { name: "pricing-table", room: 616 },
        { name: "star-rating", room: 208 },
      ],
      [
        { name: "receipt-printer", room: 490 },
        { name: "amount-pad", room: 420 },
      ],
    ],
  },
  {
    id: "dashboard",
    title: "A dashboard",
    columns: [
      [
        { name: "line-chart", room: 410 },
        { name: "radar-chart", room: 500 },
      ],
      [
        { name: "bar-chart", room: 498 },
        { name: "metric-card", room: 470 },
      ],
      [
        { name: "sankey-chart", room: 538 },
        { name: "spending-ring", room: 430 },
      ],
    ],
  },
  {
    id: "team",
    title: "A team tool",
    columns: [
      [
        { name: "event-calendar", room: 569 },
        { name: "event-card", room: 215 },
      ],
      [
        { name: "notification-center", room: 534 },
        { name: "emoji-reactions", room: 322 },
      ],
      [
        { name: "radio-group", room: 446 },
        { name: "checkbox", room: 332 },
      ],
    ],
  },
  {
    id: "mobile",
    title: "A mobile app",
    columns: [
      [{ name: "timeline", room: 814 }],
      [
        { name: "tag-picker", room: 309 },
        { name: "phone-input", room: 132 },
        { name: "curved-tab-bar", room: 96 },
      ],
      [
        { name: "pomodoro-timer", room: 388 },
        { name: "boarding-pass", room: 350 },
      ],
    ],
  },
  {
    id: "website",
    title: "A website",
    columns: [
      [
        { name: "globe", room: 404 },
        { name: "accordion", room: 516 },
      ],
      [
        { name: "before-after-slider", room: 238 },
        { name: "text-marquee", room: 287 },
        { name: "animated-beam", room: 364 },
      ],
      [
        { name: "logo-marquee", room: 292 },
        { name: "countdown-timer", room: 313 },
        { name: "curved-text", room: 226 },
      ],
    ],
  },
];

/** The hero of C: the image generator, with one part either side. */
export const C_STAGE: ShelfItem[] = [
  { name: "ai-voice-agent", room: 403, width: 340 },
  { name: "ai-image-generator", room: 500, width: 468 },
  { name: "scratch-card", room: 329, width: 340 },
];

export interface GridItem {
  name: string;
  room: number;
  narrow?: number;
  /** Takes two of the three columns. */
  wide?: boolean;
}

export const C_GRIDS: { id: string; title: string; items: GridItem[] }[] = [
  {
    id: "ai",
    title: "AI Components",
    items: [
      { name: "ai-checkout", room: 492 },
      { name: "ai-music", room: 492, narrow: 457 },
      { name: "ai-connect", room: 492 },
      { name: "ai-vision", room: 524, narrow: 504 },
      { name: "ai-schedule", room: 524 },
      { name: "ai-translate", room: 524, narrow: 392 },
    ],
  },
  {
    id: "ui",
    title: "UI Components",
    items: [
      { name: "pricing-table", room: 532, narrow: 619, wide: true },
      { name: "product-card", room: 532 },
      { name: "event-calendar", room: 569 },
      { name: "kanban-board", room: 569, narrow: 553, wide: true },
      { name: "data-table", room: 540, wide: true },
      { name: "bar-chart", room: 540, narrow: 498 },
      { name: "color-picker", room: 436 },
      { name: "video-player", room: 436, narrow: 340, wide: true },
      { name: "sankey-chart", room: 534, narrow: 538, wide: true },
      { name: "notification-center", room: 534 },
    ],
  },
];

export const D_ROWS: {
  title: string;
  /** Docs category its link opens. */
  slug: string;
  items: ShelfItem[];
}[] = [
  {
    title: "AI",
    slug: "ai",
    items: [
      { name: "ai-image-generator", room: 435, width: 380 },
      { name: "ai-checkout", room: 492, width: 380 },
      { name: "ai-voice-agent", room: 403, width: 400 },
      { name: "ai-music", room: 457, width: 384 },
      { name: "ai-connect", room: 488, width: 380 },
      { name: "ai-translate", room: 392, width: 400 },
      { name: "ai-vision", room: 504, width: 380 },
    ],
  },
  {
    title: "Cards",
    slug: "cards",
    items: [
      { name: "product-card", room: 532, width: 340 },
      { name: "pricing-table", room: 484, width: 800 },
      { name: "scratch-card", room: 329, width: 360 },
      { name: "event-card", room: 215, width: 400 },
      { name: "boarding-pass", room: 350, width: 380 },
      { name: "receipt-printer", room: 490, width: 340 },
    ],
  },
  {
    title: "Charts",
    slug: "charts",
    items: [
      { name: "line-chart", room: 410, width: 560 },
      { name: "bar-chart", room: 498, width: 420 },
      { name: "sankey-chart", room: 518, width: 640 },
      { name: "radar-chart", room: 510, width: 440 },
    ],
  },
  {
    title: "Data",
    slug: "data",
    items: [
      { name: "kanban-board", room: 536, width: 818 },
      { name: "event-calendar", room: 569, width: 420 },
      { name: "data-table", room: 540, width: 760 },
    ],
  },
  {
    title: "Inputs",
    slug: "inputs",
    items: [
      { name: "color-picker", room: 432, width: 340 },
      { name: "tag-picker", room: 309, width: 384 },
      { name: "toggle-switch", room: 284, width: 380 },
      { name: "color-palette", room: 352, width: 384 },
      { name: "pomodoro-timer", room: 388, width: 320 },
      { name: "radio-group", room: 446, width: 380 },
    ],
  },
  {
    title: "Feedback",
    slug: "feedback",
    items: [
      { name: "notification-center", room: 494, width: 400 },
      { name: "download-progress", room: 222, width: 440 },
      { name: "skeleton-loader", room: 481, width: 380 },
      { name: "emoji-reactions", room: 301, width: 380 },
      { name: "product-tour", room: 412, width: 480 },
    ],
  },
  {
    title: "Landing pages",
    slug: "landing",
    items: [
      { name: "before-after-slider", room: 350, width: 560 },
      { name: "globe", room: 404, width: 420 },
      { name: "text-marquee", room: 287, width: 520 },
      { name: "animated-beam", room: 364, width: 440 },
      { name: "logo-marquee", room: 292, width: 480 },
    ],
  },
];

export const E_WALLS: Wall[] = [
  {
    id: "ai",
    title: "AI Components",
    columns: [
      [
        { name: "ai-image-generator", room: 443 },
        { name: "ai-connect", room: 488 },
      ],
      [
        { name: "ai-checkout", room: 492 },
        { name: "ai-music", room: 457 },
      ],
      [
        { name: "ai-voice-agent", room: 403 },
        { name: "ai-schedule", room: 524 },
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
      ],
      [
        { name: "event-calendar", room: 569 },
        { name: "toggle-switch", room: 284 },
      ],
      [
        { name: "bar-chart", room: 498 },
        { name: "scratch-card", room: 329 },
      ],
    ],
  },
];

/** The parts E builds the page itself with. */
const E_PAGE = [
  "rotating-text",
  "animated-beam",
  "scroll-text-reveal",
  "accordion",
  "text-marquee",
];

const inWalls = (walls: Wall[]) => walls.flatMap((wall) => wall.columns.flat());

/** Every part a proposal draws, so the page sends the browser only those. */
export const LANDING_PARTS: Record<LandingId, { name: string }[]> = {
  a: [...A_SHELF, ...inWalls(A_WALLS)],
  b: inWalls(B_WALLS),
  c: [...C_STAGE, ...C_GRIDS.flatMap((grid) => grid.items)],
  d: D_ROWS.flatMap((row) => row.items),
  e: [...inWalls(E_WALLS), ...E_PAGE.map((name) => ({ name }))],
};

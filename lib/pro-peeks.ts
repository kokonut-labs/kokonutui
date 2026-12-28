// A few Kokonut UI Pro components, listed among the free ones in the docs.
// Visitors see a still of each, sharp at the top and fading out (drawn by
// `bun run stills` in the Pro repo and copied into `public/pro-peeks/`), and
// the rest lives on kokonutui.pro. No Pro code ships with this site.

/** A button in the film, in % of the frame. */
export interface FilmSpot {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The component filmed step by step, in `public/media/<name>-<theme>.mp4` with
 * a `.webp` of the first frame. It waits at each stop until its button is
 * pressed, `at` seconds in.
 */
export interface ProFilm {
  width: number;
  height: number;
  stops: (FilmSpot & { at: number })[];
  end: FilmSpot & { at: number; note: string; again: FilmSpot };
}

export interface ProPeek {
  /** The page's name here, and the component's name in the Pro registry. */
  name: string;
  /** What the component does that the still can't show. */
  features: string[];
  still: {
    /** CSS pixels; the files are drawn at twice this. */
    width: number;
    height: number;
    /** Where the Unlock pill sits, as a share of the height. */
    pill: number;
  };
  /** Shown on the component's page in place of the still. */
  film?: ProFilm;
}

export const PRO_URL = "https://kokonutui.pro";

export const PRO_PEEKS: ProPeek[] = [
  {
    name: "onboarding-checklist",
    features: [
      "The ring fills as steps are checked",
      "Done steps collapse, the next one opens",
      "The last step brings the first dashboard to life",
    ],
    still: { width: 808, height: 545, pill: 0.823 },
    film: {
      width: 480,
      height: 532,
      stops: [
        {
          at: 0.1,
          label: "Connect source",
          x: 15.63,
          y: 54.79,
          w: 29.1,
          h: 6.02,
        },
        {
          at: 1.5,
          label: "Invite teammates",
          x: 15.63,
          y: 63.44,
          w: 31.15,
          h: 6.02,
        },
        {
          at: 2.9,
          label: "Browse templates",
          x: 15.63,
          y: 72.09,
          w: 32.1,
          h: 6.02,
        },
        {
          at: 4.3,
          label: "Create alert",
          x: 15.63,
          y: 80.73,
          w: 24.12,
          h: 6.02,
        },
      ],
      end: {
        at: 7.4,
        label: "Go to dashboard",
        note: "All set, and the first dashboard is live.",
        x: 6.88,
        y: 85.51,
        w: 75.42,
        h: 8.27,
        again: { label: "Start again", x: 83.96, y: 85.51, w: 9.17, h: 8.27 },
      },
    },
  },
  {
    name: "pay-button",
    features: [
      "The total rolls when the seats or the period change",
      "Pressing slides the card into the reader",
      "Its lights turn green for Paid, red with Retry when declined",
    ],
    still: { width: 808, height: 400, pill: 0.83 },
  },
  {
    name: "slash-command-menu",
    features: [
      "Type / to summarize, reply or translate with AI",
      "A hint bar fills in each argument as you type",
      "Commands post to the thread, polls included",
    ],
    still: { width: 808, height: 656, pill: 0.939 },
  },
  {
    name: "image-generation-card",
    features: [
      "Generate resolves the image from coarse pixels to sharp",
      "A step counter runs while it develops",
      "Four variations land, and the ratio can change",
    ],
    still: { width: 808, height: 624, pill: 0.83 },
  },
  {
    name: "ai-voice-mode",
    features: [
      "Each word lights up as the agent says it",
      "Tap the words to cut in, and what was left is struck out",
      "Works with any voice provider",
    ],
    still: { width: 768, height: 622, pill: 0.83 },
  },
  {
    name: "swatch-fan",
    features: [
      "Drag the deck open like a paint fan",
      "Pick a hue, then a shade on its blade",
      "Copy the hex, or move with the arrow keys",
    ],
    still: { width: 808, height: 400, pill: 0.764 },
  },
  {
    name: "price-range",
    features: [
      "Each handle shows a place at that price, and it changes as you drag",
      "Drag between the handles to move the whole budget",
      "The count of results rolls with every move",
    ],
    still: { width: 808, height: 560, pill: 0.904 },
  },
  {
    name: "audio-player-card",
    features: [
      "Scrub anywhere on the waveform",
      "Chapter names show as you pass them",
      "A speed chip cycles the playback rate",
    ],
    still: { width: 808, height: 400, pill: 0.796 },
  },
  {
    name: "meeting-recording",
    features: [
      "Every speaker has a lane, so you see who talked and when",
      "Decisions sit on the timeline; press one to hear it",
      "Drag across the voices to cut a clip",
    ],
    still: { width: 808, height: 505, pill: 0.84 },
  },
  {
    name: "rhythm-hero",
    features: [
      "Rings of color breathe a 4-7-8 cycle",
      "A week of sleep-stage bars below the fold",
      "Pause and resume the breathing",
    ],
    still: { width: 1076, height: 979, pill: 0.879 },
  },
  {
    name: "dither-reveal-hero",
    features: [
      "The prompt types itself in",
      "The scene resolves from coarse dither to full detail",
      "Seeds and prompt chips start a new picture",
    ],
    still: { width: 1076, height: 867, pill: 0.879 },
  },
  {
    name: "kinetic-type-hero",
    features: [
      "The edge-to-edge headline sets itself in",
      "Letters lean away from the cursor",
      "Studio details and a reel strip below",
    ],
    still: { width: 1076, height: 958, pill: 0.879 },
  },
];

const BY_NAME = new Map(PRO_PEEKS.map((peek) => [peek.name, peek]));

export const getProPeek = (name: string) => BY_NAME.get(name);

/** Pro pages sit in the free categories, so tell them apart by name. */
export const isProPeekUrl = (url: string) =>
  BY_NAME.has(url.split("/").at(-1) ?? "");

/** Every way out to Pro lands on its homepage, tagged with where it came from. */
export const proPeekUrl = (peek: ProPeek, medium = "docs-peek") =>
  `${PRO_URL}/?utm_source=kokonutui.com&utm_medium=${medium}&utm_content=${peek.name}`;

export const PRO_LANDING_URL = `${PRO_URL}/?utm_source=kokonutui.com&utm_medium=docs-peek`;

export const peekStill = (name: string, theme: "light" | "dark") =>
  `/pro-peeks/${name}-${theme}.webp`;

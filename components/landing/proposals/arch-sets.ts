import type { ArchId } from "./ids";
import type { Shown } from "./kit";

export interface ArchPart extends Shown {
  /** Left out on phones and tablets, where the columns stack. */
  desktop?: boolean;
  className?: string;
}

/**
 * What the five columns show, left to right. The first part of each is on the
 * first screen, so those are the AI ones; the middle column is the short one
 * and leads on phones. Rooms are the parts' heights in a 316px column.
 */
type Columns = [ArchPart[], ArchPart[], ArchPart[], ArchPart[], ArchPart[]];

const part = (
  name: string,
  room: number,
  props?: Shown["props"]
): ArchPart => ({
  name,
  room,
  props,
});
const desktop = (name: string, room: number): ArchPart => ({
  name,
  room,
  desktop: true,
});

/** One that grows or folds as it runs: it keeps its full room and its top. */
const steady = (name: string, room: number): ArchPart => ({
  name,
  room,
  className: "items-start",
});

/** Two lines, so little room waits empty under the photo while it looks. */
const VISION = part("ai-vision", 380, {
  reply: "Green shakshuka. Wilt the {spinach}, then crack in both {eggs}.",
});
const IMAGE = part("ai-image-generator", 297, { suggestions: [] });

export const ARCH_SETS: Record<ArchId, Columns> = {
  /** One of each kind: seeing, drawing, writing, talking, music. */
  arch: [
    [
      VISION,
      desktop("ai-translate", 379),
      part("product-card", 508),
      desktop("color-picker", 432),
    ],
    [IMAGE, desktop("ai-checkout", 425), part("bar-chart", 490)],
    [
      part("ai-composer", 191),
      part("ai-product-picks", 380),
      part("event-calendar", 569),
    ],
    [
      part("ai-voice-agent", 395),
      part("weather-card", 440),
      desktop("spending-ring", 414),
    ],
    [
      part("ai-music", 396),
      part("notification-center", 561),
      desktop("pomodoro-timer", 376),
      desktop("photo-filters", 383),
    ],
  ],
  /** AI that makes something: a text, a chart, a vase, a poster. */
  "arch-create": [
    [
      part("ai-inline-edit", 540),
      part("ai-post", 500),
      desktop("color-picker", 432),
      desktop("photo-filters", 383),
    ],
    [
      part("ai-sketch", 350),
      part("ai-upload", 380),
      desktop("color-palette", 350),
      desktop("scratch-card", 320),
    ],
    [
      part("ai-prompt", 170),
      part("ai-photo-drop", 460),
      part("lenticular-card", 480),
    ],
    [
      part("ai-3d-model", 460),
      part("platform-picker", 450),
      desktop("product-card", 508),
    ],
    [
      part("ai-rewind", 800),
      part("ai-music", 396),
      desktop("weather-card", 440),
      desktop("detent-dial", 230),
    ],
  ],
  /** Every AI part here has a photo in it. */
  "arch-pictures": [
    [
      part("ai-3d-model", 460),
      part("ai-photo-drop", 460),
      desktop("lenticular-card", 480),
      desktop("product-card", 508),
    ],
    [VISION, part("ai-post", 500), desktop("weather-card", 440)],
    [
      IMAGE,
      part("image-placeholder", 220),
      part("photo-filters", 383),
      desktop("event-card", 210),
    ],
    [
      part("ai-rewind", 800),
      part("now-playing", 260),
      desktop("scratch-card", 320),
    ],
    [
      part("ai-product-picks", 380),
      part("ai-upload", 380),
      desktop("ai-order-status", 385),
      desktop("event-calendar", 569),
    ],
  ],
  /** AI that gets a thing done for you: buy, book, send, track. */
  "arch-assistant": [
    [
      part("ai-order-status", 385),
      part("ai-send", 480),
      desktop("checkbox", 350),
      desktop("event-calendar", 569),
    ],
    [
      part("ai-product-picks", 380),
      part("ai-handoff", 380),
      desktop("amount-pad", 550),
    ],
    [
      // Pulled up by the room it keeps on top for its answer.
      { ...part("ai-suggestions", 330), className: "-mt-20" },
      part("boarding-pass", 335),
      part("weather-card", 440),
    ],
    [
      part("ai-schedule", 465),
      part("spending-ring", 414),
      desktop("stay-picker", 440),
    ],
    [
      part("ai-checkout", 425),
      part("ai-translate", 379),
      desktop("notification-center", 561),
      desktop("scratch-card", 320),
    ],
  ],
  /** AI at work on its own, step by step. */
  "arch-agents": [
    [
      part("ai-recovery", 440),
      part("ai-connect", 450),
      desktop("uptime-card", 375),
      desktop("metric-card", 455),
    ],
    [
      part("ai-agent-lanes", 410),
      steady("ai-plan", 336),
      desktop("bar-chart", 490),
    ],
    [
      steady("ai-todo", 341),
      part("ai-tool-approval", 215),
      part("event-calendar", 569),
    ],
    [
      part("ai-thinking-mark", 340),
      part("ai-message-queue", 440),
      desktop("notification-center", 561),
    ],
    [
      part("ai-background-task", 455),
      part("ai-schedule", 465),
      desktop("plan-calculator", 410),
      desktop("radar-chart", 420),
    ],
  ],
  /** AI in conversation: a question, a file, a language, a call. */
  "arch-chat": [
    [
      part("ai-chat", 620),
      part("ai-handoff", 380),
      desktop("emoji-reactions", 315),
      desktop("product-card", 508),
    ],
    [
      part("ai-translate", 379),
      { ...part("ai-suggestions", 330), className: "-mt-10" },
      desktop("synced-transcript", 400),
      desktop("event-card", 210),
    ],
    [
      steady("ai-attachment", 400),
      part("ai-post", 500),
      part("now-playing", 260),
    ],
    [
      steady("ai-reasoning", 440),
      part("weather-card", 440),
      desktop("ai-checkout", 425),
    ],
    [
      part("ai-send", 480),
      part("ai-voice-agent", 395),
      desktop("event-calendar", 569),
      desktop("photo-filters", 383),
    ],
  ],
};

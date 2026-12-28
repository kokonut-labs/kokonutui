/**
 * The library's changelog, newest release first. Components are named by
 * their registry name; titles, codes and descriptions come from the docs, so
 * an entry is just the name, the pull request and, for changes, one line on
 * what changed.
 *
 * Adding a component: add its name to `added` on today's release (or start
 * a new release at the top), and a matching `## Month D, YYYY` heading with
 * `<Release date="…" />` in content/docs/changelog.mdx.
 */

export interface ChangelogEntry {
  name: string;
  pr: number;
  /** What changed, for improved components. Plain words, no marketing. */
  note?: string;
}

export interface Release {
  /** ISO date, YYYY-MM-DD: the day the pull requests merged. */
  date: string;
  added: ChangelogEntry[];
  improved: ChangelogEntry[];
  /** Changes that touch the whole library rather than one component. */
  library?: { note: string; prs: number[] }[];
}

/** The date style of "Updated 1 January 2026" lines. */
export const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * A component counts as new if it shipped within this many days of the latest
 * release. Measured from the changelog, not the clock, so pages stay static
 * and the tags only move when a release is added.
 */
export const NEW_FOR_DAYS = 14;

export const RELEASES: Release[] = [
  {
    date: "2027-01-01",
    added: [
      { name: "ai-image-generator", pr: 232 },
      { name: "ai-chatbot", pr: 232 },
      { name: "ai-voice-agent", pr: 232 },
      { name: "ai-code-block", pr: 232 },
      { name: "ai-thinking-mark", pr: 232 },
      { name: "ai-product-picks", pr: 232 },
      { name: "ai-photo-drop", pr: 232 },
      { name: "ai-rewind", pr: 232 },
      { name: "ai-background-task", pr: 232 },
      { name: "ai-recovery", pr: 232 },
      { name: "product-card", pr: 232 },
      { name: "pricing-table", pr: 232 },
      { name: "event-card", pr: 232 },
      { name: "mini-cart", pr: 232 },
      { name: "avatar-group", pr: 232 },
      { name: "scratch-card", pr: 232 },
      { name: "sidebar", pr: 232 },
      { name: "navigation-menu", pr: 232 },
      { name: "copy-button", pr: 232 },
      { name: "open-in-ai-button", pr: 232 },
      { name: "breadcrumb", pr: 232 },
      { name: "stepper", pr: 232 },
      { name: "mobile-tab-bar", pr: 232 },
      { name: "pagination", pr: 232 },
      { name: "curved-tab-bar", pr: 232 },
      { name: "select", pr: 232 },
      { name: "otp-input", pr: 232 },
      { name: "combobox", pr: 232 },
      { name: "color-picker", pr: 232 },
      { name: "toggle-switch", pr: 232 },
      { name: "checkbox", pr: 232 },
      { name: "phone-input", pr: 232 },
      { name: "date-picker", pr: 232 },
      { name: "plan-calculator", pr: 232 },
      { name: "multi-select", pr: 232 },
      { name: "star-rating", pr: 232 },
      { name: "radio-group", pr: 232 },
      { name: "color-palette", pr: 232 },
      { name: "tag-picker", pr: 232 },
      { name: "checkbox-tree", pr: 232 },
      { name: "pomodoro-timer", pr: 232 },
      { name: "data-table", pr: 232 },
      { name: "kanban-board", pr: 232 },
      { name: "event-calendar", pr: 232 },
      { name: "org-chart", pr: 232 },
      { name: "tree-view", pr: 232 },
      { name: "timeline", pr: 232 },
      { name: "dialog", pr: 232 },
      { name: "dropdown-menu", pr: 232 },
      { name: "tooltip", pr: 232 },
      { name: "context-menu", pr: 232 },
      { name: "hover-card", pr: 232 },
      { name: "line-chart", pr: 232 },
      { name: "bar-chart", pr: 232 },
      { name: "sankey-chart", pr: 232 },
      { name: "radar-chart", pr: 232 },
      { name: "globe", pr: 232 },
      { name: "logo-marquee", pr: 232 },
      { name: "accordion", pr: 232 },
      { name: "animated-beam", pr: 232 },
      { name: "before-after-slider", pr: 232 },
      { name: "3d-marquee", pr: 232 },
      { name: "text-marquee", pr: 232 },
      { name: "skeleton-loader", pr: 232 },
      { name: "progress-bar", pr: 232 },
      { name: "no-results", pr: 232 },
      { name: "notification-center", pr: 232 },
      { name: "product-tour", pr: 232 },
      { name: "announcement-bar", pr: 232 },
      { name: "download-progress", pr: 232 },
      { name: "emoji-reactions", pr: 232 },
      { name: "image-placeholder", pr: 232 },
      { name: "airplane-banner", pr: 232 },
      { name: "number-ticker", pr: 232 },
      { name: "blur-text", pr: 232 },
      { name: "scroll-text-reveal", pr: 232 },
      { name: "rotating-text", pr: 232 },
      { name: "countdown-timer", pr: 232 },
      { name: "curved-text", pr: 232 },
      { name: "video-player", pr: 232 },
      { name: "audio-player", pr: 232 },
      { name: "link-preview-card", pr: 232 },
      { name: "masonry-gallery", pr: 232 },
      { name: "weather-card", pr: 232 },
      { name: "photo-filters", pr: 232 },
    ],
    improved: [
      {
        name: "loader",
        pr: 232,
        note: "New design: a grid of square pixels with six patterns, which draws a check or a cross when the wait is over.",
      },
      {
        name: "ai-chat",
        pr: 232,
        note: "Replies can hold photos and any component of yours, and an answer picked inside one flies up as your next message.",
      },
      {
        name: "ai-loading",
        pr: 232,
        note: "A second look, Dots: a band of dots that fills with every line of work, and steps that open to show what they did.",
      },
      {
        name: "ai-sketch",
        pr: 232,
        note: "Build it now builds: each shape opens as a screen you can press through, and Edit brings the drawing back.",
      },
      {
        name: "ai-autocomplete",
        pr: 232,
        note: "The down arrow offers another version, and a second look, Keys, turns the words you accept green before they settle.",
      },
      {
        name: "ai-post",
        pr: 232,
        note: "Redrawn as one flat card with a small photo of what goes out, and Edit changes the text in place.",
      },
      {
        name: "ai-model-selector",
        pr: 232,
        note: "Each model carries its maker's mark, and says in one line what it is good for.",
      },
      {
        name: "ai-message-queue",
        pr: 232,
        note: "Everything you ask sits in one list: done, working or waiting. Drag a request to move it, or tap it to edit.",
      },
      {
        name: "ai-diff-review",
        pr: 232,
        note: "Each file opens with one plain sentence about what changed. The new summary prop sets it.",
      },
      {
        name: "ai-code-run",
        pr: 232,
        note: "The answer and its chart come first, with the code one tab away. The new headline prop sets the line over the chart.",
      },
      {
        name: "bento-grid",
        pr: 232,
        note: "The six widgets are redrawn, each with its own color, faces and a fuller chart at every size.",
      },
      {
        name: "notification-stack",
        pr: 232,
        note: "Faces, and one action on each card. Reply opens a field in the card, the others confirm and leave.",
      },
      {
        name: "now-playing",
        pr: 232,
        note: "Plays real music: each track takes an audio file, and a cover for the record's label if you have one. It waits for a press to start.",
      },
      {
        name: "clip-trimmer",
        pr: 232,
        note: "Trims a real video, with frames read from the file, sound and a mute button. `src` now takes a video, not a picture.",
      },
      {
        name: "synced-transcript",
        pr: 232,
        note: "Follows a real audio file, with your own word timings and a picture for each speaker.",
      },
      {
        name: "currency-transfer",
        pr: 232,
        note: "The money is a coin that flips from one flag to the other when it converts, then crosses to the recipient.",
      },
      {
        name: "apple-activity-card",
        pr: 232,
        note: "A week of small rings sits below the big ones. Pick a day, and the rings and numbers move to it.",
      },
      {
        name: "morphic-navbar",
        pr: 232,
        note: "A full site header: logo, softer links and one action. On phones it folds to the current page.",
      },
      {
        name: "smooth-drawer",
        pr: 232,
        note: "Always open at the total and the pay button, with product photos. It no longer needs a trigger button.",
      },
      {
        name: "action-search-bar",
        pr: 232,
        note: "Finds settings and people too, and offers to ask AI with the same words.",
      },
      {
        name: "toolbar",
        pr: 232,
        note: "Comes with a canvas where every tool works: shapes, lines, pen, text, comments, move and undo.",
      },
      {
        name: "hold-button",
        pr: 232,
        note: "Solid fill with the label turning white, and a progress value the rest of the row can follow.",
      },
      {
        name: "particle-button",
        pr: 232,
        note: "Dots gather in the button while it works, then burst out in colour on success.",
      },
      {
        name: "gradient-button",
        pr: 232,
        note: "Deep colour, bolder text and a light that leans towards the pointer.",
      },
      {
        name: "tear-button",
        pr: 232,
        note: "Bigger text, a green tone, and a stub that lifts at the corner when you point at it.",
      },
      {
        name: "bell-button",
        pr: 232,
        note: "Opens a choice of all, highlights only or off. The props are now value, defaultValue and onValueChange.",
      },
      {
        name: "file-upload",
        pr: 232,
        note: "Each thumbnail is the progress bar, the drop zone folds to one row once files are in, and defaultFiles lists what is already uploaded.",
      },
      {
        name: "stay-picker",
        pr: 232,
        note: "Past nights are greyed out and can't be booked, and defaultStay opens it with a stay picked.",
      },
      {
        name: "slot-picker",
        pr: 232,
        note: "Changing day keeps your time, or the closest free one, and defaultSlot opens it with a meeting placed.",
      },
      {
        name: "inline-alert",
        pr: 232,
        note: "New design for any batch that partly failed: a reason and a retry on each row. checks is now items.",
      },
      {
        name: "liquid-slider",
        pr: 232,
        note: "Three looks: a glass, a battery that turns red when low, and a tank.",
      },
      {
        name: "platform-picker",
        pr: 232,
        note: "Ten platforms with their logos and a search, and new accounts land in the list. connected is now accounts, and onConnect resolves with the account.",
      },
      {
        name: "dot-field",
        pr: 232,
        note: "The dots shrink away around your words, so small text stays easy to read.",
      },
      {
        name: "shape-hero",
        pr: 232,
        note: "Five colors, and pills named after the new components.",
      },
      {
        name: "halftone-background",
        pr: 232,
        note: "Prints a photo by default, drops its plain backdrop, and takes its ink from the text color. The demo prints your own photo.",
      },
      {
        name: "flow-field",
        pr: 232,
        note: "The wind goes around your words instead of through them.",
      },
      {
        name: "drape-background",
        pr: 232,
        note: "A red curtain in light and dark, and a color prop for any other.",
      },
      {
        name: "dynamic-text",
        pr: 232,
        note: "The demo shows it at the end of a full headline.",
      },
      {
        name: "type-writer",
        pr: 232,
        note: "Your site's font instead of a code font, and better default phrases.",
      },
      {
        name: "shadow-text",
        pr: 232,
        note: "Long evening shadows by default. Set clock to follow the time of day, as before.",
      },
      {
        name: "glitch-text",
        pr: 232,
        note: "Each glitch is faster, and they come more often.",
      },
    ],
    library: [
      {
        note: "A new homepage, with live components on both sides of the headline.",
        prs: [232],
      },
      {
        note: "Four new categories: Data, Overlays, Charts and Landing.",
        prs: [232],
      },
      {
        note: "Every list now starts with the components people copy the most.",
        prs: [232],
      },
    ],
  },
  {
    date: "2026-12-23",
    added: [{ name: "liquid-glass-button", pr: 219 }],
    improved: [],
    library: [
      {
        note: "Readable greys in light and dark, bigger tap areas, no zoom when an input gets focus on iPhone, and room for long names and big numbers.",
        prs: [217],
      },
      {
        note: "Every component passes id, data-*, aria-* and ref to its outer element. Prices take a currency code and a locale.",
        prs: [217],
      },
      {
        note: "Each component page says when to use it and what to use otherwise, for you and for your agent.",
        prs: [217],
      },
    ],
  },
  {
    date: "2026-12-22",
    added: [
      { name: "balloon-text", pr: 214 },
      { name: "break-glass-button", pr: 214 },
      { name: "patch-cable", pr: 214 },
      { name: "lenticular-card", pr: 214 },
      { name: "ai-vision", pr: 213 },
      { name: "ai-sketch", pr: 213 },
      { name: "ai-translate", pr: 213 },
      { name: "ai-3d-model", pr: 213 },
      { name: "ai-music", pr: 213 },
    ],
    improved: [],
  },
  {
    date: "2026-12-07",
    added: [
      { name: "ai-chat", pr: 179 },
      { name: "ai-reasoning", pr: 179 },
      { name: "ai-plan", pr: 179 },
      { name: "ai-todo", pr: 179 },
      { name: "ai-suggestions", pr: 179 },
      { name: "ai-checkpoint", pr: 179 },
      { name: "ai-file-tree", pr: 179 },
      { name: "ai-terminal", pr: 179 },
      { name: "ai-test-results", pr: 179 },
    ],
    improved: [],
  },
  {
    date: "2026-12-06",
    added: [{ name: "ai-composer", pr: 175 }],
    improved: [],
    library: [
      {
        note: "The Kokonut UI MCP server is in the Claude Directory, so Claude users add it and its skill in one click. It is also in the official MCP Registry and installs as a Claude Code plugin.",
        prs: [172, 173],
      },
    ],
  },
  {
    date: "2026-11-28",
    added: [
      { name: "ai-post", pr: 164 },
      { name: "ai-upload", pr: 165 },
      { name: "platform-picker", pr: 165 },
    ],
    improved: [],
    library: [
      {
        note: "A Kokonut UI MCP server at kokonutui.com/mcp: tools to search components and read one, and a skill that teaches your agent to install them with shadcn add.",
        prs: [166],
      },
    ],
  },
  {
    date: "2026-11-16",
    added: [],
    improved: [
      {
        name: "ai-tool-approval",
        pr: 157,
        note: "Pill buttons, a tinted tool icon and a checkbox that draws its check.",
      },
      {
        name: "ai-tool-calls",
        pr: 157,
        note: "Each tool kind gets its own color.",
      },
      {
        name: "ai-model-selector",
        pr: 157,
        note: "Model marks, orange effort bars that fill bottom up, and a drawn check.",
      },
      {
        name: "ai-context-meter",
        pr: 157,
        note: "Real segment colors, dithered free space, and a legend that counts down when compacting.",
      },
      {
        name: "ai-code-run",
        pr: 157,
        note: "Violet dithered bars that build up in pixel steps.",
      },
      {
        name: "ai-order-status",
        pr: 157,
        note: "Blue route with a halo on the courier, and a dithered park on the map.",
      },
      {
        name: "ai-agent-lanes",
        pr: 157,
        note: "Dithered Read and Thinking bars, and a play button that crossfades.",
      },
      {
        name: "ai-checkout",
        pr: 157,
        note: "A drawn coffee bag that stacks with the quantity, and a pill Pay button.",
      },
      {
        name: "ai-schedule",
        pr: 157,
        note: "Only the picked day's calendar leaf turns red.",
      },
      {
        name: "ai-prompt",
        pr: 157,
        note: "Orange effort bars that fill bottom up, and an accent caret.",
      },
      {
        name: "ai-message-queue",
        pr: 157,
        note: "Blue working state, and status marks that crossfade.",
      },
      {
        name: "ai-citations",
        pr: 157,
        note: "Each site gets its own tint.",
      },
      {
        name: "ai-diff-review",
        pr: 157,
        note: "Colored hover pills on accept and reject.",
      },
      {
        name: "ai-loading",
        pr: 157,
        note: "Green spinner, check and rail.",
      },
      {
        name: "ai-voice",
        pr: 157,
        note: "Records in red with a matching swell ring.",
      },
      {
        name: "ai-send",
        pr: 157,
        note: "Send icon leans forward on hover.",
      },
      {
        name: "ai-inline-edit",
        pr: 157,
        note: "Ringed pill chips and an accent caret.",
      },
      {
        name: "ai-input-search",
        pr: 157,
        note: "Pill controls and an accent caret.",
      },
      {
        name: "ai-connect",
        pr: 157,
        note: "Pill Continue button.",
      },
      {
        name: "ai-handoff",
        pr: 157,
        note: "Orange avatar in place of amber.",
      },
      {
        name: "ai-autocomplete",
        pr: 157,
        note: "Pill page chips and actions.",
      },
      {
        name: "ai-attachment",
        pr: 157,
        note: "Replies wrap without a one-word last line.",
      },
    ],
  },
  {
    date: "2026-11-10",
    added: [
      { name: "ai-tool-calls", pr: 147 },
      { name: "ai-checkout", pr: 147 },
      { name: "ai-connect", pr: 147 },
      { name: "ai-send", pr: 147 },
      { name: "ai-schedule", pr: 147 },
      { name: "ai-attachment", pr: 147 },
      { name: "ai-code-run", pr: 147 },
      { name: "ai-order-status", pr: 147 },
      { name: "ai-handoff", pr: 147 },
      { name: "promise-toast", pr: 147 },
      { name: "inline-alert", pr: 147 },
      { name: "save-status", pr: 147 },
      { name: "empty-state", pr: 147 },
      { name: "helpful-rating", pr: 147 },
    ],
    improved: [],
  },
  {
    date: "2026-10-22",
    added: [
      { name: "card-field", pr: 120 },
      { name: "stay-picker", pr: 120 },
      { name: "slot-picker", pr: 120 },
      { name: "tip-selector", pr: 120 },
      { name: "boarding-pass", pr: 120 },
      { name: "split-flap-text", pr: 120 },
      { name: "location-picker", pr: 120 },
    ],
    improved: [],
  },
  {
    date: "2026-10-21",
    added: [
      { name: "timezone-planner", pr: 115 },
      { name: "page-flip", pr: 115 },
      { name: "ai-agent-lanes", pr: 115 },
      { name: "ai-inline-edit", pr: 118 },
      { name: "ai-message-queue", pr: 118 },
      { name: "seat-map", pr: 117 },
      { name: "amount-pad", pr: 117 },
      { name: "slide-to-confirm", pr: 117 },
      { name: "save-button", pr: 117 },
      { name: "cart-button", pr: 117 },
      { name: "marker-text", pr: 119 },
      { name: "ink-background", pr: 119 },
      { name: "caustics-background", pr: 119 },
      { name: "shadow-text", pr: 119 },
    ],
    improved: [
      {
        name: "ai-diff-review",
        pr: 113,
        note: "Smoother streaming: diffs glide open line by line, rows slide in, and the last file stays open, with no layout jumps.",
      },
    ],
  },
  {
    date: "2026-10-19",
    added: [],
    improved: [
      {
        name: "ai-input-search",
        pr: 110,
        note: "Tools menu with a tool header, model picker, Ask key and source avatars.",
      },
    ],
  },
  {
    date: "2026-10-17",
    added: [],
    improved: [
      {
        name: "metric-card",
        pr: 109,
        note: "Drag a range, isolate a segment from the breakdown, and pinned events that name themselves.",
      },
    ],
    library: [
      {
        note: "Color and instrument details across 9 components, and zinc grays instead of blue-tinted ones in 10 more.",
        prs: [100, 101],
      },
    ],
  },
  {
    date: "2026-10-16",
    added: [
      { name: "spoiler-text", pr: 89 },
      { name: "stack-panel", pr: 89 },
      { name: "ai-autocomplete", pr: 89 },
      { name: "undo-button", pr: 91 },
      { name: "clip-trimmer", pr: 92 },
      { name: "synced-transcript", pr: 92 },
      { name: "focal-point-picker", pr: 92 },
    ],
    improved: [
      {
        name: "ai-prompt",
        pr: 85,
        note: "Reworked composer whose model menu defaults to the current Claude models.",
      },
      {
        name: "currency-transfer",
        pr: 85,
        note: "Redesigned, with a motion pass on the transfer.",
      },
      {
        name: "file-upload",
        pr: 90,
        note: "A multi-file queue with per-file progress, retry and cancel.",
      },
      {
        name: "switch-button",
        pr: 90,
        note: "The new theme spreads from the button as a circle; the sun folds into a moon.",
      },
      {
        name: "particle-button",
        pr: 90,
        note: "Now a status button for async actions: spinner, drawn check and a burst, or an error.",
      },
      {
        name: "hold-button",
        pr: 90,
        note: "Shorter hold, a fill that drains back on early release, and a solid finish.",
      },
      {
        name: "command-button",
        pr: 90,
        note: "Keycaps that sink as you press the real shortcut, which now works page-wide.",
      },
      {
        name: "attract-button",
        pr: 93,
        note: "A field of iron filings that traces the button, turns toward the cursor and pulls in on hover.",
      },
      {
        name: "team-selector",
        pr: 93,
        note: "Drag the number to scrub, local avatars, up to 12 seats with a +N chip, optional seat price.",
      },
      {
        name: "smooth-drawer",
        pr: 93,
        note: "An order summary sheet on Vaul snap points: peek at the total, drag up for details.",
      },
    ],
  },
  {
    date: "2026-10-15",
    added: [
      { name: "cradle-text", pr: 69 },
      { name: "scroll-index", pr: 70 },
      { name: "halftone-background", pr: 71 },
      { name: "metric-card", pr: 72 },
      { name: "uptime-card", pr: 73 },
      { name: "spending-ring", pr: 74 },
      { name: "ai-tool-approval", pr: 76 },
      { name: "ai-context-meter", pr: 77 },
      { name: "ai-citations", pr: 78 },
      { name: "ai-diff-review", pr: 79 },
      { name: "ai-model-selector", pr: 80 },
      { name: "status-island", pr: 84 },
      { name: "morph-popover", pr: 84 },
      { name: "lightbox-grid", pr: 84 },
    ],
    improved: [
      {
        name: "apple-activity-card",
        pr: 82,
        note: "Vivid ring colors in light mode.",
      },
    ],
  },
  {
    date: "2026-10-14",
    added: [
      { name: "notification-stack", pr: 39 },
      { name: "detent-dial", pr: 40 },
      { name: "wheel-picker", pr: 41 },
      { name: "topo-background", pr: 46 },
      { name: "pull-cord", pr: 47 },
      { name: "liquid-gauge", pr: 50 },
      { name: "activity-terrain", pr: 51 },
      { name: "receipt-printer", pr: 52 },
      { name: "liquid-slider", pr: 53 },
      { name: "tear-button", pr: 55 },
      { name: "bell-button", pr: 56 },
      { name: "plucked-text", pr: 57 },
      { name: "drape-background", pr: 59 },
      { name: "dot-field", pr: 67 },
    ],
    improved: [
      {
        name: "card-flip",
        pr: 67,
        note: "Rebuilt as Flick Card: drag or flick it to spin, with thickness and light that follow the angle.",
      },
      {
        name: "card-stack",
        pr: 67,
        note: "Rebuilt as Throw Deck: throw the top card off and it tucks back under the pile.",
      },
      {
        name: "carousel-cards",
        pr: 67,
        note: "Rebuilt as Momentum Rail: drag with momentum and cover-flow depth from scroll.",
      },
      {
        name: "now-playing",
        pr: 67,
        note: "Rebuilt as Now Playing: a spinning disc you turn to scrub the track.",
      },
      {
        name: "bento-grid",
        pr: 67,
        note: "Rebuilt as Widget Grid: pick up, reorder and resize widgets by pointer or keyboard.",
      },
      {
        name: "dynamic-text",
        pr: 67,
        note: "Rebuilt as Morph Text: letters travel, fall and land between strings, with decode and cycle modes.",
      },
      {
        name: "glitch-text",
        pr: 67,
        note: "Rebuilt as Signal Text: flat text with sliced band glitches, on idle, hover or change.",
      },
      {
        name: "extruded-text",
        pr: 67,
        note: "Rebuilt as Extruded Text: 3D letters lit by the cursor that sink like keycaps.",
      },
      {
        name: "flow-field",
        pr: 67,
        note: "Rebuilt as Wind: monochrome streamlines that part around the cursor and swirl in its wake.",
      },
      {
        name: "toolbar",
        pr: 67,
        note: "Rebuilt as Tool Dock: a draggable editor dock with tooltips, shortcuts and tool flyouts.",
      },
      {
        name: "smooth-tab",
        pr: 67,
        note: "Rebuilt as Swipe Tabs: swipe the panel and the indicator follows your finger.",
      },
      {
        name: "morphic-navbar",
        pr: 67,
        note: "Rebuilt as Split Nav: the bar splits around the active link and you can scrub across it.",
      },
      {
        name: "profile-dropdown",
        pr: 67,
        note: "Rebuilt as Account Menu: the card morphs into its menu, with account switching and hold to sign out.",
      },
      {
        name: "action-search-bar",
        pr: 67,
        note: "Rebuilt as Command Palette: nested pages, fuzzy matching and instant keyboard use.",
      },
      {
        name: "avatar-picker",
        pr: 67,
        note: "Faces generated from your name, on a 3D coin you can flick or shuffle.",
      },
      {
        name: "currency-transfer",
        pr: 67,
        note: "Odometer amounts, a chip that carries the money across, and a progress arc.",
      },
      {
        name: "type-writer",
        pr: 67,
        note: "A caret that blinks only when idle, select-to-delete, and optional typos.",
      },
      {
        name: "apple-activity-card",
        pr: 67,
        note: "Numbers count up with the rings, and rings can go past 100%.",
      },
      {
        name: "notification-stack",
        pr: 67,
        note: "Released cards spring back or fly away with your finger's speed.",
      },
      {
        name: "topo-background",
        pr: 67,
        note: "Elevation labels on the contour lines.",
      },
      {
        name: "background-paths",
        pr: 48,
        note: "Rebuilt as one flowing ribbon of lines that part around the cursor.",
      },
      {
        name: "shape-hero",
        pr: 49,
        note: "Rebuilt around a pile of shapes you can drag and throw.",
      },
      {
        name: "ai-voice",
        pr: 60,
        note: "A scrolling waveform, and a take you review before sending.",
      },
      {
        name: "ai-prompt",
        pr: 61,
        note: "Attachment chips, slash commands, and Stop while it replies.",
      },
      {
        name: "ai-loading",
        pr: 62,
        note: "Agent steps with a live log, a step rail and timings.",
      },
      {
        name: "ai-text-loading",
        pr: 63,
        note: "A letter wave instead of a gradient shimmer.",
      },
      {
        name: "particle-button",
        pr: 25,
        note: "Calls your onClick and onSuccess, and keeps particles inside the button.",
      },
      {
        name: "gradient-button",
        pr: 27,
        note: "Correct light and dark themes, and renders its children and icon.",
      },
    ],
    library: [
      {
        note: "Every component now works right after shadcn add, without the docs site's styles.",
        prs: [32],
      },
      {
        note: "Fixed components whose main feature didn't work.",
        prs: [33],
      },
      {
        note: "Keyboard, focus and screen reader fixes, and reduced motion support, across the library.",
        prs: [34, 35, 36],
      },
    ],
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** "October 14, 2026", the release heading. */
export function formatReleaseDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The heading's anchor on the changelog page, e.g. "october-14-2026". */
export function releaseAnchor(date: string) {
  return formatReleaseDate(date)
    .toLowerCase()
    .replace(",", "")
    .replace(/ /g, "-");
}

export const CHANGELOG_URL = "/docs/changelog";

/**
 * Docs pages (not components) that changed in a release worth pointing at.
 * The sidebar tags each one Updated for as long as the release is recent.
 */
const PAGE_UPDATES: { url: string; date: string }[] = [
  { url: "/docs/agents", date: "2026-12-06" },
];

/** Whether the sidebar should tag this docs page Updated. */
export const isRecentlyUpdatedPage = (url: string) =>
  PAGE_UPDATES.some((page) => page.url === url && isRecent(page.date));

/** The release date for each component, keyed by registry name. */
export function getAddedDates(): Map<string, string> {
  const added = new Map<string, string>();
  for (const release of RELEASES) {
    for (const entry of release.added) {
      added.set(entry.name, release.date);
    }
  }
  return added;
}

const time = (date: string) => new Date(`${date}T00:00:00Z`).getTime();

/** Whether a release is recent enough for its components to read as new. */
export function isRecent(date: string) {
  const latest = RELEASES[0]?.date ?? date;
  return time(latest) - time(date) < NEW_FOR_DAYS * DAY_MS;
}

/**
 * The latest recent release that reworked each component, by registry name.
 * Library notes don't count, and New wins: a component still new isn't listed.
 */
export function getUpdatedDates(): Map<string, string> {
  const added = getAddedDates();
  const updated = new Map<string, string>();
  // Newest release first, so the first date seen for a name is its latest.
  for (const release of RELEASES) {
    if (!isRecent(release.date)) {
      continue;
    }
    for (const entry of release.improved) {
      const shipped = added.get(entry.name);
      const isNew = shipped ? isRecent(shipped) : false;
      if (!(isNew || updated.has(entry.name))) {
        updated.set(entry.name, release.date);
      }
    }
  }
  return updated;
}

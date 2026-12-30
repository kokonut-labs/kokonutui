"use client";

/**
 * @author: @kokonutui
 * @description: AI Composer
 * @version: 1.0.0
 * @date: 2026-12-06
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Menu } from "@base-ui/react/menu";
import {
  AtSign,
  Check,
  ChevronDown,
  FileCode2,
  FileText,
  Globe,
  ImageIcon,
  type LucideIcon,
  MessageSquare,
  Paperclip,
  Plus,
  X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type ComposerSourceKind = "file" | "doc" | "chat" | "web";

export interface ComposerSource {
  id: string;
  /** What follows @ in the message, e.g. "pricing-table.tsx". */
  label: string;
  kind: ComposerSourceKind;
  /** Second line in the @ menu, e.g. a folder or where the doc lives. */
  detail?: string;
  /** Rough size in tokens, added up in the context bar. */
  tokens?: number;
}

export interface ComposerModel {
  name: string;
  /** One line under the name in the menu. */
  description?: string;
  /** The maker's mark. Claude models get theirs without it. */
  icon?: ReactNode;
}

/** The same states as the AI SDK's `useChat().status`, so you can pass it on. */
export type ComposerStatus = "ready" | "submitted" | "streaming" | "error";

export interface ComposerMessage {
  text: string;
  model: string;
  /** The sources @-mentioned in the text, in the order they first appear. */
  sources: ComposerSource[];
  /** Files picked, dropped or pasted in. */
  files: File[];
}

export interface ComposerError {
  code: "max_files" | "max_file_size" | "accept";
  message: string;
}

interface AIComposerProps
  extends Omit<
    ComponentProps<"div">,
    | "children"
    | "onDragLeave"
    | "onDragOver"
    | "onDrop"
    | "defaultValue"
    | "onSubmit"
    | "onError"
  > {
  /** What @ can pull in: files, docs, past chats and pages. */
  sources?: ComposerSource[];
  models?: ComposerModel[];
  /** Name of the model picked at first. */
  defaultModel?: string;
  /** The message the composer opens with. Pass "" for an empty box. */
  defaultValue?: string;
  placeholder?: string;
  /**
   * Sends the message. Return a promise to keep the run going until it
   * settles; `signal` aborts on Stop. If it rejects, the message comes back
   * into the box. Without it (and without `status`), a short pretend run
   * plays.
   */
  onSubmit?: (
    message: ComposerMessage,
    options: { signal: AbortSignal }
  ) => unknown;
  /**
   * Drives the run from your chat instead of from `onSubmit`'s promise:
   * pass `useChat().status`. "submitted" and "streaming" show Stop, back to
   * "ready" finishes the run, and "error" puts the message back.
   */
  status?: ComposerStatus;
  /** Called on Stop (the key, or Esc) during a run. */
  onStop?: () => void;
  /** File types to take, as in an input's accept: "image/*,.pdf". */
  accept?: string;
  /** Most files one message can carry. */
  maxFiles?: number;
  /** Largest file, in bytes. */
  maxFileSize?: number;
  /** Called when a file is turned away; the bar also says why. */
  onError?: (error: ComposerError) => void;
  /**
   * The model's context budget in tokens. Past it, the bar says by how much
   * and Send waits until something is taken out.
   */
  tokenLimit?: number;
  className?: string;
}

const DEFAULT_SOURCES: ComposerSource[] = [
  {
    id: "pricing-table",
    label: "pricing-table.tsx",
    kind: "file",
    detail: "app/pricing",
    tokens: 2400,
  },
  {
    id: "checkout",
    label: "checkout.ts",
    kind: "file",
    detail: "lib/billing",
    tokens: 1800,
  },
  {
    id: "launch-plan",
    label: "Q4 launch plan",
    kind: "doc",
    detail: "Doc · edited 2h ago",
    tokens: 5200,
  },
  {
    id: "brand-voice",
    label: "Brand voice",
    kind: "doc",
    detail: "Doc · Marketing",
    tokens: 1300,
  },
  {
    id: "pricing-sync",
    label: "Pricing sync",
    kind: "chat",
    detail: "Chat · Dec 2",
    tokens: 3100,
  },
  {
    id: "stripe-pricing",
    label: "stripe.com/pricing",
    kind: "web",
    detail: "Web page",
    tokens: 2800,
  },
];

const DEFAULT_MODELS: ComposerModel[] = [
  { name: "Claude Opus 5.6", description: "Most capable, for complex work" },
  {
    name: "Claude Sonnet 5.6",
    description: "Fast and smart for everyday work",
  },
  { name: "Claude Haiku 5.5", description: "Fastest, for quick answers" },
];

const DEFAULT_VALUE =
  "Rework @pricing-table.tsx so the tiers match @Q4 launch plan, and keep the tone of @Brand voice.";

const KIND_ICONS: Record<ComposerSourceKind | "upload" | "image", LucideIcon> =
  {
    file: FileCode2,
    doc: FileText,
    chat: MessageSquare,
    web: Globe,
    upload: Paperclip,
    image: ImageIcon,
  };

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** How long the run spends on each piece of context in the demo. */
const READ_MS = 650;
const DEMO_WRITE_MS = 1500;
/** How long "Done" stays before the bar is free for the next message. */
const END_MS = 1800;
const MENU_LIMIT = 6;
const IMAGE_TOKENS = 1600;
const NOTICE_MS = 2800;
/** How long the on-screen key stays down after Enter on the keyboard. */
const KEY_PRESS_MS = 140;
const MB = 1024 * 1024;

/** "@" and what has been typed after it, right before the caret. */
const MENTION_QUERY = /(?:^|\s)@([^\s@]*)$/;
const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;
const ENDS_IN_SPACE = /\s$/;
const CLAUDE_PREFIX = /^Claude /;

const CLAUDE_ICON = (
  <svg
    aria-hidden="true"
    fill="#D57156"
    height="1em"
    style={{ flex: "none", lineHeight: "1" }}
    viewBox="0 0 256 257"
    width="1em"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z" />
  </svg>
);

/** 4x4 Bayer matrix: thresholds for an ordered dither. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A CSS mask of square pixels, so a flat fill reads as a dither. */
function pixelMask(density: number, cell: number): CSSProperties {
  const on = Math.round(density * 16);
  let rects = "";
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if (BAYER[y * 4 + x] < on) {
        rects += `<rect x='${x}' y='${y}' width='1' height='1'/>`;
      }
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='4' height='4' shape-rendering='crispEdges'>${rects}</svg>`;
  const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const size = `${4 * cell}px ${4 * cell}px`;
  return {
    maskImage: image,
    WebkitMaskImage: image,
    maskSize: size,
    WebkitMaskSize: size,
  };
}

const READ_DITHER = pixelMask(0.5, 2);

interface Token {
  source: ComposerSource;
  start: number;
  end: number;
}

/** One piece of context in the bar: a mention or a file. */
interface ContextItem {
  key: string;
  label: string;
  icon: LucideIcon;
  tokens: number;
  sourceId?: string;
  uploadId?: string;
  /** For dropped images: shown as a thumbnail instead of an icon. */
  image?: File;
}

interface Upload {
  id: string;
  file: File;
}

type RunPhase = "reading" | "writing" | "done" | "stopped";

interface Notice {
  id: number;
  text: string;
  tone: "error" | "muted";
}

interface Run {
  items: ContextItem[];
  phase: RunPhase;
  /** How many items the run has read so far. */
  read: number;
  /** Milliseconds from send to done. */
  took?: number;
}

const formatTokens = (tokens: number) =>
  tokens < 1000 ? `${tokens}` : `${(tokens / 1000).toFixed(1)}k`;

/** Matches every @label, longest label first so "@Q4 launch plan" wins. */
function mentionPattern(sources: ComposerSource[]) {
  if (sources.length === 0) {
    return null;
  }
  const labels = sources
    .map((s) => s.label)
    .sort((a, b) => b.length - a.length)
    .map((label) => label.replace(REGEX_SPECIALS, "\\$&"));
  return new RegExp(`@(${labels.join("|")})(?![\\w-])`, "g");
}

function findTokens(
  value: string,
  pattern: RegExp | null,
  byLabel: Map<string, ComposerSource>
): Token[] {
  if (!pattern) {
    return [];
  }
  const tokens: Token[] = [];
  for (const match of value.matchAll(pattern)) {
    const source = byLabel.get(match[1]);
    if (source && match.index !== undefined) {
      tokens.push({
        source,
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }
  return tokens;
}

/** Each source mentioned, once, in the order it first appears. */
function uniqueSources(tokens: Token[]) {
  const mentioned: ComposerSource[] = [];
  for (const token of tokens) {
    if (!mentioned.includes(token.source)) {
      mentioned.push(token.source);
    }
  }
  return mentioned;
}

/** The context bar: the sources mentioned, then the files. */
const contextItems = (
  mentioned: ComposerSource[],
  uploads: Upload[]
): ContextItem[] => [
  ...mentioned.map((source) => ({
    key: source.id,
    label: source.label,
    icon: KIND_ICONS[source.kind],
    tokens: source.tokens ?? 0,
    sourceId: source.id,
  })),
  ...uploads.map(({ id, file }) => {
    const isImage = file.type.startsWith("image/");
    return {
      key: id,
      label: file.name,
      icon: isImage ? KIND_ICONS.image : KIND_ICONS.upload,
      tokens: isImage ? IMAGE_TOKENS : Math.ceil(file.size / 4),
      uploadId: id,
      image: isImage ? file : undefined,
    };
  }),
];

/** The @ menu's rows for what has been typed after @. */
function menuOptions(sources: ComposerSource[], query: string | null) {
  if (query === null) {
    return [];
  }
  const lowered = query.toLowerCase();
  return sources
    .filter(
      (s) =>
        s.label.toLowerCase().includes(lowered) ||
        s.detail?.toLowerCase().includes(lowered)
    )
    .slice(0, MENU_LIMIT);
}

const waitFor = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const id = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        resolve();
      },
      { once: true }
    );
  });

/**
 * The message as the user sees it: mentions drawn as tinted tokens. It sits
 * under a textarea with see-through text, sized by the same text, so the
 * box grows with what is written without measuring anything.
 */
function MessageBackdrop({
  value,
  tokens,
  highlighted,
}: {
  value: string;
  tokens: Token[];
  highlighted: string | null;
}) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const token of tokens) {
    if (token.start > at) {
      parts.push(value.slice(at, token.start));
    }
    const active = highlighted === token.source.id;
    parts.push(
      <mark
        className={cn(
          // A box-shadow pads the token without moving the text, so it
          // stays lined up with the caret in the textarea above it.
          "rounded-[4px] bg-violet-500/[0.12] text-violet-700 shadow-[0_0_0_2px_rgb(139_92_246/0.12)] [box-decoration-break:clone]",
          "dark:bg-violet-400/15 dark:text-violet-300 dark:shadow-[0_0_0_2px_rgb(167_139_250/0.15)]",
          "transition-[background-color,box-shadow] duration-150",
          active &&
            "bg-violet-500/25 shadow-[0_0_0_2px_rgb(139_92_246/0.25)] dark:bg-violet-400/30 dark:shadow-[0_0_0_2px_rgb(167_139_250/0.3)]"
        )}
        key={`${token.start}-${token.source.id}`}
      >
        {value.slice(token.start, token.end)}
      </mark>
    );
    at = token.end;
  }
  parts.push(value.slice(at));
  return (
    <>
      {parts}
      {/* Keeps a trailing new line one line tall. */}
      {"​"}
    </>
  );
}

function MatchedLabel({ label, query }: { label: string; query: string }) {
  const start = query ? label.toLowerCase().indexOf(query) : -1;
  if (start < 0) {
    return <>{label}</>;
  }
  const end = start + query.length;
  return (
    <>
      {label.slice(0, start)}
      <span className="font-medium text-black dark:text-white">
        {label.slice(start, end)}
      </span>
      {label.slice(end)}
    </>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-black/5 px-1 font-sans text-[10px] text-black/60 dark:bg-white/10 dark:text-white/60">
      {children}
    </kbd>
  );
}

function MentionMenu({
  id,
  options,
  query,
  activeIndex,
  mentioned,
  onHover,
  onPick,
}: {
  id: string;
  options: ComposerSource[];
  query: string;
  activeIndex: number;
  mentioned: Set<string>;
  onHover: (index: number) => void;
  onPick: (source: ComposerSource) => void;
}) {
  // Opened by typing, so it only fades: nothing travels between the
  // keystroke and the list.
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="absolute inset-x-0 bottom-full z-10 mb-2 rounded-2xl bg-white p-1 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.18)] ring-1 ring-black/10 dark:bg-zinc-900 dark:ring-white/10"
      exit={{ opacity: 0, transition: { duration: 0.08 } }}
      initial={{ opacity: 0 }}
      transition={{ duration: 0.12, ease: EASE_OUT }}
    >
      <p className="px-2.5 pt-1.5 pb-1 text-[11px] text-black/60 dark:text-white/60">
        Add context
      </p>
      <div aria-label="Context" id={id} role="listbox">
        {options.map((source, i) => {
          const Icon = KIND_ICONS[source.kind];
          const active = i === activeIndex;
          const added = mentioned.has(source.id);
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: options are driven from the textarea with the arrow keys
            <div
              aria-selected={active}
              className={cn(
                "flex h-10 cursor-pointer items-center gap-2.5 rounded-xl px-2.5",
                active && "bg-black/[0.04] dark:bg-white/[0.07]"
              )}
              id={`${id}-${source.id}`}
              key={source.id}
              onClick={() => onPick(source)}
              onMouseDown={(e) => e.preventDefault()}
              onPointerMove={() => onHover(i)}
              role="option"
              tabIndex={-1}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  "size-4 shrink-0",
                  active
                    ? "text-violet-600 dark:text-violet-400"
                    : "text-black/60 dark:text-white/60"
                )}
              />
              <span className="shrink-0 text-black/80 text-sm dark:text-white/85">
                <MatchedLabel label={source.label} query={query} />
              </span>
              {source.detail && (
                <span
                  className="min-w-0 flex-1 truncate text-black/60 text-xs dark:text-white/60"
                  title={source.detail}
                >
                  {source.detail}
                </span>
              )}
              <span className="ml-auto flex shrink-0 items-center gap-1 text-[11px] text-black/60 tabular-nums dark:text-white/60">
                {added ? (
                  <>
                    <Check aria-hidden="true" className="size-3" />
                    Added
                  </>
                ) : (
                  source.tokens !== undefined && formatTokens(source.tokens)
                )}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-1 hidden items-center gap-3 border-black/5 border-t px-2.5 pt-1.5 pb-1 text-[11px] text-black/60 sm:flex dark:border-white/5 dark:text-white/60">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          to move
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd>
          to add
        </span>
        <span className="flex items-center gap-1">
          <Kbd>esc</Kbd>
          to close
        </span>
      </div>
    </motion.div>
  );
}

/** One slot that crossfades between the item's icon and a check once read. */
function ItemIcon({
  icon: Icon,
  image,
  read,
}: {
  icon: LucideIcon;
  image?: File;
  read: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  // Object URLs are made after mount and revoked on unmount, so a removed
  // chip doesn't keep its image in memory.
  useEffect(() => {
    if (!image) {
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  let face: ReactNode = <Icon aria-hidden="true" className="size-3.5" />;
  if (read) {
    face = <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />;
  } else if (preview) {
    face = (
      // biome-ignore lint/performance/noImgElement: object URL preview, nothing to optimise
      // biome-ignore lint/a11y/noNoninteractiveElementInteractions: onError is not an interaction
      <img
        alt=""
        className="size-4 rounded-[4px] object-cover ring-1 ring-black/10 dark:ring-white/15"
        height={16}
        // Some photos can't be drawn here, such as HEIC in Chrome.
        onError={() => setPreview(null)}
        src={preview}
        width={16}
      />
    );
  }
  return (
    <span className="relative inline-grid size-4 shrink-0 place-items-center text-violet-600 dark:text-violet-400">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, filter: "blur(0px)" }}
          className="col-start-1 row-start-1 flex items-center justify-center"
          exit={{ opacity: 0, filter: "blur(2px)" }}
          initial={{ opacity: 0, filter: "blur(2px)" }}
          key={read ? "read" : "icon"}
          transition={{ duration: 0.15, ease: EASE_OUT }}
        >
          {face}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function ContextChip({
  item,
  reading,
  read,
  onFind,
  onRemove,
  onHover,
}: {
  item: ContextItem;
  reading: boolean;
  read: boolean;
  onFind?: () => void;
  onRemove?: () => void;
  onHover: (hovering: boolean) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  // Keeps the item being read in view when the bar holds more than fits.
  useEffect(() => {
    const el = ref.current;
    const bar = el?.parentElement;
    if (reading && el && bar) {
      bar.scrollTo({ left: el.offsetLeft - 4, behavior: "smooth" });
    }
  }, [reading]);

  return (
    <motion.li
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      className="relative flex h-7 shrink-0 items-center overflow-hidden rounded-lg bg-white text-xs ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:ring-white/10"
      exit={{
        opacity: 0,
        filter: "blur(2px)",
        transition: { duration: 0.12, ease: EASE_OUT },
      }}
      initial={{ opacity: 0, filter: "blur(2px)", y: 3 }}
      layout="position"
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      ref={ref}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    >
      {/* While this item is being read, a dithered fill sweeps across it. */}
      {reading && (
        <motion.span
          animate={{ scaleX: 1 }}
          aria-hidden="true"
          className="absolute inset-0 origin-left bg-violet-500/40 dark:bg-violet-400/40"
          initial={{ scaleX: 0 }}
          style={READ_DITHER}
          transition={{ duration: READ_MS / 1000, ease: "linear" }}
        />
      )}
      <button
        aria-label={onFind ? `Find ${item.label} in the message` : undefined}
        className={cn(
          "relative flex h-full items-center gap-1.5 pl-2 text-black/75 outline-hidden dark:text-white/80",
          "focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-inset",
          onRemove ? "pr-0.5" : "pr-2.5",
          !onFind && "cursor-default"
        )}
        disabled={!onFind}
        onClick={onFind}
        tabIndex={onFind ? 0 : -1}
        type="button"
      >
        <ItemIcon icon={item.icon} image={item.image} read={read} />
        <span className="max-w-36 truncate" title={item.label}>
          {item.label}
        </span>
      </button>
      {onRemove && (
        <button
          aria-label={`Remove ${item.label}`}
          className="relative mr-0.5 flex size-6 items-center justify-center rounded-md text-black/55 outline-hidden transition-colors duration-150 after:absolute after:-inset-1 after:content-[''] hover:bg-black/5 hover:text-black focus-visible:ring-2 focus-visible:ring-violet-500/50 dark:text-white/55 dark:hover:bg-white/10 dark:hover:text-white"
          onClick={onRemove}
          type="button"
        >
          <X aria-hidden="true" className="size-3" />
        </button>
      )}
    </motion.li>
  );
}

/** Seconds since the run started, ticking while it writes. */
function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, []);
  return <span aria-hidden="true">{((now - since) / 1000).toFixed(1)}s</span>;
}

function RunStatus({ run, startedAt }: { run: Run; startedAt: number }) {
  if (run.phase === "reading") {
    return (
      <>
        Reading {Math.min(run.read + 1, run.items.length)} of {run.items.length}
      </>
    );
  }
  if (run.phase === "writing") {
    return (
      <>
        Writing<span aria-hidden="true">&nbsp;·&nbsp;</span>
        <Elapsed since={startedAt} />
      </>
    );
  }
  if (run.phase === "stopped") {
    return <>Stopped</>;
  }
  return (
    <span className="flex items-center gap-1 text-black/70 dark:text-white/75">
      <Check aria-hidden="true" className="size-3" strokeWidth={2.5} />
      Done in {((run.took ?? 0) / 1000).toFixed(1)}s
    </span>
  );
}

type KeyFace = "send" | "newline" | "stop";

const KEY_FACES: { face: KeyFace; label: string; key: string }[] = [
  { face: "send", label: "Send", key: "↵" },
  { face: "stop", label: "Stop", key: "esc" },
  { face: "newline", label: "New line", key: "⇧↵" },
];

/**
 * Send, drawn as the key that sends: Send ↵. It turns into Stop esc while
 * a run goes, reads "New line ⇧↵" while Shift is held, and goes down when
 * Enter is pressed on the keyboard, so the two keys feel like one.
 */
function SendKey({
  face,
  enabled,
  pressed,
  onClick,
}: {
  face: KeyFace;
  enabled: boolean;
  pressed: boolean;
  onClick: () => void;
}) {
  const current = KEY_FACES.find((f) => f.face === face) ?? KEY_FACES[0];
  const faceRefs = useRef(new Map<KeyFace, HTMLSpanElement>());
  const [widths, setWidths] = useState<Partial<Record<KeyFace, number>>>({});
  // Each face is measured as it renders (and again if the font changes it),
  // so the key eases to the width of the words it shows.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      const next: Partial<Record<KeyFace, number>> = {};
      for (const [f, el] of faceRefs.current) {
        next[f] = el.offsetWidth;
      }
      setWidths(next);
    });
    for (const el of faceRefs.current.values()) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);
  const width = widths[current.face];

  return (
    <button
      aria-keyshortcuts={face === "stop" ? "Escape" : "Enter"}
      aria-label={face === "stop" ? "Stop" : "Send message"}
      className={cn(
        "relative h-8 shrink-0 rounded-full pr-1 pl-3 font-medium text-xs outline-hidden [@media(pointer:coarse)]:px-3.5",
        "focus-visible:ring-2 focus-visible:ring-violet-500/50",
        "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
        enabled
          ? "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] hover:bg-zinc-800 active:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:hover:bg-zinc-200"
          : "bg-black/5 text-black/35 dark:bg-white/10 dark:text-white/35",
        enabled &&
          pressed &&
          "bg-zinc-700 hover:bg-zinc-700 dark:bg-zinc-300 dark:hover:bg-zinc-300"
      )}
      disabled={!enabled}
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      type="button"
    >
      {/* Every face sits in one grid cell, so the key keeps one width and
          nothing next to it moves when it changes. */}
      <span
        className={cn(
          "grid items-center overflow-hidden transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          // Until the faces are measured, the widest one sizes the key.
          width && "grid-cols-[minmax(0,1fr)]"
        )}
        style={width ? { width } : undefined}
      >
        {KEY_FACES.map(({ face: f, label, key }) => (
          <span
            aria-hidden="true"
            className={cn(
              "col-start-1 row-start-1 flex w-max items-center gap-2 justify-self-start",
              "transition-[opacity,filter] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
              f === current.face ? "opacity-100" : "opacity-0 blur-[2px]"
            )}
            key={f}
            ref={(el) => {
              if (el) {
                faceRefs.current.set(f, el);
              } else {
                faceRefs.current.delete(f);
              }
            }}
          >
            {label}
            <kbd
              className={cn(
                "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-sans text-[11px] [@media(pointer:coarse)]:hidden",
                enabled
                  ? "bg-white/15 text-white/80 dark:bg-black/10 dark:text-zinc-900/70"
                  : "bg-black/5 dark:bg-white/10"
              )}
            >
              {key}
            </kbd>
          </span>
        ))}
      </span>
    </button>
  );
}

const ghostIcon = cn(
  "flex size-8 shrink-0 items-center justify-center rounded-full text-black/55 dark:text-white/55",
  "hover:bg-black/5 hover:text-black dark:hover:bg-white/10 dark:hover:text-white",
  "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
  "outline-hidden focus-visible:ring-2 focus-visible:ring-violet-500/50"
);

const iconOf = (model: ComposerModel) =>
  model.icon ?? (CLAUDE_PREFIX.test(model.name) ? CLAUDE_ICON : null);

function ModelMenu({
  models,
  selected,
  onSelect,
}: {
  models: ComposerModel[];
  selected: string;
  onSelect: (model: string) => void;
}) {
  const current = models.find((model) => model.name === selected);
  const icon = current && iconOf(current);
  const hasIcons = models.some(iconOf);
  return (
    // Base UI's menu, styled here, so it looks and behaves the same whichever
    // primitives the host's shadcn setup uses.
    <Menu.Root>
      <Menu.Trigger
        className={cn(
          "group flex h-8 min-w-0 items-center gap-1.5 rounded-full pr-2 pl-2.5 text-black/70 text-xs dark:text-white/70",
          "hover:bg-black/5 hover:text-black data-popup-open:bg-black/5 data-popup-open:text-black",
          "dark:data-popup-open:bg-white/10 dark:data-popup-open:text-white dark:hover:bg-white/10 dark:hover:text-white",
          "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
          "outline-hidden focus-visible:ring-2 focus-visible:ring-violet-500/50"
        )}
      >
        {icon ? (
          <span className="flex items-center [&_svg]:size-3.5">{icon}</span>
        ) : null}
        <span className="relative inline-grid min-w-0">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className="col-start-1 row-start-1 truncate font-medium"
              exit={{ opacity: 0, filter: "blur(2px)" }}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              key={selected}
              transition={{ duration: 0.15, ease: EASE_OUT }}
            >
              {selected.replace(CLAUDE_PREFIX, "")}
            </motion.span>
          </AnimatePresence>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-3 shrink-0 opacity-50 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-popup-open:rotate-180"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align="start"
          className="z-50"
          side="top"
          sideOffset={8}
        >
          <Menu.Popup
            className={cn(
              "w-64 origin-(--transform-origin) overflow-hidden rounded-2xl border border-black/10 bg-white p-1 text-zinc-950 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.18)] outline-none",
              "dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-50",
              // Grows out of its trigger.
              "transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-95 data-starting-style:scale-95 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
            )}
          >
            <Menu.RadioGroup
              onValueChange={(name: string) => onSelect(name)}
              value={selected}
            >
              <Menu.GroupLabel className="px-2 pt-1.5 pb-1 text-[11px] text-black/60 dark:text-white/60">
                Model
              </Menu.GroupLabel>
              {models.map((model) => (
                <Menu.RadioItem
                  className="relative flex cursor-default select-none items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm outline-none transition-colors data-highlighted:bg-zinc-100 data-highlighted:text-zinc-900 dark:data-highlighted:bg-zinc-800 dark:data-highlighted:text-zinc-50"
                  closeOnClick
                  key={model.name}
                  value={model.name}
                >
                  {hasIcons ? (
                    <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
                      {iconOf(model)}
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className="block text-black text-xs dark:text-white">
                      {model.name}
                    </span>
                    {model.description && (
                      <span
                        className="block truncate text-[11px] text-black/60 dark:text-white/60"
                        title={model.description}
                      >
                        {model.description}
                      </span>
                    )}
                  </span>
                  <Check
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 shrink-0 text-black dark:text-white",
                      model.name !== selected && "invisible"
                    )}
                  />
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function BarStatus({
  notice,
  run,
  over,
  totalTokens,
  startedAt,
}: {
  notice: Notice | null;
  run: Run | null;
  over: number;
  totalTokens: number;
  startedAt: number;
}) {
  if (notice) {
    return (
      <span
        className={cn(
          "max-w-56 truncate",
          notice.tone === "error" && "text-rose-600 dark:text-rose-400"
        )}
        title={notice.text}
      >
        {notice.text}
      </span>
    );
  }
  if (run) {
    return <RunStatus run={run} startedAt={startedAt} />;
  }
  if (over > 0) {
    return (
      <span className="text-rose-600 dark:text-rose-400">
        {formatTokens(over)} over the limit
      </span>
    );
  }
  return totalTokens > 0 ? <>{formatTokens(totalTokens)} tokens</> : null;
}

/** Everything the model will read with this message, and the run reading it. */
function ContextBar({
  run,
  items,
  startedAt,
  onFind,
  onHover,
  onRemoveSource,
  onRemoveUpload,
  totalTokens,
  tokenLimit,
  notice,
}: {
  run: Run | null;
  items: ContextItem[];
  startedAt: number;
  /** Sources, files and the message itself. */
  totalTokens: number;
  tokenLimit?: number;
  notice: Notice | null;
  onFind: (sourceId: string) => void;
  onHover: (sourceId: string | null) => void;
  onRemoveSource: (sourceId: string) => void;
  onRemoveUpload: (uploadId: string) => void;
}) {
  const over =
    tokenLimit !== undefined && totalTokens > tokenLimit
      ? totalTokens - tokenLimit
      : 0;
  let statusKey = "draft";
  if (notice) {
    statusKey = `notice-${notice.id}`;
  } else if (run) {
    statusKey = run.phase;
  } else if (over > 0) {
    statusKey = "over";
  }
  // The bar shows the run while there is one, else what the draft holds.
  const barItems = run ? run.items : items;
  const listRef = useRef<HTMLUListElement>(null);
  const countRef = useRef(items.length);
  // A chip added past the edge scrolls into view, so adding is never blind.
  useEffect(() => {
    const grew = items.length > countRef.current;
    countRef.current = items.length;
    if (grew && listRef.current) {
      listRef.current.scrollTo({
        left: listRef.current.scrollWidth,
        behavior: "smooth",
      });
    }
  }, [items.length]);
  let barMode: "hint" | "items" | "status" = "hint";
  if (barItems.length > 0) {
    barMode = "items";
  } else if (run) {
    barMode = "status";
  }

  return (
    <div className="flex h-10 items-center gap-2 pr-3 pl-1">
      <div className="relative h-full min-w-0 flex-1">
        <AnimatePresence initial={false} mode="popLayout">
          {barMode === "hint" && (
            <motion.p
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className="flex h-full items-center gap-1.5 pl-2 text-black/60 text-xs dark:text-white/60"
              exit={{ opacity: 0, filter: "blur(2px)" }}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              key="hint"
              transition={{ duration: 0.15, ease: EASE_OUT }}
            >
              <AtSign aria-hidden="true" className="size-3.5" />
              <span className="truncate">
                Type @ to add files, docs and chats
              </span>
            </motion.p>
          )}
          {barMode === "items" && (
            <motion.ul
              animate={{ opacity: 1 }}
              aria-label={run ? "Context being read" : "Context"}
              className="flex h-full items-center gap-1 overflow-x-auto pr-4 [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              initial={{ opacity: 0 }}
              key={run ? "run" : "draft"}
              ref={listRef}
              transition={{ duration: 0.15, ease: EASE_OUT }}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {barItems.map((item, i) => {
                  const { sourceId, uploadId } = item;
                  let onRemove: (() => void) | undefined;
                  if (!run && sourceId) {
                    onRemove = () => onRemoveSource(sourceId);
                  } else if (!run && uploadId) {
                    onRemove = () => onRemoveUpload(uploadId);
                  }
                  return (
                    <ContextChip
                      item={item}
                      key={item.key}
                      onFind={
                        !run && sourceId ? () => onFind(sourceId) : undefined
                      }
                      onHover={(on) =>
                        onHover(on && !run ? (sourceId ?? null) : null)
                      }
                      onRemove={onRemove}
                      read={run !== null && i < run.read}
                      reading={run?.phase === "reading" && i === run.read}
                    />
                  );
                })}
              </AnimatePresence>
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
      <div
        aria-live="polite"
        className="relative shrink-0 text-[11px] text-black/60 tabular-nums dark:text-white/60"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className="flex items-center"
            exit={{ opacity: 0, filter: "blur(2px)" }}
            initial={{ opacity: 0, filter: "blur(2px)" }}
            key={statusKey}
            transition={{ duration: 0.15, ease: EASE_OUT }}
          >
            <BarStatus
              notice={notice}
              over={over}
              run={run}
              startedAt={startedAt}
              totalTokens={totalTokens}
            />
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

const hasFiles = (e: DragEvent) =>
  Array.from(e.dataTransfer.types).includes("Files");

/** The same test as an input's accept attribute. */
function matchesAccept(file: File, accept?: string) {
  if (!accept) {
    return true;
  }
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.split(",").some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (rule.startsWith(".")) {
      return name.endsWith(rule);
    }
    if (rule.endsWith("/*")) {
      return type.startsWith(rule.slice(0, -1));
    }
    return rule !== "" && type === rule;
  });
}

const sizeLimit = (bytes: number) =>
  bytes < MB
    ? `${Math.round(bytes / 1024)} KB`
    : `${Number((bytes / MB).toFixed(1))} MB`;

/** Why a file can't come in, or null when it can. */
function fileProblem(
  file: File,
  count: number,
  limits: { accept?: string; maxFiles: number; maxFileSize: number }
): ComposerError | null {
  if (!matchesAccept(file, limits.accept)) {
    return {
      code: "accept",
      message: `${file.name} isn't a file type this takes`,
    };
  }
  if (file.size > limits.maxFileSize) {
    return {
      code: "max_file_size",
      message: `${file.name} is over ${sizeLimit(limits.maxFileSize)}`,
    };
  }
  if (count >= limits.maxFiles) {
    return {
      code: "max_files",
      message: `Up to ${limits.maxFiles} ${limits.maxFiles === 1 ? "file" : "files"} a message`,
    };
  }
  return null;
}

/** Files in the message, with the limits checked as they come in. */
function useFileIntake({
  accept,
  maxFiles,
  maxFileSize,
  onError,
  notify,
}: {
  accept?: string;
  maxFiles: number;
  maxFileSize: number;
  onError?: (error: ComposerError) => void;
  notify: (text: string, tone: Notice["tone"]) => void;
}) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const nextIdRef = useRef(0);

  const addFiles = (files: FileList | File[]) => {
    const taken: Upload[] = [];
    let error: ComposerError | null = null;
    for (const file of Array.from(files)) {
      const problem = fileProblem(file, uploads.length + taken.length, {
        accept,
        maxFiles,
        maxFileSize,
      });
      if (problem) {
        error = problem;
        continue;
      }
      nextIdRef.current += 1;
      taken.push({ id: `upload-${nextIdRef.current}`, file });
    }
    if (taken.length > 0) {
      setUploads((current) => [...current, ...taken]);
    }
    if (error) {
      onError?.(error);
      notify(error.message, "error");
    }
  };

  return { uploads, setUploads, addFiles };
}

/** The mention the caret would cut into, for whole-token deletes. */
const tokenAtCaret = (tokens: Token[], at: number, key: string) =>
  tokens.find((t) =>
    key === "Backspace"
      ? at > t.start && at <= t.end
      : at >= t.start && at < t.end
  );

/** The message with every mention of one source taken out. */
function withoutSource(value: string, tokens: Token[], id: string) {
  let next = value;
  let first = value.length;
  for (const token of [...tokens].reverse()) {
    if (token.source.id !== id) {
      continue;
    }
    const end = next[token.end] === " " ? token.end + 1 : token.end;
    next = next.slice(0, token.start) + next.slice(end);
    first = token.start;
  }
  return { next, caret: Math.min(first, next.length) };
}

const FAILED = "Didn't go through. Press ↵ to try again";
/** For when the box already holds the next message. */
const FAILED_BUSY = "Your last message didn't go through";

export default function AIComposer({
  sources = DEFAULT_SOURCES,
  models = DEFAULT_MODELS,
  defaultModel = "Claude Opus 5.6",
  defaultValue = DEFAULT_VALUE,
  placeholder = "Ask anything. Type @ to add context",
  onSubmit,
  status,
  onStop,
  accept,
  maxFiles = 8,
  maxFileSize = 20 * MB,
  onError,
  tokenLimit,
  className,
  ...props
}: AIComposerProps) {
  const [value, setValue] = useState(defaultValue);
  const [caret, setCaret] = useState<number | null>(null);
  const [menuIndex, setMenuIndex] = useState(0);
  const [menuDismissed, setMenuDismissed] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [keyDown, setKeyDown] = useState(false);
  const [model, setModel] = useState(() =>
    models.some((m) => m.name === defaultModel)
      ? defaultModel
      : (models[0]?.name ?? defaultModel)
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const startedAtRef = useRef(0);
  const noticeIdRef = useRef(0);
  // Where to put the caret after the next render, once React has written
  // the new value into the textarea.
  const pendingCaretRef = useRef<number | null>(null);
  // The last message sent, for ↑ in an empty box and to put back on error.
  const lastSentRef = useRef<{ text: string; uploads: Upload[] } | null>(null);
  const menuId = useId();
  const textareaId = useId();

  const notify = (text: string, tone: Notice["tone"]) => {
    noticeIdRef.current += 1;
    setNotice({ id: noticeIdRef.current, text, tone });
  };
  const { uploads, setUploads, addFiles } = useFileIntake({
    accept,
    maxFiles,
    maxFileSize,
    onError,
    notify,
  });

  const byLabel = new Map(sources.map((s) => [s.label, s]));
  const tokens = findTokens(value, mentionPattern(sources), byLabel);
  const mentioned = uniqueSources(tokens);
  const items = contextItems(mentioned, uploads);
  // The message counts too, at a rough four characters a token.
  const totalTokens =
    items.reduce((sum, item) => sum + item.tokens, 0) +
    Math.ceil(value.trim().length / 4);
  const overLimit = tokenLimit !== undefined && totalTokens > tokenLimit;

  const query =
    caret === null
      ? null
      : (MENTION_QUERY.exec(value.slice(0, caret))?.[1] ?? null);
  const lowered = query?.toLowerCase() ?? "";
  const options = menuOptions(sources, query);
  const menuOpen = options.length > 0 && !menuDismissed;
  const activeIndex = Math.min(menuIndex, options.length - 1);
  // With `status`, your chat says when a run goes; without, the promise.
  const busy = status
    ? status === "submitted" || status === "streaming"
    : pending;
  const canSend =
    (value.trim().length > 0 || uploads.length > 0) && !busy && !overLimit;

  useLayoutEffect(() => {
    const next = pendingCaretRef.current;
    const el = textareaRef.current;
    if (next === null || !el) {
      return;
    }
    pendingCaretRef.current = null;
    el.setSelectionRange(next, next);
    setCaret(next);
  });

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const id = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(id);
  }, [notice]);

  // Steps the run through its context, one item at a time.
  useEffect(() => {
    if (!run) {
      return;
    }
    if (run.phase === "reading") {
      if (run.read >= run.items.length) {
        setRun({ ...run, phase: "writing" });
        return;
      }
      const id = setTimeout(
        () =>
          setRun((r) =>
            r && r.phase === "reading" ? { ...r, read: r.read + 1 } : r
          ),
        READ_MS
      );
      return () => clearTimeout(id);
    }
    if (run.phase === "done" || run.phase === "stopped") {
      const id = setTimeout(() => setRun(null), END_MS);
      return () => clearTimeout(id);
    }
  }, [run]);

  const finish = () => {
    const took = performance.now() - startedAtRef.current;
    setRun((r) =>
      r && (r.phase === "reading" || r.phase === "writing")
        ? { ...r, phase: "done", read: r.items.length, took }
        : r
    );
  };

  const boxRef = useRef({ value, uploads });
  useEffect(() => {
    boxRef.current = { value, uploads };
  });

  /**
   * A send that didn't go through: the message comes back to the box, unless
   * the next one is already being typed there.
   */
  const fail = () => {
    setRun(null);
    const last = lastSentRef.current;
    const box = boxRef.current;
    if (box.value !== "" || box.uploads.length > 0) {
      notify(FAILED_BUSY, "error");
      return;
    }
    if (last) {
      setValue(last.text);
      setUploads(last.uploads);
      pendingCaretRef.current = last.text.length;
    }
    notify(FAILED, "error");
  };

  // Following `status`: back to ready ends the run, error puts it back.
  const wasBusyRef = useRef(busy);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reacts to status changes only
  useEffect(() => {
    const wasBusy = wasBusyRef.current;
    wasBusyRef.current = busy;
    if (!(status && wasBusy) || busy) {
      return;
    }
    if (status === "error") {
      fail();
    } else {
      finish();
    }
  }, [busy, status]);

  const edit = (next: string, nextCaret: number) => {
    setValue(next);
    setMenuDismissed(false);
    setMenuIndex(0);
    pendingCaretRef.current = nextCaret;
  };

  const pick = (source: ComposerSource) => {
    if (caret === null || query === null) {
      return;
    }
    const start = caret - query.length - 1;
    const after = value.slice(caret);
    const spaced = after.startsWith(" ");
    const insert = `@${source.label}${spaced ? "" : " "}`;
    edit(
      value.slice(0, start) + insert + after,
      start + insert.length + (spaced ? 1 : 0)
    );
    textareaRef.current?.focus();
  };

  const removeSource = (id: string) => {
    const { next, caret: at } = withoutSource(value, tokens, id);
    edit(next, at);
    textareaRef.current?.focus();
  };

  /** Selects the first mention of a source, so its chip leads to its words. */
  const findSource = (id: string) => {
    const token = tokens.find((t) => t.source.id === id);
    const el = textareaRef.current;
    if (!(token && el)) {
      return;
    }
    el.focus();
    el.setSelectionRange(token.start, token.end);
    setCaret(null);
  };

  const insertAt = () => {
    const el = textareaRef.current;
    const at =
      el && document.activeElement === el ? el.selectionStart : value.length;
    const before = value.slice(0, at);
    const insert = before === "" || ENDS_IN_SPACE.test(before) ? "@" : " @";
    el?.focus();
    edit(before + insert + value.slice(at), at + insert.length);
  };

  /** Runs `onSubmit` (or the demo) when nothing outside drives the run. */
  const runOnPromise = async (
    message: ComposerMessage,
    controller: AbortController,
    readCount: number
  ) => {
    setPending(true);
    try {
      await (onSubmit
        ? onSubmit(message, { signal: controller.signal })
        : waitFor(readCount * READ_MS + DEMO_WRITE_MS, controller.signal));
      if (abortRef.current === controller) {
        finish();
      }
    } catch {
      if (abortRef.current === controller) {
        fail();
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setPending(false);
      }
    }
  };

  const submit = () => {
    if (!canSend) {
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const message: ComposerMessage = {
      text: value,
      model,
      sources: mentioned,
      files: uploads.map((u) => u.file),
    };
    lastSentRef.current = { text: value, uploads };
    startedAtRef.current = performance.now();
    setRun({
      items,
      phase: items.length > 0 ? "reading" : "writing",
      read: 0,
    });
    setValue("");
    setUploads([]);
    setCaret(0);
    setNotice(null);
    if (status) {
      // Your chat takes it from here; `status` tells the run what happens.
      onSubmit?.(message, { signal: controller.signal });
      return;
    }
    runOnPromise(message, controller, items.length);
  };

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPending(false);
    setRun((r) => (r ? { ...r, phase: "stopped" } : r));
    onStop?.();
    textareaRef.current?.focus();
  };

  /** Arrow keys, Enter, Tab and Esc while the @ menu is open. */
  const handleMenuKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setMenuIndex((activeIndex + step + options.length) % options.length);
      return true;
    }
    if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
      e.preventDefault();
      pick(options[activeIndex]);
      return true;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setMenuDismissed(true);
      return true;
    }
    return false;
  };

  /** Backspace and Delete take a whole mention, never half of it. */
  const handleTokenDelete = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (el.selectionStart !== el.selectionEnd) {
      return false;
    }
    const hit = tokenAtCaret(tokens, el.selectionStart, e.key);
    if (!hit) {
      return false;
    }
    e.preventDefault();
    edit(value.slice(0, hit.start) + value.slice(hit.end), hit.start);
    return true;
  };

  /** ↑ in an empty box brings back the last message, as in a terminal. */
  const recallLast = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const last = lastSentRef.current;
    if (value !== "" || uploads.length > 0 || !last || busy) {
      return false;
    }
    e.preventDefault();
    edit(last.text, last.text.length);
    setUploads(last.uploads);
    return true;
  };

  /** Enter sends, and the key on screen goes down with it. */
  const pressEnter = () => {
    if (!canSend) {
      return;
    }
    setKeyDown(true);
    setTimeout(() => setKeyDown(false), KEY_PRESS_MS);
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    setShiftHeld(e.shiftKey);
    if (e.nativeEvent.isComposing) {
      return;
    }
    if (menuOpen && handleMenuKey(e)) {
      return;
    }
    if ((e.key === "Backspace" || e.key === "Delete") && handleTokenDelete(e)) {
      return;
    }
    if (e.key === "ArrowUp" && recallLast(e)) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      pressEnter();
    } else if (e.key === "Escape" && busy) {
      e.preventDefault();
      stop();
    }
  };

  let keyFace: KeyFace = "send";
  if (busy) {
    keyFace = "stop";
  } else if (shiftHeld) {
    keyFace = "newline";
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: drop target for files; keyboard users have the attach button */}
      <div
        {...props}
        className={cn("w-full max-w-xl py-4", className)}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDragging(false);
          }
        }}
        onDragOver={(e) => {
          if (hasFiles(e)) {
            e.preventDefault();
            setIsDragging(true);
          }
        }}
        onDrop={(e) => {
          if (!hasFiles(e)) {
            return;
          }
          e.preventDefault();
          setIsDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <div className="rounded-[22px] bg-black/[0.04] p-1 dark:bg-white/[0.05]">
          <ContextBar
            items={items}
            notice={notice}
            onFind={findSource}
            onHover={setHovered}
            onRemoveSource={removeSource}
            onRemoveUpload={(id) =>
              setUploads((current) => current.filter((u) => u.id !== id))
            }
            run={run}
            startedAt={startedAtRef.current}
            tokenLimit={tokenLimit}
            totalTokens={totalTokens}
          />

          <div
            className={cn(
              "relative rounded-[18px] bg-white ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
              "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_20px_-10px_rgb(0_0_0/0.12)]",
              "transition-shadow duration-150 has-[textarea:focus-visible]:ring-black/20 dark:has-[textarea:focus-visible]:ring-white/25",
              isDragging && "ring-violet-500/60 dark:ring-violet-400/60"
            )}
          >
            <AnimatePresence>
              {menuOpen && (
                <MentionMenu
                  activeIndex={activeIndex}
                  id={menuId}
                  mentioned={new Set(mentioned.map((s) => s.id))}
                  onHover={setMenuIndex}
                  onPick={pick}
                  options={options}
                  query={lowered}
                />
              )}
            </AnimatePresence>

            <label className="sr-only" htmlFor={textareaId}>
              Message
            </label>
            {/* The backdrop and the textarea share one grid cell. The
                backdrop sets the height, so the box grows with the text. */}
            <div className="max-h-60 overflow-y-auto">
              <div className="grid text-[15px] leading-relaxed [@media(pointer:coarse)]:text-base">
                <div
                  aria-hidden="true"
                  className="pointer-events-none col-start-1 row-start-1 min-h-[64px] whitespace-pre-wrap break-words px-4 pt-3.5 pb-1 text-black [unicode-bidi:plaintext] dark:text-white"
                >
                  <MessageBackdrop
                    highlighted={hovered}
                    tokens={tokens}
                    value={value}
                  />
                </div>
                <textarea
                  aria-activedescendant={
                    menuOpen
                      ? `${menuId}-${options[activeIndex].id}`
                      : undefined
                  }
                  aria-autocomplete="list"
                  aria-controls={menuOpen ? menuId : undefined}
                  className="col-start-1 row-start-1 resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent px-4 pt-3.5 pb-1 text-transparent caret-violet-600 outline-none [unicode-bidi:plaintext] selection:bg-violet-500/20 placeholder:text-black/35 dark:caret-violet-400 dark:placeholder:text-white/35"
                  id={textareaId}
                  onBlur={() => {
                    setMenuDismissed(true);
                    setShiftHeld(false);
                  }}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setCaret(e.target.selectionStart);
                    setMenuDismissed(false);
                    setMenuIndex(0);
                  }}
                  onFocus={() => setMenuDismissed(false)}
                  onKeyDown={handleKeyDown}
                  onKeyUp={(e) => setShiftHeld(e.shiftKey)}
                  onPaste={(e) => {
                    const { files, types } = e.clipboardData;
                    // Spreadsheet cells come as text with a picture of
                    // themselves.
                    const isRichText =
                      types.includes("text/plain") &&
                      types.includes("text/html");
                    if (files.length > 0 && !isRichText) {
                      e.preventDefault();
                      addFiles(files);
                    }
                  }}
                  onSelect={(e) => {
                    const el = e.currentTarget;
                    setCaret(
                      el.selectionStart === el.selectionEnd
                        ? el.selectionStart
                        : null
                    );
                  }}
                  placeholder={
                    busy ? "Working… Esc to stop, or keep typing" : placeholder
                  }
                  ref={textareaRef}
                  rows={1}
                  spellCheck={false}
                  value={value}
                />
              </div>
            </div>

            <div className="flex items-center gap-0.5 px-2 pt-1 pb-2">
              <label
                className={cn(
                  ghostIcon,
                  "cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-violet-500/50"
                )}
                title="Attach files, or drop or paste them"
              >
                <input
                  accept={accept}
                  aria-label="Attach files"
                  className="sr-only"
                  multiple
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      addFiles(e.target.files);
                    }
                    e.target.value = "";
                  }}
                  type="file"
                />
                <Plus aria-hidden="true" className="size-4" />
              </label>
              <button
                aria-label="Mention a file, doc or chat"
                className={ghostIcon}
                onClick={insertAt}
                onMouseDown={(e) => e.preventDefault()}
                title="Add context (@)"
                type="button"
              >
                <AtSign aria-hidden="true" className="size-4" />
              </button>
              <ModelMenu models={models} onSelect={setModel} selected={model} />
              <div className="flex-1" />
              <SendKey
                enabled={busy || canSend}
                face={keyFace}
                onClick={busy ? stop : submit}
                pressed={keyDown}
              />
            </div>

            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 flex items-center justify-center rounded-[18px] border border-violet-500/50 border-dashed bg-white/85 text-violet-600 text-xs transition-opacity duration-150 dark:bg-zinc-900/85 dark:text-violet-400",
                isDragging ? "opacity-100" : "opacity-0"
              )}
            >
              Drop files to add them as context
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

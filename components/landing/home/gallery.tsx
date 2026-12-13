"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import { ArrowUpRightIcon } from "lucide-react";
import { MotionConfig, motion, type Transition } from "motion/react";
import Link from "next/link";
import {
  type ReactNode,
  type RefObject,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import { cn } from "@/lib/utils";
import { CopyIconSwap, useCopy } from "./client";
import { installCommand } from "./data";
import { Fit, LIVE, LiveFallback, useNearViewport } from "./live";
import {
  ClaudeMark,
  CodexMark,
  CursorMark,
  GeminiColorMark,
  GrokMark,
  OpenAIMark,
} from "./logos";
import type { Part } from "./parts";
import { ProSection } from "./pro-section";
import { EASE_COLORS, enter, FOCUS, INK, SOFT } from "./styles";

/**
 * A calmer homepage: one headline, one live part under it, then a quiet
 * gallery of live parts with no chrome on them. Only two things on the page
 * move on their own: a focus frame that glides to the part you point at, and
 * a dock at the bottom that names it and holds its install command. Every
 * label, code and copy button the catalog puts on each part lives there
 * instead, once.
 */

/** The part under the headline. AI leads. */
const EXHIBIT = "ai-composer";

/**
 * Two smaller parts either side of it on wide screens, so the first screen
 * already shows there's more without asking for more attention: a now
 * playing card and a voice input, each at its own size.
 */
const SIDES = [
  { name: "now-playing", room: 264 },
  { name: "ai-voice", room: 200 },
];

/**
 * The gallery as three columns, AI and UI taking turns down each one. `room`
 * is the height (px) that shows a part at its own size, so nothing shifts as
 * the parts load. Narrower screens read it row by row.
 */
const COLUMNS: { name: string; room: number }[][] = [
  [
    { name: "ai-checkout", room: 440 },
    { name: "spending-ring", room: 430 },
    { name: "ai-token-alternatives", room: 270 },
    { name: "smooth-tab", room: 280 },
    { name: "ai-schedule", room: 480 },
  ],
  [
    { name: "receipt-printer", room: 490 },
    { name: "ai-tool-calls", room: 220 },
    { name: "metric-card", room: 470 },
    { name: "ai-handoff", room: 260 },
    { name: "liquid-slider", room: 370 },
  ],
  [
    { name: "ai-order-status", room: 400 },
    { name: "boarding-pass", room: 350 },
    { name: "ai-loading", room: 180 },
    { name: "stay-picker", room: 500 },
    { name: "uptime-card", room: 370 },
  ],
];

/** Space a caption and the gap under it take, for balancing columns. */
const CAPTION_AND_GAP = 112;

// One spring for everything that travels: the focus dot and the dock's
// width. No bounce: it's a pointer, it should arrive, not wobble.
const GLIDE: Transition = { type: "spring", duration: 0.38, bounce: 0 };
// Text that swaps in the dock comes in through a 4px blur while the dock's
// width springs to fit it, so the change reads as one label morphing.
const SWAP: Transition = { duration: 0.18, ease: [0.23, 1, 0.32, 1] };

type PickPart = (name: string) => Part | undefined;

// The hero's parts start loading with the page instead of after it has
// hydrated, so they're ready about when the headline lands. The sides only
// show from lg up, so phones never fetch them.
if (typeof window !== "undefined") {
  LIVE[EXHIBIT]?.preload();
  if (window.matchMedia("(min-width: 1024px)").matches) {
    for (const side of SIDES) {
      LIVE[side.name]?.preload();
    }
  }
}

/**
 * How the hero arrives (prototypes; the homepage keeps the default). The
 * words land as they do now; each one adds one small detail after:
 * `fullstop` drops the headline's full stop down to the composer as the
 * focus dot, `keys` has the push keys and the composer's key caps press
 * themselves once, `dock` raises the install dock as the composer lands.
 */
export type Arrival = "fullstop" | "keys" | "dock";

/** What a prototype hero row gets: the parts, and a way to name one in the dock. */
export interface HeroRowProps {
  pick: PickPart;
  point: (name: string) => void;
}

export function Gallery({
  parts,
  arrival,
  heroRow,
}: {
  parts: Part[];
  arrival?: Arrival;
  /** Replaces the composer and its two sides (prototypes). */
  heroRow?: (props: HeroRowProps) => ReactNode;
}) {
  const byName = new Map(parts.map((p) => [p.name, p]));
  const pick: PickPart = (name) => {
    const part = byName.get(name);
    return part && LIVE[name] ? part : undefined;
  };
  const exhibit = pick(EXHIBIT);
  const columns = COLUMNS.map((column) =>
    column.flatMap((item) => {
      const part = pick(item.name);
      return part ? [{ ...item, part }] : [];
    })
  );
  const sides = SIDES.flatMap((side) => {
    const part = pick(side.name);
    return part ? [{ ...side, part }] : [];
  });
  const categories = categoriesOf(parts);

  // Nothing is framed until you point at a part in the gallery: the hero
  // stays clean, and the dock starts on the composer.
  const [active, setActive] = useState("");
  const activePart = byName.get(active) ?? exhibit;
  const [stopDropped, setStopDropped] = useState(false);
  const [dockIntro, setDockIntro] = useState(false);
  const dockShown = useDockShown(dockIntro);
  const onExhibitLanded = () => {
    if (arrival === "fullstop") {
      window.setTimeout(() => {
        setStopDropped(true);
        setActive(EXHIBIT);
      }, 420);
    } else if (arrival === "dock") {
      window.setTimeout(() => setDockIntro(true), 450);
    }
  };
  const dotOn = (name: string) => arrival === "fullstop" && active === name;

  if (!exhibit) {
    return null;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-[1320px] px-5 pb-24 sm:px-8">
        <Hero
          arrival={arrival}
          center={
            <Exhibit
              active={dotOn(EXHIBIT)}
              demoKeys={arrival === "keys"}
              hints
              note
              onLanded={onExhibitLanded}
              onPoint={() => setActive(EXHIBIT)}
              order={0}
              part={exhibit}
              room={191}
            />
          }
          row={heroRow?.({ pick, point: setActive })}
          sides={sides.map((side) => (
            <Exhibit
              active={dotOn(side.name)}
              className="w-[280px]"
              key={side.name}
              onPoint={() => setActive(side.name)}
              order={1}
              part={side.part}
              room={side.room}
            />
          ))}
          stopDropped={stopDropped}
        />

        <section aria-label="Live components" className="pt-28 md:pt-40">
          <p
            className={cn(
              "mx-auto mb-14 max-w-[520px] text-center text-[15px] md:mb-20",
              SOFT
            )}
          >
            <span className="[@media(hover:none)]:hidden">
              Everything below is live. Point at one to see what it is.
            </span>
            <span className="hidden [@media(hover:none)]:inline">
              Everything below is live. The one in the middle is named at the
              bottom.
            </span>
          </p>
          <Wall active={active} columns={columns} onPoint={setActive} />
        </section>

        <Closing categories={categories} />
        <ProSection />
      </div>
      {activePart ? <Dock part={activePart} shown={dockShown} /> : null}
    </MotionConfig>
  );
}

/* Hero ----------------------------------------------------------------- */

function Hero({
  center,
  sides,
  row,
  arrival,
  stopDropped,
}: {
  center: ReactNode;
  sides: ReactNode[];
  row?: ReactNode;
  arrival?: Arrival;
  stopDropped: boolean;
}) {
  const [left, right] = sides;
  return (
    <section
      aria-label="Kokonut UI"
      className="flex flex-col items-center pt-14 text-center md:pt-16"
      data-arrival={arrival}
    >
      <h1
        className={cn(
          "home-enter text-balance font-semibold text-[clamp(40px,9vw,84px)] leading-[0.95] tracking-[-0.055em]",
          INK
        )}
        style={enter(0)}
      >
        UI and AI components <br className="hidden sm:block" />
        that feel right
        <FullStop dropped={stopDropped} dropping={arrival === "fullstop"} />
      </h1>
      <p
        className="home-enter mt-6 max-w-[560px] text-pretty text-[17px] leading-[1.5] tracking-[-0.01em] sm:text-[19px]"
        style={enter(1)}
      >
        <span className={INK}>
          Open-source React components for AI chat and the app around it.
        </span>{" "}
        <span className={SOFT}>
          Add one with the <InlineLink href="/docs">CLI</InlineLink>,{" "}
          <InlineLink href="/docs/agents#connect-your-editor">MCP</InlineLink>{" "}
          or{" "}
          <InlineLink href="/docs/agents#ask-your-agent">
            ask your agent
          </InlineLink>
          .
        </span>
      </p>
      <AgentMarks />
      <div className="home-enter mt-7 flex justify-center" style={enter(2)}>
        <PushActions />
      </div>
      {row ? (
        <div className="mt-14 flex w-full justify-center md:mt-10">{row}</div>
      ) : (
        // Below lg the sides stay hidden, so they never load on phones.
        <div className="mt-14 grid w-full grid-cols-1 items-end justify-items-center gap-14 md:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,576px)_minmax(0,1fr)] xl:gap-16">
          <div className="hidden justify-self-end lg:block">{left}</div>
          <div className="w-full max-w-[576px]">{center}</div>
          <div className="hidden justify-self-start lg:block">{right}</div>
        </div>
      )}
      <KeptFreeBy
        className="home-enter mt-20 md:mt-24"
        placement="kept-free-by"
        style={enter(5)}
      />
    </section>
  );
}

/**
 * The headline's full stop. In the `fullstop` arrival it is the focus dot,
 * waiting to drop to the composer's name; once it has, the line ends there.
 */
function FullStop({
  dropping,
  dropped,
}: {
  dropping: boolean;
  dropped: boolean;
}) {
  if (!dropping) {
    return ".";
  }
  if (dropped) {
    return null;
  }
  return (
    <motion.span
      aria-hidden
      className="ml-[0.03em] inline-block size-[0.13em] rounded-full bg-current"
      layoutId="focus-dot"
    />
  );
}

function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      className={cn(
        "underline decoration-black/25 underline-offset-[3px] hover:text-black hover:decoration-black/60 dark:decoration-white/30 dark:hover:text-white dark:hover:decoration-white/70",
        EASE_COLORS,
        FOCUS
      )}
      href={href}
    >
      {children}
    </Link>
  );
}

/** The agents people ask for components from, as their own marks (SVGL), in their own colours. */
const MONO = "text-neutral-900 dark:text-white";
const AGENTS = [
  { name: "Claude Code", Mark: ClaudeMark, tone: "text-[#D97757]" },
  { name: "Codex", Mark: CodexMark, tone: MONO },
  { name: "ChatGPT", Mark: OpenAIMark, tone: MONO },
  { name: "Cursor", Mark: CursorMark, tone: MONO },
  { name: "Grok Build", Mark: GrokMark, tone: MONO },
  { name: "Gemini", Mark: GeminiColorMark, tone: "" },
];

/**
 * A quiet row of agent marks under the pitch, each in its own colour. Pointed
 * at, a mark gets a soft round backing and its name rises in beneath it:
 * 150ms, from 2px below, so the row stays still until you ask.
 */
function AgentMarks() {
  return (
    <ul
      aria-label="Works with"
      className="home-enter mt-6 flex items-center justify-center gap-1"
      style={enter(1)}
    >
      {AGENTS.map(({ name, Mark, tone }) => (
        <li key={name}>
          <Link
            aria-label={`${name}: set up Kokonut UI`}
            className={cn(
              "group relative flex size-9 items-center justify-center rounded-full transition-colors duration-150 ease-out hover:bg-black/[0.05] dark:hover:bg-white/[0.08]",
              FOCUS
            )}
            href="/docs/agents"
          >
            <Mark className={cn("size-[17px]", tone)} />
            <span
              aria-hidden
              className="pointer-events-none absolute top-full mt-0.5 translate-y-0.5 whitespace-nowrap text-[11.5px] text-black/55 opacity-0 transition-[opacity,translate] duration-150 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:text-white/55"
            >
              {name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * A part in the hero, at full size and outside a Fit box: the composer's @
 * menu opens above it, and a clipped box would cut the menu off. Like the
 * wall's parts it mounts after hydration (a lazy part rendered on the server
 * didn't match the client). It holds its room the whole time, so nothing
 * below moves, and the figure only enters once the part is there: the part
 * and its caption arrive together instead of a caption under a gap.
 */
export function Exhibit({
  part,
  onPoint,
  room,
  order,
  active,
  onLanded,
  demoKeys = false,
  hints = false,
  note = false,
  className,
}: {
  part: Part;
  onPoint: () => void;
  /** Height (px) the part takes, held before and while it loads. */
  room: number;
  /** Its step in the hero's entrance, once loaded. */
  order: number;
  /** Shows the focus dot beside its name. */
  active?: boolean;
  /** Called once its part has loaded. */
  onLanded?: () => void;
  /** Presses its key caps once, @ then Enter, after it lands. */
  demoKeys?: boolean;
  /** Key caps under it that press down with the keys you type in it. */
  hints?: boolean;
  /** A small drawn note above it, saying it's live. */
  note?: boolean;
  className?: string;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const { Component: Demo } = LIVE[part.name];
  const figure = useRef<HTMLElement>(null);
  const { pressed, press } = usePressedKey(figure, hints);
  const [landed, setLanded] = useState(false);
  return (
    <figure
      className={cn(
        "relative text-left",
        landed ? "home-enter" : "opacity-0",
        className
      )}
      ref={figure}
      style={enter(order)}
      {...pointHandlers(onPoint)}
    >
      {note && landed ? <LiveNote /> : null}
      <div
        className="relative z-10 flex items-center justify-center"
        ref={ref}
        style={{ minHeight: room }}
      >
        {near ? (
          <Suspense fallback={null}>
            <Demo />
            <OnLanded
              onLanded={() => {
                setLanded(true);
                onLanded?.();
                if (demoKeys) {
                  window.setTimeout(() => press("@"), 700);
                  window.setTimeout(() => press("Enter"), 1100);
                }
              }}
            />
          </Suspense>
        ) : null}
      </div>
      <Caption
        active={active}
        aside={hints ? <KeyHints pressed={pressed} /> : undefined}
        part={part}
      />
    </figure>
  );
}

/** Renders nothing; tells its parent once its Suspense boundary has resolved. */
function OnLanded({ onLanded }: { onLanded: () => void }) {
  const done = useRef(onLanded);
  useLayoutEffect(() => {
    done.current();
  }, []);
  return null;
}

/**
 * The composer's two keys, drawn as caps. Typing @ or Enter in the composer
 * presses the matching cap for a beat: down in 80ms, back up in 160ms, so
 * the page answers the keyboard the way the component does.
 */
function KeyHints({ pressed }: { pressed: string | null }) {
  return (
    <span className="hidden items-center gap-4 text-[12.5px] text-black/45 sm:flex dark:text-white/45">
      <span className="flex items-center gap-1.5">
        <KeyCap down={pressed === "@"}>@</KeyCap>
        add context
      </span>
      <span className="flex items-center gap-1.5">
        <KeyCap down={pressed === "Enter"}>↵</KeyCap>
        send
      </span>
    </span>
  );
}

function KeyCap({ children, down }: { children: ReactNode; down: boolean }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[5px] px-1 font-sans text-[11px] text-black/65 ring-1 dark:text-white/70",
        "transition-[translate,box-shadow,background-color] ease-out motion-reduce:transition-[background-color]",
        down
          ? "translate-y-px bg-black/[0.06] shadow-none ring-black/[0.12] duration-[80ms] dark:bg-white/[0.12] dark:ring-white/[0.16]"
          : "bg-white shadow-[0_1px_0_0_rgb(0_0_0/0.12)] ring-black/[0.1] duration-[160ms] dark:bg-neutral-900 dark:shadow-[0_1px_0_0_rgb(255_255_255/0.1)] dark:ring-white/[0.12]"
      )}
    >
      {children}
    </kbd>
  );
}

/**
 * The key last typed inside `scope` (@ or a plain Enter), cleared a beat
 * later, for the caps.
 */
function usePressedKey(scope: RefObject<HTMLElement | null>, on: boolean) {
  const [pressed, setPressed] = useState<string | null>(null);
  const release = useRef<number | undefined>(undefined);
  /** Presses a cap from code, held a little longer than a typed key. */
  const press = useCallback((key: string) => {
    setPressed(key);
    window.clearTimeout(release.current);
    release.current = window.setTimeout(() => setPressed(null), 220);
  }, []);
  useEffect(() => {
    const el = scope.current;
    if (!(el && on)) {
      return;
    }
    let timer: number | undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      const hit = e.key === "@" || (e.key === "Enter" && !e.shiftKey);
      if (!hit) {
        return;
      }
      setPressed(e.key);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPressed(null), 140);
    };
    el.addEventListener("keydown", onKeyDown);
    return () => {
      el.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
    };
  }, [scope, on]);
  return { pressed, press };
}

/**
 * A hand-drawn arrow and three words above the composer's corner, the kind
 * of note you'd leave on a shared doc. It mounts with the composer and the
 * line draws itself once the composer has landed; with reduced motion it's
 * simply there.
 */
function LiveNote() {
  return (
    <span
      aria-hidden
      className="live-note pointer-events-none absolute -top-12 right-2 hidden items-start gap-1 text-[13px] text-black/50 lg:flex dark:text-white/50"
    >
      <svg
        aria-hidden="true"
        className="mt-2.5 h-9 w-10 text-black/35 dark:text-white/40"
        fill="none"
        viewBox="0 0 40 36"
      >
        <path
          className="live-note-line"
          d="M37 4C24 3 12 9 8 30M8 30l-4.5-6.5M8 30l6-5"
          pathLength={1}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.4"
        />
      </svg>
      <span className="live-note-text">It&apos;s live, try it</span>
    </span>
  );
}

/**
 * The two ways in, drawn as push keys: a hard shadow under the face that the
 * face sinks into on press (translate, never scale). Browse is the ink key,
 * Search the light one, with the shortcut that opens it.
 */
function PushActions() {
  const { setOpenSearch } = useSearchContext();
  const mod = useModKey();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 pb-1">
      <Link className={cn(PUSH, PUSH_INK)} data-push="ink" href="/docs">
        Browse components
      </Link>
      {/* data-search-intent: pointing at it starts loading the search code. */}
      <button
        className={cn(PUSH, PUSH_SOFT, "gap-3 pr-3.5")}
        data-push="soft"
        data-search-intent
        onClick={() => setOpenSearch(true)}
        type="button"
      >
        Search
        <span className="flex items-center gap-1">
          <kbd className={KBD}>{mod}</kbd>
          <kbd className={KBD}>K</kbd>
        </span>
      </button>
    </div>
  );
}

const PUSH = cn(
  "relative inline-flex h-11 select-none items-center justify-center rounded-2xl px-6 font-medium text-[15px] tracking-[-0.01em]",
  "transition-[translate,box-shadow,background-color] duration-150 ease-out active:duration-75 motion-reduce:transition-[background-color]",
  // Pointed at, the key rises 2px off its base (the base stays put); pressed, it sinks.
  "motion-reduce:hover:translate-y-0 [@media(hover:hover)]:hover:-translate-y-0.5",
  "outline-none focus-visible:outline-2 focus-visible:outline-neutral-950 focus-visible:outline-offset-4 dark:focus-visible:outline-white"
);
const PUSH_INK = cn(
  "bg-neutral-900 text-white hover:bg-neutral-800",
  "shadow-[0_5px_0_0_#0a0a0a,0_10px_16px_-6px_rgb(0_0_0/0.35)]",
  "hover:shadow-[0_7px_0_0_#0a0a0a,0_14px_20px_-6px_rgb(0_0_0/0.35)]",
  "active:translate-y-1 active:shadow-[0_1px_0_0_#0a0a0a,0_3px_6px_-3px_rgb(0_0_0/0.35)]",
  "dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white",
  "dark:shadow-[0_5px_0_0_#a3a3a3,0_10px_16px_-6px_rgb(0_0_0/0.6)]",
  "dark:hover:shadow-[0_7px_0_0_#a3a3a3,0_14px_20px_-6px_rgb(0_0_0/0.6)]",
  "dark:active:shadow-[0_1px_0_0_#a3a3a3,0_3px_6px_-3px_rgb(0_0_0/0.6)]"
);
const PUSH_SOFT = cn(
  "bg-white text-neutral-900 hover:bg-neutral-50",
  "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),0_5px_0_0_#d4d4d4]",
  "hover:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14),0_7px_0_0_#d4d4d4]",
  "active:translate-y-1 active:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),0_1px_0_0_#d4d4d4]",
  "dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700",
  "dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),0_5px_0_0_#262626]",
  "dark:hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),0_7px_0_0_#262626]",
  "dark:active:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),0_1px_0_0_#262626]"
);
const KBD =
  "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] bg-neutral-100 px-1 font-sans font-normal text-[11px] text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400";

const APPLE = /Mac|iPhone|iPad/;

/** ⌘ on Apple devices, Ctrl elsewhere; Ctrl until mounted. */
function useModKey() {
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => {
    if (APPLE.test(navigator.platform || navigator.userAgent)) {
      setMod("⌘");
    }
  }, []);
  return mod;
}

/* Wall ----------------------------------------------------------------- */

interface WallItem {
  name: string;
  part: Part;
  room: number;
}

/**
 * Three columns as curated on wide screens. Narrower, the parts are read row
 * by row and poured shortest-column-first into two columns, or one.
 */
function Wall({
  columns: curated,
  active,
  onPoint,
}: {
  columns: WallItem[][];
  active: string;
  onPoint: (name: string) => void;
}) {
  const count = useColumnCount();
  const columns =
    count === curated.length ? curated : balance(byRows(curated), count);
  useMiddleFocus(onPoint, count);

  return (
    <div
      className="grid gap-x-10 xl:gap-x-14"
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      {columns.map((column, i) => (
        // Columns only regroup when the count changes; their order is fixed.
        // biome-ignore lint/suspicious/noArrayIndexKey: a column has no identity but its place
        <div className="flex flex-col gap-y-16 md:gap-y-[72px]" key={i}>
          {column.map((item) => (
            <Tile
              active={active === item.name}
              key={item.name}
              onPoint={() => onPoint(item.name)}
              part={item.part}
              room={item.room}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Tile({
  part,
  room,
  active,
  onPoint,
}: {
  part: Part;
  room: number;
  active: boolean;
  onPoint: () => void;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const { Component: Demo } = LIVE[part.name];
  return (
    <figure
      className="relative"
      data-tile={part.name}
      {...pointHandlers(onPoint)}
    >
      <div className="relative" ref={ref} style={{ height: room }}>
        {near ? (
          <Fit>
            <Suspense fallback={<LiveFallback />}>
              <Demo />
            </Suspense>
          </Fit>
        ) : null}
      </div>
      <Caption active={active} part={part} />
    </figure>
  );
}

function Caption({
  part,
  active,
  aside,
}: {
  part: Part;
  active?: boolean;
  /** Shown on the right in place of the category. */
  aside?: ReactNode;
}) {
  return (
    <figcaption className="mt-5 flex items-baseline justify-between gap-3 text-[14px]">
      <span className="relative">
        {active ? <FocusDot /> : null}
        <Link
          className={cn(
            "font-medium tracking-[-0.01em]",
            active ? INK : "text-black/70 dark:text-white/70",
            "hover:text-black dark:hover:text-white",
            EASE_COLORS,
            FOCUS
          )}
          href={part.url}
        >
          {part.title}
        </Link>
      </span>
      {aside ?? (
        <span className="text-[13px] text-black/45 dark:text-white/45">
          {part.categorySlug === "ai" ? "AI" : part.category}
        </span>
      )}
    </figcaption>
  );
}

/**
 * The mark beside the name of the part in focus. There is only ever one, so
 * with a shared layoutId it glides from name to name as focus moves.
 */
function FocusDot() {
  return (
    <motion.span
      aria-hidden
      className="absolute top-[calc(50%-3px)] -left-3.5 size-1.5 rounded-full bg-black dark:bg-white"
      layoutId="focus-dot"
      transition={GLIDE}
    />
  );
}

/**
 * Mouse focus follows the pointer; a tap or keyboard focus inside a part
 * moves it too. Touch screens get the middle of the screen instead, below.
 */
function pointHandlers(onPoint: () => void) {
  return {
    onPointerEnter: (e: { pointerType: string }) => {
      if (e.pointerType === "mouse") {
        onPoint();
      }
    },
    onPointerDown: onPoint,
    onFocus: onPoint,
  };
}

/* Dock ----------------------------------------------------------------- */

/**
 * The one place that says what the part in focus is and how to get it. Its
 * width springs to the new name; the text swaps through a short blur.
 */
function Dock({ part, shown }: { part: Part; shown: boolean }) {
  const { copied, copy } = useCopy();
  const command = installCommand(part.name);
  const hint = LIVE[part.name]?.hint;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3 sm:bottom-6",
        "transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity",
        shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      )}
    >
      <motion.div
        className={cn(
          "flex max-w-full items-center gap-1 overflow-hidden bg-white/95 p-1.5 pl-4 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.25)] ring-1 ring-black/[0.09] backdrop-blur-md dark:bg-neutral-900/95 dark:shadow-none dark:ring-white/[0.12]",
          shown ? "pointer-events-auto" : "pointer-events-none"
        )}
        inert={!shown}
        layout
        style={{ borderRadius: 999 }}
        transition={GLIDE}
      >
        <motion.div
          className="flex min-w-0 items-baseline gap-2.5 pr-2"
          layout="position"
          transition={GLIDE}
        >
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className="flex min-w-0 items-baseline gap-2.5 whitespace-nowrap"
            initial={{ opacity: 0, filter: "blur(4px)" }}
            key={part.name}
            transition={SWAP}
          >
            <span
              className={cn("font-medium text-[14px] tracking-[-0.01em]", INK)}
            >
              {part.title}
            </span>
            {hint ? (
              <span
                className={cn("hidden truncate text-[13px] md:inline", SOFT)}
              >
                {hint}
              </span>
            ) : null}
          </motion.span>
        </motion.div>

        <motion.button
          aria-label={`Copy ${command}`}
          className={cn(
            "flex h-9 shrink-0 items-center gap-2.5 rounded-full bg-black/[0.04] px-3.5 text-[12.5px] text-black/70 hover:bg-black/[0.07] hover:text-black dark:bg-white/[0.06] dark:text-white/70 dark:hover:bg-white/[0.1] dark:hover:text-white",
            EASE_COLORS,
            FOCUS
          )}
          layout="position"
          onClick={() => copy(command, part.title)}
          transition={GLIDE}
          type="button"
        >
          <span className="home-mono hidden lg:inline">
            npx shadcn@latest add{" "}
            <motion.span
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className="inline-block"
              initial={{ opacity: 0, filter: "blur(4px)" }}
              key={part.name}
              transition={SWAP}
            >
              @kokonutui/{part.name}
            </motion.span>
          </span>
          <span className="lg:hidden">Install</span>
          <CopyIconSwap copied={copied} />
        </motion.button>

        <motion.span layout="position" transition={GLIDE}>
          <Link
            aria-label={`${part.title} docs`}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full bg-black text-white hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/85",
              EASE_COLORS,
              FOCUS
            )}
            href={part.url}
          >
            <ArrowUpRightIcon aria-hidden className="size-4" />
          </Link>
        </motion.span>
      </motion.div>
    </div>
  );
}

/**
 * The dock waits until the page has moved past the headline, and leaves
 * before the closing section, which has its own ways in.
 */
function useDockShown(intro = false) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => {
      const closing = document.getElementById("closing");
      const pastHero = intro || window.scrollY > 160;
      const closingTop =
        closing?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
      setShown(pastHero && closingTop > window.innerHeight * 0.85);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [intro]);
  return shown;
}

/* Closing -------------------------------------------------------------- */

function Closing({ categories }: { categories: CategoryLink[] }) {
  return (
    <section
      aria-labelledby="closing-title"
      className="flex flex-col items-center pt-36 text-center md:pt-48"
      id="closing"
    >
      <h2
        className={cn(
          "text-balance font-semibold text-[clamp(32px,5vw,52px)] leading-[1] tracking-[-0.05em]",
          INK
        )}
        id="closing-title"
      >
        There&apos;s more in every category.
      </h2>
      <nav
        aria-label="Categories"
        className="mt-8 flex max-w-[880px] flex-wrap justify-center gap-2"
      >
        {categories.map((category) => (
          <Link
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[14px] text-black/70 ring-1 ring-black/[0.1] hover:text-black hover:ring-black/30 dark:text-white/70 dark:ring-white/[0.14] dark:hover:text-white dark:hover:ring-white/35",
              "transition-[color,box-shadow] duration-150 ease-out",
              FOCUS
            )}
            href={category.url}
            key={category.url}
          >
            {category.title}
          </Link>
        ))}
      </nav>
      <div className="mt-10">
        <PushActions />
      </div>
    </section>
  );
}

interface CategoryLink {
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

/* Layout helpers ------------------------------------------------------- */

/** Row by row: the first of each column, then the second, and so on. */
function byRows(columns: WallItem[][]): WallItem[] {
  const rows = Math.max(...columns.map((column) => column.length));
  const items: WallItem[] = [];
  for (let row = 0; row < rows; row++) {
    for (const column of columns) {
      const item = column[row];
      if (item) {
        items.push(item);
      }
    }
  }
  return items;
}

function balance(items: WallItem[], count: number): WallItem[][] {
  const columns: WallItem[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);
  for (const item of items) {
    let shortest = 0;
    for (let i = 1; i < count; i++) {
      if (heights[i] < heights[shortest] - 24) {
        shortest = i;
      }
    }
    columns[shortest].push(item);
    heights[shortest] += item.room + CAPTION_AND_GAP;
  }
  return columns;
}

/** 1, 2 or 3 columns. Three on the server, so desktop never reflows. */
function useColumnCount() {
  const [count, setCount] = useState(3);
  useEffect(() => {
    const two = window.matchMedia("(min-width: 768px)");
    const three = window.matchMedia("(min-width: 1080px)");
    const update = () =>
      setCount(Number(two.matches) + Number(three.matches) + 1);
    update();
    two.addEventListener("change", update);
    three.addEventListener("change", update);
    return () => {
      two.removeEventListener("change", update);
      three.removeEventListener("change", update);
    };
  }, []);
  return count;
}

/**
 * On touch screens there is no pointer to follow, so the part crossing the
 * middle of the screen takes focus as you scroll.
 */
function useMiddleFocus(onPoint: (name: string) => void, count: number) {
  const latest = useRef(onPoint);
  latest.current = onPoint;
  // The tiles remount when the column count changes, so observe them again.
  const observe = useCallback((_count: number) => {
    if (!window.matchMedia("(hover: none)").matches) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const name = (entry.target as HTMLElement).dataset.tile;
          if (entry.isIntersecting && name) {
            latest.current(name);
          }
        }
      },
      { rootMargin: "-48% 0px -48% 0px" }
    );
    for (const tile of document.querySelectorAll("[data-tile]")) {
      observer.observe(tile);
    }
    return () => observer.disconnect();
  }, []);
  useEffect(() => observe(count), [observe, count]);
}

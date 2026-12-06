"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useState } from "react";
import { HoverLink } from "@/components/hover-link";
import CommandButton from "@/components/kokonutui/command-button";
import { cn } from "@/lib/utils";
import { Plate, PlateFoot } from "./catalog";
import { CopyLine } from "./controls";
import { PRO_LANDING_URL, PRO_PRICE } from "./data";
import { Fit, LIVE, LiveFallback } from "./live";
import { MINIMAL_IDS, MINIMAL_NAMES, type MinimalId } from "./minimal-ids";
import type { Part } from "./parts";
import {
  CELL,
  EASE_COLORS,
  enter,
  FOCUS,
  FOCUS_INSET,
  GRID,
  INK,
  LEAF,
  LINE,
  META,
  SOFT,
} from "./styles";

/**
 * Three quieter homepages. Each page says one thing, shows live parts at
 * their own size and ends on Pro, in the same ink and hairlines as the
 * current homepage.
 *
 * A, One at a time: the headline, then one stage that runs one component at
 * a time, AI and UI parts in turns.
 * B, Contents: the headline beside the library's table of contents; pointing
 * at a category runs one of its components.
 * C, AI and UI: the two halves of the library side by side, one live part
 * each, and the one command that installs both.
 * D, Composer: a composer in the middle that filters the live components
 * under it as you type, with Browse components as its send button.
 */
export function MinimalLanding({
  variant,
  name,
  parts,
}: {
  variant: MinimalId;
  name: string;
  parts: Part[];
}) {
  const byName = new Map(parts.map((p) => [p.name, p]));
  const pick = (names: string[]) =>
    names
      .map((n) => byName.get(n))
      .filter((p): p is Part => Boolean(p && LIVE[p.name]));

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-32 sm:px-6 md:pt-10">
      <ProposalBar current={variant} name={name} />
      {variant === "a" ? <OneAtATime parts={pick(STAGE)} /> : null}
      {variant === "b" ? <Contents parts={parts} /> : null}
      {variant === "c" ? <Halves parts={parts} pick={pick} /> : null}
      {variant === "d" ? <ComposerLanding parts={parts} /> : null}
      <ProLine />
    </div>
  );
}

/** Review only: which proposal this is, and the way to the others. */
function ProposalBar({ current, name }: { current: MinimalId; name: string }) {
  return (
    <nav
      aria-label="Proposals"
      className="mb-4 flex items-baseline justify-between gap-4"
    >
      <p className={META}>
        Proposal {current.toUpperCase()} · {name}
      </p>
      <p className={cn(META, "flex gap-3")}>
        {MINIMAL_IDS.map((id) => (
          <Link
            aria-current={id === current ? "page" : undefined}
            className={cn(
              "underline-offset-4 hover:underline",
              id === current && "text-black dark:text-white"
            )}
            href={`/landing/${id}`}
            key={id}
            title={MINIMAL_NAMES[id]}
          >
            {id.toUpperCase()}
          </Link>
        ))}
        <Link className="underline-offset-4 hover:underline" href="/">
          Current
        </Link>
      </p>
    </nav>
  );
}

/* Shared --------------------------------------------------------------- */

const HEADLINE =
  "font-semibold text-[clamp(44px,12.5vw,56px)] tracking-[-0.06em] sm:text-[clamp(56px,8vw,112px)]";

function Headline({ className }: { className?: string }) {
  return (
    <h1
      className={cn("home-enter", HEADLINE, INK, className, "leading-[0.9]")}
      style={enter(0)}
    >
      {/* The space keeps the words apart for crawlers and screen readers. */}
      UI and AI components <br />
      that feel right.
    </h1>
  );
}

function Pitch({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "home-enter max-w-[560px] text-pretty text-[18px] leading-[1.45] tracking-[-0.01em] sm:text-[20px]",
        className
      )}
      style={enter(1)}
    >
      <span className={INK}>
        Open-source React components for the chat and the app around it.
      </span>{" "}
      <span className={SOFT}>
        Add them with the shadcn CLI, or ask your agent.
      </span>
    </p>
  );
}

/** Browse and Search, drawn as the same pill: one filled, one outlined. */
function Actions() {
  const { setOpenSearch } = useSearchContext();
  return (
    <div
      className="home-enter flex flex-wrap items-center gap-3"
      style={enter(2)}
    >
      <Link
        className={cn(
          "inline-flex h-10 items-center rounded-full bg-black px-5 font-medium text-[14px] text-white hover:bg-black/80 active:bg-black/70 dark:bg-white dark:text-black dark:active:bg-white/70 dark:hover:bg-white/85",
          EASE_COLORS,
          FOCUS
        )}
        href="/docs"
      >
        Browse components
      </Link>
      <span className="contents" data-search-intent>
        <CommandButton
          className="rounded-full border-black/[0.13] bg-white pl-4 text-black/70 hover:border-black/30 hover:bg-white hover:text-black dark:border-white/[0.14] dark:bg-black dark:text-white/70 dark:hover:border-white/35 dark:hover:bg-black dark:hover:text-white"
          onClick={() => setOpenSearch(true)}
        >
          Search
        </CommandButton>
      </span>
    </div>
  );
}

/** A live part, centered at its own size; reduced only when it can't fit. */
function Live({ name, className }: { name: string; className?: string }) {
  const entry = LIVE[name];
  if (!entry) {
    return null;
  }
  const { Component: Demo } = entry;
  return (
    <div className={cn("relative", className)}>
      <Fit className="p-6">
        <Suspense fallback={<LiveFallback />}>
          <Demo />
        </Suspense>
      </Fit>
    </div>
  );
}

const PRO_PAID = PRO_PRICE.list - PRO_PRICE.off;

/** Pro in one line, the last thing on every proposal. */
function ProLine() {
  return (
    <a
      className={cn(
        "group mt-16 grid grid-cols-1 border sm:grid-cols-12 md:mt-24",
        GRID,
        LINE,
        FOCUS
      )}
      href={PRO_LANDING_URL}
      rel="noopener"
      target="_blank"
    >
      <span
        className={cn(
          "flex flex-col gap-1 p-5 sm:col-span-8 sm:p-6",
          CELL,
          "group-hover:bg-black/[0.02] dark:group-hover:bg-white/[0.03]",
          EASE_COLORS
        )}
      >
        <span className={cn("font-medium text-[17px]", INK)}>
          Kokonut UI Pro
        </span>
        <span className={cn("text-pretty text-[15px] leading-snug", SOFT)}>
          150+ more product and AI components, plus full website templates.
        </span>
      </span>
      <span
        className={cn(
          "flex items-center justify-between gap-4 p-5 sm:col-span-4 sm:p-6",
          CELL,
          "group-hover:bg-black/[0.02] dark:group-hover:bg-white/[0.03]",
          EASE_COLORS
        )}
      >
        <span className="flex flex-col gap-0.5">
          <span
            className={cn(
              "font-semibold text-[28px] tabular-nums leading-none tracking-[-0.04em]",
              INK
            )}
          >
            ${PRO_PAID}
          </span>
          <span className={META}>
            once, with {PRO_PRICE.code} · was ${PRO_PRICE.list}
          </span>
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium text-[14px]",
            INK
          )}
        >
          Get Pro
          <ArrowUpRightIcon aria-hidden className="size-4" />
        </span>
      </span>
    </a>
  );
}

/* A, One at a time ------------------------------------------------------ */

/** AI and UI in turns, so the row itself says "both". */
const STAGE = [
  "ai-checkout",
  "receipt-printer",
  "ai-input-search",
  "slide-to-confirm",
  "ai-tool-calls",
  "spending-ring",
];

function OneAtATime({ parts }: { parts: Part[] }) {
  const [name, setName] = useState(parts[0]?.name ?? "");
  const part = parts.find((p) => p.name === name) ?? parts[0];
  if (!part) {
    return null;
  }

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border", GRID, LINE)}
    >
      <div
        className={cn(
          "flex flex-col gap-8 px-5 pt-10 pb-8 sm:px-8 sm:pt-14 lg:px-10 lg:pb-10",
          CELL
        )}
      >
        <Headline />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Pitch />
          <Actions />
        </div>
      </div>

      {/* Switching is instant: people compare back and forth. */}
      <fieldset
        className={cn(
          "home-enter m-0 grid min-w-0 grid-cols-2 border-0 p-0 sm:grid-cols-3 lg:grid-cols-6",
          GRID
        )}
        style={enter(2)}
      >
        <legend className="sr-only">Component on stage</legend>
        {parts.map((p) => {
          const selected = p.name === part.name;
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "flex h-14 flex-col items-start justify-center gap-0.5 px-4 text-left",
                CELL,
                selected
                  ? "bg-[#f4f4f4] dark:bg-[#161616]"
                  : "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
                EASE_COLORS,
                FOCUS_INSET
              )}
              key={p.name}
              onClick={() => setName(p.name)}
              type="button"
            >
              <span
                className={cn(
                  "truncate font-medium text-[14px]",
                  selected ? INK : "text-black/60 dark:text-white/60"
                )}
              >
                {p.title}
              </span>
              <span className={cn(META, selected && LEAF)}>{p.category}</span>
            </button>
          );
        })}
      </fieldset>

      <figure className={cn("home-enter flex flex-col", CELL)} style={enter(3)}>
        <p className={cn(META, "px-4 pt-3.5 text-right")}>
          {LIVE[part.name]?.hint}
        </p>
        <Live
          className="h-[480px] sm:h-[560px]"
          key={part.name}
          name={part.name}
        />
        <PlateFoot part={part} />
      </figure>
    </section>
  );
}

/* B, Contents ------------------------------------------------------------ */

/** The part each category runs when you point at it. */
const PREVIEW: Record<string, string> = {
  ai: "ai-input-search",
  backgrounds: "halftone-background",
  cards: "metric-card",
  navigation: "smooth-tab",
  inputs: "stay-picker",
  media: "clip-trimmer",
  feedback: "promise-toast",
  texts: "split-flap-text",
  buttons: "slide-to-confirm",
};

function Contents({ parts }: { parts: Part[] }) {
  const groups = new Map<string, Part[]>();
  for (const p of parts) {
    groups.set(p.categorySlug, [...(groups.get(p.categorySlug) ?? []), p]);
  }
  const rows = [...groups.entries()];
  const [active, setActive] = useState(rows[0]?.[0] ?? "ai");
  const preview = PREVIEW[active];
  const previewPart = parts.find((p) => p.name === preview);

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border lg:grid-cols-12", GRID, LINE)}
    >
      <div className={cn("lg:col-span-6", CELL)}>
        <div className="flex flex-col lg:sticky lg:top-16">
          <div className="flex flex-col gap-7 px-5 pt-10 pb-8 sm:px-8 sm:pt-12 lg:px-10">
            <Headline className="sm:text-[clamp(56px,6.4vw,84px)]" />
            <Pitch className="sm:text-[19px]" />
            <Actions />
          </div>
          <figure
            className={cn("home-enter flex flex-col border-t", LINE)}
            style={enter(3)}
          >
            <div className="flex items-baseline justify-between gap-4 px-4 pt-3.5">
              {previewPart ? (
                <HoverLink
                  className={cn(
                    "font-medium text-[14px] underline-offset-4 hover:underline",
                    INK,
                    FOCUS
                  )}
                  href={previewPart.url}
                >
                  {previewPart.title}
                </HoverLink>
              ) : (
                <span />
              )}
              <span className={cn(META, "truncate")}>
                {preview ? LIVE[preview]?.hint : null}
              </span>
            </div>
            {preview ? (
              <Live
                className="h-[320px] sm:h-[440px]"
                key={preview}
                name={preview}
              />
            ) : null}
          </figure>
        </div>
      </div>

      <nav
        aria-label="Component categories"
        className={cn("grid auto-rows-fr grid-cols-1 lg:col-span-6", GRID)}
      >
        {rows.map(([slug, items], i) => {
          const selected = slug === active;
          return (
            <HoverLink
              className={cn(
                "group grid grid-cols-[3ch_1fr_auto] content-center items-baseline gap-x-4 gap-y-1 px-5 py-5 sm:px-6",
                CELL,
                selected
                  ? "bg-[#f7f7f7] dark:bg-[#111]"
                  : "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
                EASE_COLORS,
                FOCUS_INSET
              )}
              href={`/docs/${slug}`}
              key={slug}
              onFocus={() => setActive(slug)}
              onPointerEnter={() => setActive(slug)}
            >
              <span className={cn(META, selected && LEAF)}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className={cn(
                  "font-semibold text-[28px] leading-none tracking-[-0.04em] sm:text-[34px]",
                  INK
                )}
              >
                {items[0]?.category}
              </span>
              <span className={cn(META, "tabular-nums")}>{items.length}</span>
              <span
                className={cn(
                  "col-start-2 col-end-4 truncate text-[14px]",
                  SOFT
                )}
              >
                {items
                  .slice(0, 3)
                  .map((p) => p.title)
                  .join(", ")}
                , and more
              </span>
            </HoverLink>
          );
        })}
      </nav>
    </section>
  );
}

/* C, AI and UI ----------------------------------------------------------- */

const HALVES = [
  {
    slug: "ai",
    label: "AI",
    name: "ai-checkout",
    line: "For the chat: the input, the tool calls, the answer that lets you pay.",
  },
  {
    slug: "ui",
    label: "UI",
    name: "receipt-printer",
    line: "For the app around it: cards, inputs, buttons, text and motion.",
  },
] as const;

function Halves({
  parts,
  pick,
}: {
  parts: Part[];
  pick: (names: string[]) => Part[];
}) {
  const ai = parts.filter((p) => p.categorySlug === "ai").length;
  const counts = { ai, ui: parts.length - ai };
  const shown = pick(HALVES.map((h) => h.name));
  const command = `npx shadcn@latest add ${shown.map((p) => `@kokonutui/${p.name}`).join(" ")}`;

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border", GRID, LINE)}
    >
      <div
        className={cn(
          "flex flex-col gap-8 px-5 pt-10 pb-8 sm:px-8 sm:pt-14 lg:px-10 lg:pb-10",
          CELL
        )}
      >
        <Headline />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Pitch />
          <Actions />
        </div>
      </div>

      <div className={cn("grid grid-cols-1 md:grid-cols-2", GRID)}>
        {HALVES.map((half, i) => {
          const part = shown.find((p) => p.name === half.name);
          return (
            <figure
              className={cn("home-enter flex flex-col", CELL)}
              key={half.slug}
              style={enter(2 + i)}
            >
              <div className="flex items-baseline justify-between gap-4 px-5 pt-5 sm:px-6">
                <span
                  className={cn(
                    "font-semibold text-[40px] leading-none tracking-[-0.05em] sm:text-[56px]",
                    INK
                  )}
                >
                  {half.label}
                </span>
                <span className={cn(META, "tabular-nums")}>
                  {counts[half.slug]} components
                </span>
              </div>
              <Live className="h-[500px] sm:h-[540px]" name={half.name} />
              <figcaption className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
                <span className="flex flex-col gap-0.5">
                  {part ? (
                    <HoverLink
                      className={cn(
                        "w-fit font-medium text-[15px] underline-offset-4 hover:underline",
                        INK,
                        FOCUS
                      )}
                      href={part.url}
                    >
                      {part.title}
                    </HoverLink>
                  ) : null}
                  <span className={cn("text-[14px] leading-snug", SOFT)}>
                    {half.line}
                  </span>
                </span>
                <HoverLink
                  className={cn(
                    "shrink-0 text-[13px] underline decoration-black/25 underline-offset-4 hover:decoration-black dark:decoration-white/25 dark:hover:decoration-white",
                    SOFT,
                    EASE_COLORS,
                    FOCUS
                  )}
                  href={half.slug === "ai" ? "/docs/ai" : "/docs"}
                >
                  {half.slug === "ai"
                    ? "All AI components"
                    : "All UI components"}
                </HoverLink>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <InstallBand command={command} />
    </section>
  );
}

/** One registry, so one command adds both halves. */
function InstallBand({ command }: { command: string }) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-12", GRID)}>
      <p
        className={cn(
          "flex items-center px-5 py-4 text-[14px] sm:px-6 md:col-span-4",
          CELL,
          SOFT
        )}
      >
        Same registry, one command for both.
      </p>
      <div
        className={cn(
          "flex items-center px-5 py-4 sm:px-6 md:col-span-8",
          CELL
        )}
      >
        <CopyLine
          className={cn("text-[13px]", INK)}
          label="install command"
          prefix="$"
          value={command}
        />
      </div>
    </div>
  );
}

/* D, Composer ----------------------------------------------------------- */

/** What the grid runs before anything is typed: AI and UI in turns. */
const SHOWN = [
  "ai-checkout",
  "receipt-printer",
  "ai-tool-calls",
  "slide-to-confirm",
  "ai-schedule",
  "spending-ring",
  "ai-handoff",
  "stay-picker",
  "ai-send",
  "metric-card",
  "ai-order-status",
  "boarding-pass",
];

const KINDS = [
  { id: "all", label: "All" },
  { id: "ai", label: "AI" },
  { id: "ui", label: "UI" },
] as const;
type Kind = (typeof KINDS)[number]["id"];

const SPACES = /\s+/;

const SUGGESTIONS = ["checkout", "calendar", "voice", "receipt", "slider"];

function matches(part: Part, query: string, kind: Kind) {
  if (kind === "ai" && part.categorySlug !== "ai") {
    return false;
  }
  if (kind === "ui" && part.categorySlug === "ai") {
    return false;
  }
  const words = query.toLowerCase().split(SPACES).filter(Boolean);
  if (words.length === 0) {
    return true;
  }
  const text =
    `${part.title} ${part.name} ${part.category} ${part.description ?? ""}`.toLowerCase();
  return words.every((w) => text.includes(w));
}

function ComposerLanding({ parts }: { parts: Part[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const filtering = query.trim() !== "" || kind !== "all";

  const order = new Map(SHOWN.map((name, i) => [name, i]));
  const hits = parts.filter((p) => matches(p, query, kind));
  // Live parts first, the picked twelve in their order, then the rest.
  const live = hits
    .filter((p) => LIVE[p.name] && (filtering || order.has(p.name)))
    .sort(
      (a, b) =>
        (order.get(a.name) ?? SHOWN.length) -
        (order.get(b.name) ?? SHOWN.length)
    );
  const others = filtering ? hits.filter((p) => !LIVE[p.name]) : [];
  const fillLg = (3 - (live.length % 3)) % 3;
  const fillMd = live.length % 2;

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border", GRID, LINE)}
    >
      <div
        className={cn(
          "flex flex-col items-center gap-7 px-5 pt-14 pb-12 text-center sm:px-8 sm:pt-20 sm:pb-16",
          CELL
        )}
      >
        <h1
          className={cn(
            "home-enter font-semibold text-[clamp(40px,11vw,52px)] tracking-[-0.06em] sm:text-[clamp(56px,7vw,96px)]",
            INK,
            "leading-[0.92]"
          )}
          style={enter(0)}
        >
          UI and AI components <br />
          that feel right.
        </h1>
        <p
          className={cn(
            "home-enter max-w-[520px] text-pretty text-[17px] leading-[1.45] sm:text-[19px]",
            SOFT
          )}
          style={enter(1)}
        >
          Open-source React components for the chat and the app around it. Every
          one below is live.
        </p>
        <Composer
          kind={kind}
          onKind={setKind}
          onQuery={setQuery}
          query={query}
        />
      </div>

      {live.length > 0 ? (
        <div
          className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3", GRID)}
        >
          {live.map((part) => (
            <Plate key={part.name} part={part} room="h-[440px]" />
          ))}
          {["md-fill"].slice(0, fillMd).map((key) => (
            <div
              aria-hidden
              className={cn("hidden md:block lg:hidden", CELL)}
              key={key}
            />
          ))}
          {["lg-fill-1", "lg-fill-2"].slice(0, fillLg).map((key) => (
            <div
              aria-hidden
              className={cn("hidden lg:block", CELL)}
              key={key}
            />
          ))}
        </div>
      ) : null}

      {others.length > 0 ? (
        <div
          className={cn(
            "flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-4 sm:px-6",
            CELL
          )}
        >
          <span className={cn(META, "shrink-0")}>Also matching</span>
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            {others.map((p) => (
              <HoverLink
                className={cn(
                  "text-[14px] underline-offset-4 hover:underline",
                  INK,
                  FOCUS
                )}
                href={p.url}
                key={p.name}
              >
                {p.title}
              </HoverLink>
            ))}
          </span>
        </div>
      ) : null}

      {hits.length === 0 ? (
        <p
          className={cn(
            "px-5 py-10 text-center text-[15px] sm:px-6",
            CELL,
            SOFT
          )}
        >
          Nothing for “{query.trim()}” yet.{" "}
          <a
            className={cn(
              "underline decoration-black/25 underline-offset-4 hover:decoration-black dark:decoration-white/25 dark:hover:decoration-white",
              INK,
              FOCUS
            )}
            href="https://github.com/kokonut-labs/kokonutui/issues"
            rel="noreferrer"
            target="_blank"
          >
            Ask for it on GitHub
          </a>
        </p>
      ) : null}

      {filtering ? null : (
        <Link
          className={cn(
            "flex items-center justify-center gap-2 px-5 py-4 font-medium text-[14px]",
            CELL,
            INK,
            "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
            EASE_COLORS,
            FOCUS_INSET
          )}
          href="/docs"
        >
          See every component
          <ArrowRightIcon aria-hidden className="size-4" />
        </Link>
      )}
    </section>
  );
}

/**
 * The composer: what you type filters the grid under it as you type, the
 * kinds narrow it to AI or UI, and Browse components sits where send would.
 */
function Composer({
  query,
  onQuery,
  kind,
  onKind,
}: {
  query: string;
  onQuery: (value: string) => void;
  kind: Kind;
  onKind: (value: Kind) => void;
}) {
  return (
    <div
      className="home-enter flex w-full max-w-[680px] flex-col gap-3"
      style={enter(2)}
    >
      <div
        className={cn(
          "flex flex-col rounded-[22px] border bg-[#f6f6f6] p-1.5 text-left dark:bg-[#141414]",
          LINE
        )}
      >
        <label
          className={cn(
            "flex items-center gap-3 rounded-[17px] border bg-white px-4 dark:bg-black",
            "border-black/[0.08] focus-within:border-black/25 dark:border-white/[0.1] dark:focus-within:border-white/30",
            EASE_COLORS
          )}
        >
          <SearchIcon
            aria-hidden
            className="size-[18px] shrink-0 text-black/40 dark:text-white/40"
          />
          <span className="sr-only">Find a component</span>
          <input
            autoComplete="off"
            className={cn(
              "h-14 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-black/40 dark:placeholder:text-white/40",
              INK
            )}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onQuery("");
              }
            }}
            placeholder="What are you building?"
            spellCheck={false}
            type="text"
            value={query}
          />
          {query ? (
            <button
              aria-label="Clear"
              className={cn(
                "-mr-1 grid size-7 shrink-0 place-items-center rounded-full text-black/45 hover:bg-black/[0.05] hover:text-black dark:text-white/45 dark:hover:bg-white/[0.08] dark:hover:text-white",
                EASE_COLORS,
                FOCUS
              )}
              onClick={() => onQuery("")}
              type="button"
            >
              <XIcon aria-hidden className="size-4" />
            </button>
          ) : null}
        </label>
        <div className="flex items-center justify-between gap-3 pt-1.5 pr-0.5 pl-1">
          <fieldset className="m-0 flex shrink-0 gap-1 border-0 p-0">
            <legend className="sr-only">Kind</legend>
            {KINDS.map((k) => {
              const selected = k.id === kind;
              return (
                <button
                  aria-pressed={selected}
                  className={cn(
                    "h-8 rounded-full px-2.5 font-medium text-[13px] sm:px-3",
                    selected
                      ? "bg-white text-black shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-white/[0.1] dark:text-white dark:shadow-none"
                      : "text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white",
                    EASE_COLORS,
                    FOCUS
                  )}
                  key={k.id}
                  onClick={() => onKind(k.id)}
                  type="button"
                >
                  {k.label}
                </button>
              );
            })}
          </fieldset>
          <Link
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-black pr-3 pl-3.5 font-medium text-[13.5px] text-white hover:bg-black/80 active:bg-black/70 sm:gap-2 sm:pr-3.5 sm:pl-4 sm:text-[14px] dark:bg-white dark:text-black dark:active:bg-white/70 dark:hover:bg-white/85",
              EASE_COLORS,
              FOCUS
            )}
            href="/docs"
          >
            Browse components
            <ArrowRightIcon aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
      <p className={cn("flex flex-wrap justify-center gap-x-3 gap-y-1", META)}>
        <span>Try</span>
        {SUGGESTIONS.map((word) => (
          <button
            className={cn(
              "underline-offset-4 hover:text-black hover:underline dark:hover:text-white",
              EASE_COLORS,
              FOCUS
            )}
            key={word}
            onClick={() => onQuery(word)}
            type="button"
          >
            {word}
          </button>
        ))}
      </p>
    </div>
  );
}

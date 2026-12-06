"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { HoverLink } from "@/components/hover-link";
import AIPrompt from "@/components/kokonutui/ai-prompt";
import CommandButton from "@/components/kokonutui/command-button";
import { cn } from "@/lib/utils";
import { Plate, PlateFoot } from "./catalog";
import { CopyLine } from "./controls";
import { PRO_LANDING_URL, PRO_PRICE } from "./data";
import { Fit, LIVE, LiveFallback } from "./live";
import { MINIMAL_IDS, MINIMAL_NAMES, type MinimalId } from "./minimal-ids";
import { EveryName, Spotlight } from "./minimal-more";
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
 * D, Composer: Kokonut's own AI Input Selector in the middle, with Browse
 * components in its header; what you send there picks the live components
 * under it, and / picks a category.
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
      {variant === "e" ? <EveryName parts={parts} /> : null}
      {variant === "f" ? <Spotlight parts={parts} /> : null}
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

/** What the grid runs before anything is asked: AI and UI in turns. */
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

const SUGGESTIONS = ["checkout", "calendar", "voice", "receipt", "chart"];
const WORDS = /[^a-z0-9]+/;
const STOP = new Set([
  "a",
  "an",
  "and",
  "for",
  "the",
  "with",
  "in",
  "to",
  "of",
  "my",
  "me",
  "i",
  "need",
  "that",
  "this",
  "some",
  "on",
  "want",
  "add",
  "app",
  "component",
  "components",
]);

interface Ask {
  text: string;
  /** Category slug picked with /, if any. */
  category: string | null;
}

/** How well a part answers the ask: one point per word it mentions. */
function score(part: Part, words: string[]) {
  const text =
    `${part.title} ${part.name} ${part.category} ${part.description ?? ""}`.toLowerCase();
  return words.filter((w) => text.includes(w)).length;
}

function answer(parts: Part[], ask: Ask) {
  const words = ask.text
    .toLowerCase()
    .split(WORDS)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
  const pool = ask.category
    ? parts.filter((p) => p.categorySlug === ask.category)
    : parts;
  if (words.length === 0) {
    return pool;
  }
  const hits = pool
    .map((part) => ({ part, points: score(part, words) }))
    .filter((hit) => hit.points > 0)
    .sort((a, b) => b.points - a.points);
  // Keep the parts that answer at least half of what the best one does.
  const best = hits[0]?.points ?? 0;
  return hits.filter((hit) => hit.points * 2 >= best).map((hit) => hit.part);
}

function ComposerLanding({ parts }: { parts: Part[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const results = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState<Ask | null>(null);

  const categories = new Map<string, { title: string; count: number }>();
  for (const p of parts) {
    const c = categories.get(p.categorySlug);
    categories.set(p.categorySlug, {
      title: p.category,
      count: (c?.count ?? 0) + 1,
    });
  }
  const commands = [...categories.entries()].map(([slug, c]) => ({
    id: slug,
    label: c.title,
    description: `${c.count} components`,
  }));

  const show = (next: Ask) => {
    setAsk(next);
    // After the grid re-renders, bring its first row up under the header.
    requestAnimationFrame(() =>
      results.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      })
    );
  };

  const order = new Map(SHOWN.map((name, i) => [name, i]));
  const hits = ask
    ? answer(parts, ask)
    : parts.filter((p) => order.has(p.name));
  const live = ask
    ? hits.filter((p) => LIVE[p.name])
    : hits
        .filter((p) => LIVE[p.name])
        .sort((a, b) => (order.get(a.name) ?? 0) - (order.get(b.name) ?? 0));
  const others = ask ? hits.filter((p) => !LIVE[p.name]) : [];
  const fillLg = (3 - (live.length % 3)) % 3;
  const fillMd = live.length % 2;
  const categoryTitle = ask?.category
    ? categories.get(ask.category)?.title
    : null;

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border", GRID, LINE)}
    >
      <div
        className={cn(
          "flex flex-col items-center gap-6 px-4 pt-14 pb-10 text-center sm:px-8 sm:pt-20 sm:pb-14",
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
          Open-source React components for the chat and the app around it. Ask
          for one below.
        </p>
        <div
          className="home-enter flex w-full flex-col items-center text-left"
          style={enter(2)}
        >
          <AIPrompt
            className="max-w-[640px] py-2"
            commands={commands}
            headerAction="Browse components"
            headerText="Free, open source and ready for your agent"
            onHeaderAction={() => router.push("/docs")}
            onSubmit={(text, _model, { command }) =>
              show({ text, category: command?.id ?? null })
            }
            placeholder="What are you building? Type / for a category"
            promotedModel="Claude Opus 5.5"
          />
          <p
            className={cn(
              "mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1",
              META
            )}
          >
            <span>Try</span>
            {SUGGESTIONS.map((word) => (
              <button
                className={cn(
                  "underline-offset-4 hover:text-black hover:underline dark:hover:text-white",
                  EASE_COLORS,
                  FOCUS
                )}
                key={word}
                onClick={() => show({ text: word, category: null })}
                type="button"
              >
                {word}
              </button>
            ))}
          </p>
        </div>
      </div>

      <div
        className={cn(
          "flex scroll-mt-32 items-baseline justify-between gap-4 px-4 py-3",
          CELL
        )}
        ref={results}
      >
        <p className={cn("min-w-0 truncate text-[14px]", INK)}>
          {ask ? (
            <>
              {ask.text ? `“${ask.text}”` : "Everything"}
              {categoryTitle ? (
                <span className={SOFT}> in {categoryTitle}</span>
              ) : null}
            </>
          ) : (
            "Live right here"
          )}
        </p>
        <span className={cn(META, "flex shrink-0 items-baseline gap-3")}>
          {ask ? (
            <>
              <span className="tabular-nums">
                {hits.length} {hits.length === 1 ? "match" : "matches"}
              </span>
              <button
                className={cn(
                  "text-black underline underline-offset-4 dark:text-white",
                  FOCUS
                )}
                onClick={() => setAsk(null)}
                type="button"
              >
                Clear
              </button>
            </>
          ) : (
            "AI and UI, in turns"
          )}
        </span>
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
            "flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-baseline sm:gap-4",
            CELL
          )}
        >
          <span className={cn(META, "shrink-0")}>
            {live.length > 0 ? "Also matching" : "Matching"}
          </span>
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

      {ask && hits.length === 0 ? (
        <p className={cn("px-4 py-10 text-center text-[15px]", CELL, SOFT)}>
          Nothing for that yet.{" "}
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
    </section>
  );
}

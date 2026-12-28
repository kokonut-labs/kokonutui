"use client";

/**
 * @author: @kokonutui
 * @description: AI Sources
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUpRight, ChevronDown } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface Source {
  /** Stable across renders, e.g. the AI SDK part's `sourceId`. */
  id: string;
  url: string;
  title?: string;
  /** A line from the page that backs the reply. */
  snippet?: string;
}

export interface AISourcesProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The pages the reply used, in the order it used them. Demo when omitted. */
  sources?: Source[];
  /** The reply the sources sit under. Only the demo draws one by default. */
  answer?: ReactNode;
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** Start with the list open. */
  defaultOpen?: boolean;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SPRING = { type: "spring", duration: 0.45, bounce: 0.12 } as const;
const STACKED = 3;
const WWW = /^www\./;

const DEMO_PROMPT = "Are barefoot shoes actually better for deadlifts?";

const DEMO_ANSWER =
  "For deadlifts, mostly yes. A thin, flat sole puts you closer to the floor, so the bar travels a little less, and you can feel your weight through the whole foot. Squats are different: if your ankles are stiff, a raised heel still helps you sit deeper. Most people lift in flat shoes for pulls and keep a lifting shoe for squats.";

const DEMO_SOURCES: Source[] = [
  {
    id: "1",
    url: "https://www.strongerbyscience.com/deadlift-shoes",
    title: "What to wear on your feet when you deadlift",
    snippet: "A thinner sole shortens the range of motion by up to 2 cm.",
  },
  {
    id: "2",
    url: "https://runrepeat.com/guides/barefoot-lifting-shoes",
    title: "Barefoot lifting shoes, tested on the platform",
    snippet: "Stack height under 8 mm kept every lifter's heel planted.",
  },
  {
    id: "3",
    url: "https://www.vivobarefoot.com/journal/strength",
    title: "Strength training without a heel",
    snippet: "A wide toe box lets the big toe press into the floor.",
  },
  {
    id: "4",
    url: "https://www.reddit.com/r/weightroom/comments/flat_shoes",
    title: "Flat shoes vs lifters for squats, what do you use?",
    snippet: "Converse for pulls, lifters for squats. That's the split.",
  },
  {
    id: "5",
    url: "https://www.xeroshoes.com/lifting",
    title: "Xero HFS II for the gym",
    snippet: "Zero drop, 5.5 mm sole, and a grippy outsole for the platform.",
  },
];

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(WWW, "");
  } catch {
    return url;
  }
};

/** A tint per site, from its name, so a site keeps its colour everywhere. */
const TINTS = [
  "from-emerald-400 to-emerald-600",
  "from-sky-400 to-blue-600",
  "from-orange-400 to-orange-600",
  "from-violet-400 to-violet-600",
  "from-rose-400 to-rose-600",
  "from-teal-400 to-cyan-600",
];
const tintOf = (domain: string) =>
  TINTS[
    [...domain].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TINTS.length
  ];

function Mark({ url, className }: { url: string; className?: string }) {
  const domain = domainOf(url);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-b font-semibold text-white uppercase shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] ring-2 ring-white dark:ring-zinc-900",
        tintOf(domain),
        className
      )}
    >
      {[...domain][0] ?? "?"}
    </span>
  );
}

export default function AISources({
  sources: sourcesProp,
  answer,
  prompt,
  defaultOpen = false,
  className,
  ...props
}: AISourcesProps) {
  const group = useId();
  const listId = useId();
  const isDemo = sourcesProp === undefined;
  const sources = sourcesProp ?? DEMO_SOURCES;
  const [open, setOpen] = useState(defaultOpen);
  const shownPrompt = prompt ?? (isDemo ? DEMO_PROMPT : undefined);
  const shownAnswer = answer ?? (isDemo ? DEMO_ANSWER : undefined);
  const stacked = sources.slice(0, STACKED);
  const label = `${sources.length} ${sources.length === 1 ? "source" : "sources"}`;

  if (sources.length === 0) {
    return null;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={open ? "open" : "closed"}
        {...props}
        className={cn("flex w-full max-w-md flex-col gap-3", className)}
      >
        {shownPrompt ? (
          <p className="mb-1 max-w-[85%] self-end text-pretty rounded-[20px] rounded-br-md bg-gradient-to-b from-zinc-50 to-zinc-100 px-3.5 py-2 text-[14px] text-zinc-800 leading-snug shadow-[inset_0_1px_0_rgb(255_255_255),0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05] dark:from-zinc-800 dark:to-zinc-800/80 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:ring-white/[0.06]">
            {shownPrompt}
          </p>
        ) : null}
        {shownAnswer ? (
          <div className="text-pretty text-[15px] text-zinc-800 leading-7 dark:text-zinc-200">
            {shownAnswer}
          </div>
        ) : null}

        <LayoutGroup id={group}>
          <div>
            <button
              aria-controls={listId}
              aria-expanded={open}
              className={cn(
                "flex h-8 items-center gap-2 rounded-full bg-white pr-2.5 pl-1 text-[13px] text-zinc-700 outline-hidden ring-1 ring-black/[0.07]",
                "shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[color,box-shadow,background-color] duration-150 hover:text-zinc-950 hover:ring-black/[0.14] focus-visible:ring-2 focus-visible:ring-sky-500/50",
                "dark:bg-white/[0.04] dark:text-zinc-300 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] dark:ring-white/[0.08] dark:hover:bg-white/[0.07] dark:hover:text-white"
              )}
              onClick={() => setOpen((o) => !o)}
              type="button"
            >
              {/* The stack's width folds away as its marks fly into the list. */}
              <span
                className={cn(
                  "-mr-2 grid transition-[grid-template-columns,margin] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
                  open ? "grid-cols-[0fr]" : "mr-0 grid-cols-[1fr]"
                )}
              >
                <span className="flex min-w-0 items-center overflow-hidden py-0.5 pl-0.5">
                  {stacked.map((source, i) => (
                    <span
                      className="-ml-1.5 size-5 first:ml-0"
                      key={source.id}
                      style={{ zIndex: STACKED - i }}
                    >
                      {open ? null : (
                        <motion.span
                          className="block"
                          layoutId={`mark-${source.id}`}
                          transition={SPRING}
                        >
                          <Mark
                            className="size-5 text-[9px]"
                            url={source.url}
                          />
                        </motion.span>
                      )}
                    </span>
                  ))}
                </span>
              </span>
              <span
                className={cn(
                  "font-medium transition-[padding] duration-300",
                  open && "pl-1"
                )}
              >
                {label}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-3.5 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] dark:text-zinc-500",
                  open && "rotate-180"
                )}
              />
            </button>

            <AnimatePresence initial={false}>
              {open ? (
                <motion.div
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  id={listId}
                  initial={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                >
                  <ol className="mt-2 overflow-hidden rounded-2xl bg-white p-1 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] dark:ring-white/[0.08]">
                    {sources.map((source, i) => (
                      <Row index={i} key={source.id} source={source} />
                    ))}
                  </ol>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </LayoutGroup>
      </div>
    </MotionConfig>
  );
}

function Row({ source, index }: { source: Source; index: number }) {
  const domain = domainOf(source.url);
  const flies = index < STACKED;
  return (
    <motion.li
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      className="list-none"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0, transform: "translateY(-4px)" }}
      transition={{ duration: 0.25, ease: EASE_OUT, delay: index * 0.04 }}
    >
      <a
        className="group/row flex items-start gap-3 rounded-xl px-2.5 py-2 outline-hidden transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:hover:bg-white/[0.04]"
        href={source.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {/* The first marks fly here from the stack in the pill. */}
        {flies ? (
          <motion.span
            className="mt-px block"
            layoutId={`mark-${source.id}`}
            transition={SPRING}
          >
            <Mark className="size-5 text-[9px]" url={source.url} />
          </motion.span>
        ) : (
          <Mark className="mt-px size-5 text-[9px]" url={source.url} />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate font-medium text-[13.5px] text-zinc-900 leading-5 dark:text-zinc-100">
              {source.title || domain || "Untitled source"}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="group-hover/row:translate-0 group-focus-visible/row:translate-0 size-3.5 shrink-0 -translate-x-1 translate-y-0.5 text-sky-500 opacity-0 transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/row:opacity-100 group-focus-visible/row:opacity-100 motion-reduce:transition-none dark:text-sky-400"
            />
          </span>
          <span className="block truncate text-[12.5px] text-zinc-500 leading-5 dark:text-zinc-400">
            <span className="text-zinc-500 dark:text-zinc-400">{domain}</span>
            {source.snippet ? ` · ${source.snippet}` : null}
          </span>
        </span>
        <span className="mt-px flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-zinc-50 px-1 text-[10.5px] text-zinc-500 tabular-nums shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_0_rgb(0_0_0/0.06)] transition-colors duration-150 group-hover/row:text-zinc-700 dark:bg-white/[0.05] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)] dark:group-hover/row:text-zinc-200">
          {index + 1}
        </span>
      </a>
    </motion.li>
  );
}

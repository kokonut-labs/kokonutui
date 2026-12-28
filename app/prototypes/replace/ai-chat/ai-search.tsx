"use client";

/**
 * @author: @kokonutui
 * @description: AI Search
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowLeft, ArrowRight, ArrowUp, Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion, useInView } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface SearchSource {
  title: string;
  url?: string;
}

export interface SearchPhoto {
  src: string;
  alt: string;
}

export interface SearchAnswer {
  /** Numbered from 1, in this order. */
  sources?: SearchSource[];
  photos?: SearchPhoto[];
  /** What is written so far. `[1]` after a sentence points to a source. */
  text?: string;
  followUps?: string[];
}

export interface AISearchProps
  extends Omit<ComponentProps<"section">, "children"> {
  /**
   * Yields the whole answer again each time it grows. The signal aborts when
   * another question replaces this one. A demo answers when omitted.
   */
  onSearch?: (
    question: string,
    signal: AbortSignal
  ) => AsyncIterable<SearchAnswer>;
  /** Questions offered before the first one. */
  suggestions?: string[];
  placeholder?: string;
}

interface Page {
  id: number;
  question: string;
  answer: SearchAnswer;
  done: boolean;
}

/** Where a question was when it was asked, so its title can leave from there. */
interface Takeoff {
  left: number;
  top: number;
  size: number;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_MOVE = "cubic-bezier(0.32, 0.72, 0, 1)";
const MOVE = { duration: 0.5, ease: [0.32, 0.72, 0, 1] } as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=640&h=480&fit=crop&fm=webp&q=75`;

const DAYS = "How many days do I need in Lisbon?";
const SINTRA = "Is Sintra worth a day trip?";
const STAY = "Where should I stay for a first visit?";

const DEMO: Record<string, Required<SearchAnswer>> = {
  [DAYS]: {
    sources: [
      { title: "Slow Lisbon" },
      { title: "Miradouro Notes" },
      { title: "Two Rails" },
    ],
    photos: [
      {
        src: photo("1548707309-dcebeab9ea9b"),
        alt: "The arch on Praça do Comércio under a blue sky",
      },
      {
        src: photo("1585208798174-6cedd86e019a"),
        alt: "A yellow tram between two old buildings",
      },
      {
        src: photo("1536663815808-535e2280d2c2"),
        alt: "White houses and red roofs above the river",
      },
    ],
    text: "Three full days cover the city without rushing. [1] Give one to Alfama and Baixa, one to Belém and the river, and keep the last for the tram and the viewpoints at sunset. [1] [2] Add a fourth if you want Sintra, about forty minutes away by train. [3]",
    followUps: [SINTRA, STAY],
  },
  [SINTRA]: {
    sources: [{ title: "Two Rails" }, { title: "Palace Hours" }],
    photos: [],
    text: "Yes, if you have a fourth day. Trains leave from Rossio and take about forty minutes, so you don’t need a car. [1] Go early and start with Pena Palace. Its tickets are timed, and the first slots are the quiet ones. [2]",
    followUps: [STAY, DAYS],
  },
  [STAY]: {
    sources: [
      { title: "Slow Lisbon" },
      { title: "Hill by Hill" },
      { title: "Miradouro Notes" },
    ],
    photos: [
      {
        src: photo("1501927023255-9063be98970c"),
        alt: "Alfama’s rooftops below a church",
      },
      {
        src: photo("1580323956656-26bbb1206e34"),
        alt: "Baixa seen from above, next to the river",
      },
    ],
    text: "Stay in Baixa or Chiado if you want to walk everywhere. [1] Alfama is the prettiest and the steepest, so pack light. [2] Príncipe Real is quieter at night and close to good restaurants. [3]",
    followUps: [SINTRA, DAYS],
  },
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Answers the way a model does: sources first, then a few words at a time. */
async function* demoSearch(question: string): AsyncIterable<SearchAnswer> {
  const found = DEMO[question];
  await wait(900);
  if (!found) {
    yield {
      text: "This demo only knows Lisbon. Pass onSearch to answer your own questions.",
      followUps: [DAYS, SINTRA, STAY],
    };
    return;
  }
  const { sources, photos, text, followUps } = found;
  yield { sources, photos };
  await wait(450);
  const words = text.split(" ");
  for (let i = 2; i < words.length; i += 2) {
    yield { sources, photos, text: words.slice(0, i).join(" ") };
    await wait(62);
  }
  yield { sources, photos, text };
  await wait(250);
  yield { sources, photos, text, followUps };
}

const CITE = /\[(\d+)\]/g;
const SPACES = /\s+/;
const SENTENCE = /[^[\]]+(?:\s*\[\d+\])*/g;

/** Cuts the text after each run of `[1]`, which is what those numbers back. */
const toParts = (text: string) =>
  (text.match(SENTENCE) ?? []).map((part) => ({
    words: part.replace(CITE, "").trim().split(SPACES).filter(Boolean),
    cites: Array.from(part.matchAll(CITE), (match) => Number(match[1])),
  }));

const takeoffFrom = (el: HTMLElement | null): Takeoff | null => {
  if (!el) {
    return null;
  }
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return {
    left: box.left + Number.parseFloat(style.paddingLeft),
    top: box.top + box.height / 2,
    size: Number.parseFloat(style.fontSize),
  };
};

export default function AISearch({
  onSearch,
  suggestions,
  placeholder = "Ask anything",
  className,
  ...props
}: AISearchProps) {
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const seen = useInView(root, { amount: 0.5 });
  const isDemo = !onSearch;

  const [draft, setDraft] = useState(isDemo ? DAYS : "");
  const [pages, setPages] = useState<Page[]>([]);
  const page = pages.at(-1);
  const takeoff = useRef<Takeoff | null>(null);
  const running = useRef<AbortController | null>(null);
  const nextId = useRef(0);

  useEffect(() => () => running.current?.abort(), []);

  const ask = async (question: string, from: HTMLElement | null) => {
    const asked = question.trim();
    if (!asked) {
      return;
    }
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    takeoff.current = takeoffFrom(from);
    const id = nextId.current++;
    const update = (change: Partial<Page>) =>
      setPages((all) =>
        all.map((one) => (one.id === id ? { ...one, ...change } : one))
      );
    setDraft("");
    setPages((all) => [
      ...all.map((one) => ({ ...one, done: true })),
      { id, question: asked, answer: {}, done: false },
    ]);
    try {
      const search = onSearch ?? demoSearch;
      for await (const answer of search(asked, controller.signal)) {
        if (controller.signal.aborted) {
          return;
        }
        update({ answer });
      }
    } catch {
      if (!controller.signal.aborted) {
        update({ answer: { text: "That search didn’t work. Ask it again." } });
      }
    }
    update({ done: true });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft, input.current);
  };

  const back = () => {
    running.current?.abort();
    takeoff.current = null;
    setPages((all) => all.slice(0, -1));
  };

  const restart = () => {
    running.current?.abort();
    setPages([]);
    setDraft("");
    input.current?.focus();
  };

  // The demo asks its question once, unless someone gets to the field first.
  const played = useRef(false);
  const begin = useRef(ask);
  useEffect(() => {
    begin.current = ask;
  });
  useEffect(() => {
    if (!(isDemo && seen) || played.current) {
      return;
    }
    const id = setTimeout(() => {
      if (!played.current) {
        played.current = true;
        begin.current(DAYS, input.current);
      }
    }, 1300);
    return () => clearTimeout(id);
  }, [isDemo, seen]);

  const offered = suggestions ?? (isDemo ? [SINTRA, STAY] : []);
  const before = pages.at(-2);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Search"
        {...props}
        className={cn(
          "relative flex h-[624px] w-full max-w-[520px] flex-col overflow-hidden rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
        ref={root}
      >
        <div
          className={cn(
            "min-h-0 [scrollbar-width:none]",
            page
              ? "flex-1 overflow-y-auto [mask-image:linear-gradient(to_top,transparent,black_28px)]"
              : "h-[196px] shrink-0"
          )}
        >
          {page && (
            <>
              <div className="flex h-9 items-center justify-between gap-4 pl-1">
                {before ? (
                  <button
                    className={cn(
                      "flex h-9 min-w-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] text-zinc-500 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100",
                      FOCUS
                    )}
                    onClick={back}
                    type="button"
                  >
                    <ArrowLeft
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    <span className="truncate">{before.question}</span>
                  </button>
                ) : (
                  <span />
                )}
                <button
                  aria-label="New search"
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100",
                    FOCUS
                  )}
                  onClick={restart}
                  type="button"
                >
                  <Plus aria-hidden="true" className="size-[18px]" />
                </button>
              </div>
              <Result key={page.id} onAsk={ask} page={page} takeoff={takeoff} />
            </>
          )}
        </div>

        <motion.form
          className="relative mt-3 shrink-0"
          layout="position"
          onSubmit={submit}
          transition={{ layout: MOVE }}
        >
          <input
            aria-label="Question"
            autoComplete="off"
            className="h-12 w-full rounded-full bg-zinc-100 pr-14 pl-5 text-[15px] text-zinc-900 outline-none transition-[background-color,box-shadow] duration-150 placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:bg-white/[0.06] dark:text-zinc-100 dark:focus-visible:ring-white/60 dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
            onChange={(event) => {
              played.current = true;
              setDraft(event.target.value);
            }}
            onPointerDown={() => {
              played.current = true;
            }}
            placeholder={page ? "Ask a follow-up" : placeholder}
            ref={input}
            value={draft}
          />
          <button
            aria-label="Ask"
            className={cn(
              "absolute top-1.5 right-1.5 flex size-9 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-700 disabled:bg-transparent disabled:text-zinc-400 dark:bg-white dark:text-zinc-900 dark:disabled:bg-transparent dark:disabled:text-zinc-500 dark:hover:bg-zinc-200",
              FOCUS
            )}
            disabled={!draft.trim()}
            type="submit"
          >
            <ArrowUp aria-hidden="true" className="size-[18px]" />
          </button>
        </motion.form>

        <AnimatePresence initial={false}>
          {!page && offered.length > 0 && (
            <motion.div
              animate={{ opacity: 1 }}
              className="mt-3"
              exit={{ opacity: 0, transition: { duration: 0 } }}
              initial={{ opacity: 0 }}
              transition={{ duration: 0.25, delay: 0.15 }}
            >
              <Questions items={offered} onAsk={ask} />
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}

/** Questions to ask next. The words are what flies, not the row. */
function Questions({
  items,
  onAsk,
}: {
  items: string[];
  onAsk: (question: string, from: HTMLElement | null) => void;
}) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>
          <button
            className={cn(
              "group flex min-h-11 w-full items-center justify-between gap-4 rounded-2xl px-3 py-2 text-left text-[15px] text-zinc-700 transition-colors duration-150 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:ring-inset focus-visible:ring-offset-0 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100",
              FOCUS
            )}
            onClick={(event) =>
              onAsk(item, event.currentTarget.querySelector("span"))
            }
            type="button"
          >
            <span>{item}</span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-zinc-400 transition-colors duration-150 group-hover:text-zinc-900 dark:text-zinc-500 dark:group-hover:text-zinc-100"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Result({
  page,
  takeoff,
  onAsk,
}: {
  page: Page;
  takeoff: { current: Takeoff | null };
  onAsk: (question: string, from: HTMLElement | null) => void;
}) {
  const { answer, question, done } = page;
  const { sources = [], photos = [], text = "", followUps = [] } = answer;
  const title = useRef<HTMLHeadingElement>(null);
  // The source someone points at. Only what it backs stays lit.
  const [lit, setLit] = useState<number | null>(null);
  const parts = useMemo(() => toParts(text), [text]);

  // The question leaves the field, or its row, and lands as the title.
  useLayoutEffect(() => {
    const el = title.current;
    const from = takeoff.current;
    takeoff.current = null;
    if (!el) {
      return;
    }
    el.focus({ preventScroll: true });
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!from || still) {
      return;
    }
    const to = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const scale = from.size / Number.parseFloat(style.fontSize);
    const line = Number.parseFloat(style.lineHeight);
    const x = from.left - to.left;
    const y = from.top - to.top - (line * scale) / 2;
    const flight = el.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${scale})` },
        { transform: "none" },
      ],
      { duration: 520, easing: EASE_MOVE }
    );
    return () => flight.cancel();
  }, [takeoff]);

  return (
    <div className="px-3 pb-7">
      <h2
        className="origin-top-left text-balance pt-1 font-semibold text-[25px] text-zinc-900 leading-[31px] tracking-[-0.022em] outline-none dark:text-zinc-50"
        ref={title}
        tabIndex={-1}
      >
        {question}
      </h2>

      <div className="mt-3 flex min-h-8 flex-wrap items-center gap-1.5">
        {sources.length === 0 && !text && (
          <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
            Looking for sources
          </span>
        )}
        {sources.map((source, i) => (
          <motion.span
            animate={{ opacity: 1, scale: 1 }}
            initial={{ opacity: 0, scale: 0.95 }}
            key={source.title}
            transition={{ duration: 0.25, delay: i * 0.05, ease: EASE_OUT }}
          >
            <Source
              lit={lit === i + 1}
              n={i + 1}
              onLight={(on) => setLit(on ? i + 1 : null)}
              source={source}
            />
          </motion.span>
        ))}
      </div>

      {photos.length > 0 && (
        <div
          className={cn(
            "mt-4 grid h-[132px] gap-1.5",
            photos.length > 2 ? "grid-cols-[1.7fr_1fr_1fr]" : "grid-cols-2"
          )}
        >
          {photos.slice(0, 3).map((one, i) => (
            <motion.div
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className="relative overflow-hidden rounded-2xl bg-zinc-100 after:absolute after:inset-0 after:rounded-2xl after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:bg-white/[0.06] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]"
              initial={{ opacity: 0, filter: "blur(6px)" }}
              key={one.src}
              transition={{ duration: 0.4, delay: 0.1 + i * 0.07 }}
            >
              {/* biome-ignore lint/performance/noImgElement: works without an image host in next.config */}
              <img
                alt={one.alt}
                className="absolute inset-0 size-full object-cover"
                height={480}
                src={one.src}
                width={640}
              />
            </motion.div>
          ))}
        </div>
      )}

      <p
        aria-busy={!done}
        aria-live="polite"
        className="mt-4 text-pretty text-[16px] text-zinc-800 leading-[27px] dark:text-zinc-200"
      >
        {parts.map((part, p) => (
          <span
            className={cn(
              "transition-opacity duration-200",
              lit && !part.cites.includes(lit) && "opacity-35"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: text only grows at its end
            key={p}
          >
            {part.words.map((word, w) => (
              <motion.span
                animate={{ opacity: 1, filter: "blur(0px)" }}
                initial={{ opacity: 0, filter: "blur(4px)" }}
                // biome-ignore lint/suspicious/noArrayIndexKey: text only grows at its end
                key={w}
                transition={{ duration: 0.35 }}
              >
                {word}{" "}
              </motion.span>
            ))}
            {part.cites.map((n) => (
              <Cite
                key={n}
                lit={lit === n}
                n={n}
                onLight={(on) => setLit(on ? n : null)}
                title={sources[n - 1]?.title}
              />
            ))}{" "}
          </span>
        ))}
      </p>

      {followUps.length > 0 && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="-mx-3 mt-4"
          initial={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
        >
          <Questions items={followUps} onAsk={onAsk} />
        </motion.div>
      )}
    </div>
  );
}

interface LightProps {
  n: number;
  lit: boolean;
  onLight: (on: boolean) => void;
}

const lightHandlers = (onLight: LightProps["onLight"]) => ({
  onPointerEnter: (event: { pointerType: string }) =>
    event.pointerType === "mouse" && onLight(true),
  onPointerLeave: (event: { pointerType: string }) =>
    event.pointerType === "mouse" && onLight(false),
  onClick: () => onLight(true),
  onFocus: () => onLight(true),
  onBlur: () => onLight(false),
});

function Source({
  source,
  n,
  lit,
  onLight,
}: LightProps & { source: SearchSource }) {
  const look = cn(
    "flex h-8 items-center gap-1.5 rounded-full px-3 font-medium text-[13px] transition-colors duration-150",
    lit
      ? "bg-orange-700 text-white"
      : "bg-zinc-100 text-zinc-700 dark:bg-white/[0.07] dark:text-zinc-300",
    FOCUS
  );
  const inside = (
    <>
      <span className={cn("tabular-nums", !lit && "opacity-55")}>{n}</span>
      {source.title}
    </>
  );
  return source.url ? (
    <a
      className={look}
      href={source.url}
      rel="noopener"
      target="_blank"
      {...lightHandlers(onLight)}
    >
      {inside}
    </a>
  ) : (
    <button className={look} type="button" {...lightHandlers(onLight)}>
      {inside}
    </button>
  );
}

function Cite({ n, lit, title, onLight }: LightProps & { title?: string }) {
  return (
    <button
      aria-label={title ? `Source ${n}, ${title}` : `Source ${n}`}
      className={cn(
        "relative mx-px inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 align-[2px] font-medium text-[11px] tabular-nums leading-none transition-colors duration-150 after:absolute after:-inset-2",
        lit
          ? "bg-orange-700 text-white"
          : "bg-zinc-100 text-zinc-600 dark:bg-white/[0.09] dark:text-zinc-300",
        FOCUS
      )}
      type="button"
      {...lightHandlers(onLight)}
    >
      {n}
    </button>
  );
}

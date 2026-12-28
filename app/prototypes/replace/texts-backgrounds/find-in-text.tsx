"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface FindInTextProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** What gets searched. Headings, lists and paragraphs all work. */
  children: ReactNode;
  defaultQuery?: string;
  placeholder?: string;
  /** Names the scrolling text for screen readers. */
  label?: string;
  onQueryChange?: (query: string, matches: number) => void;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Match {
  start: number;
  rects: Rect[];
}

const GLIDE = { type: "spring", duration: 0.38, bounce: 0.16 } as const;
const MARKS = /\p{M}/gu;
const PAD = 2;

/** Lower case and no accents, one character for one, so "cafe" finds "Café". */
function plain(text: string) {
  let out = "";
  for (const letter of text) {
    const bare = letter.normalize("NFD").replace(MARKS, "").toLowerCase();
    out += bare.length === letter.length ? bare : letter;
  }
  return out;
}

/** Every match as boxes, one per line it touches, measured inside `sheet`. */
function findAll(sheet: HTMLElement, query: string): Match[] {
  const needle = plain(query.trim());
  if (!needle) {
    return [];
  }
  const nodes: { node: Text; at: number }[] = [];
  const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  let text = "";
  let block: Element | null = null;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent =
      node.parentElement?.closest("p,li,h1,h2,h3,h4,td,div") ?? null;
    // A match never runs from the end of one paragraph into the next.
    if (block && parent !== block) {
      text += "\n";
    }
    block = parent;
    nodes.push({ node, at: text.length });
    text += node.data;
  }
  const frame = sheet.getBoundingClientRect();
  const hay = plain(text);
  const pointAt = (place: number, end: boolean) => {
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const { node, at } = nodes[i];
      if (end ? place > at : place >= at) {
        return { node, offset: Math.min(place - at, node.data.length) };
      }
    }
    return null;
  };
  const found: Match[] = [];
  for (
    let at = hay.indexOf(needle);
    at >= 0;
    at = hay.indexOf(needle, at + needle.length)
  ) {
    const from = pointAt(at, false);
    const to = pointAt(at + needle.length, true);
    if (!(from && to)) {
      continue;
    }
    const range = document.createRange();
    range.setStart(from.node, from.offset);
    range.setEnd(to.node, to.offset);
    const rects = [...range.getClientRects()]
      .filter((box) => box.width > 0.5)
      .map((box) => ({
        x: box.left - frame.left - PAD,
        y: box.top - frame.top - 1,
        w: box.width + PAD * 2,
        h: box.height + 2,
      }));
    if (rects.length > 0) {
      found.push({ start: at, rects });
    }
  }
  return found;
}

/** Digits that roll to the next number, up for more and down for fewer. */
function Rolling({ value }: { value: number }) {
  const [seen, setSeen] = useState({ value, up: true });
  if (seen.value !== value) {
    setSeen({ value, up: value > seen.value });
  }
  const dir = seen.up ? 1 : -1;
  return (
    <span className="relative inline-flex overflow-hidden tabular-nums">
      <AnimatePresence custom={dir} initial={false} mode="popLayout">
        <motion.span
          animate="rest"
          custom={dir}
          exit="gone"
          initial="wait"
          key={value}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          variants={{
            wait: (d: number) => ({ y: `${d * 90}%`, opacity: 0 }),
            rest: { y: 0, opacity: 1 },
            gone: (d: number) => ({ y: `${d * -90}%`, opacity: 0 }),
          }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const STEP =
  "relative flex size-8 items-center justify-center rounded-[10px] text-zinc-600 outline-none transition-[background-color,color] duration-150 after:absolute after:-inset-y-1.5 after:inset-x-0 hover:bg-zinc-200/70 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:pointer-events-none disabled:opacity-35 dark:text-zinc-300 dark:focus-visible:ring-zinc-100 dark:hover:bg-white/10 dark:hover:text-white";

/** Search inside a long text. Matches light up as you type, and Enter walks through them. */
export default function FindInText({
  children,
  defaultQuery = "",
  placeholder = "Find in this text",
  label = "Text",
  onQueryChange,
  className,
  ...props
}: FindInTextProps) {
  const field = useRef<HTMLInputElement>(null);
  const view = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(defaultQuery);
  const [matches, setMatches] = useState<Match[]>([]);
  const [height, setHeight] = useState(1);
  /** The match in hand, by where it starts, so it survives another letter. */
  const [place, setPlace] = useState(0);

  const run = useCallback((words: string) => {
    const page = sheet.current;
    if (!page) {
      return [];
    }
    const found = findAll(page, words);
    setMatches(found);
    setHeight(page.offsetHeight || 1);
    return found;
  }, []);

  /** Brings a match to the middle, unless it can already be read. */
  const show = useCallback((match: Match | undefined, smooth: boolean) => {
    const box = view.current;
    const rect = match?.rects[0];
    if (!(box && rect)) {
      return;
    }
    const top = rect.y - box.scrollTop;
    if (top < 28 || top + rect.h > box.clientHeight - 28) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.scrollTo({
        top: rect.y - box.clientHeight / 2 + rect.h / 2,
        behavior: smooth && !calm ? "smooth" : "auto",
      });
    }
  }, []);

  const latest = useRef(query);
  latest.current = query;
  useLayoutEffect(() => {
    setPlace(run(latest.current)[0]?.start ?? 0);
  }, [run]);
  useEffect(() => {
    const page = sheet.current;
    if (!page) {
      return;
    }
    const again = () => run(latest.current);
    const watch = new ResizeObserver(again);
    watch.observe(page);
    document.fonts?.ready.then(again);
    return () => watch.disconnect();
  }, [run]);

  const at = Math.max(
    0,
    matches.findIndex((match) => match.start === place)
  );
  const current = matches[at];

  const search = (words: string) => {
    setQuery(words);
    const found = run(words);
    // Stay on this match if it still fits, or take the next one down.
    const next = found.find((match) => match.start >= place) ?? found[0];
    if (next) {
      setPlace(next.start);
      show(next, true);
    }
    onQueryChange?.(words, found.length);
  };
  const go = (index: number) => {
    const next = matches[(index + matches.length) % matches.length];
    if (next) {
      setPlace(next.start);
      show(next, true);
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "Enter" || event.key === "ArrowDown") {
      event.preventDefault();
      go(at + (event.shiftKey ? -1 : 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      go(at - 1);
    } else if (event.key === "Escape" && query) {
      event.preventDefault();
      search("");
    }
  };
  const looking = query.trim() !== "";
  const none = looking && matches.length === 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "flex w-full max-w-[460px] flex-col overflow-hidden rounded-[24px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-24px_rgb(0_0_0/0.25)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
          className
        )}
      >
        <div className="p-2">
          <div
            className={cn(
              "flex h-12 items-center rounded-[16px] bg-zinc-100 pr-2 pl-3.5 transition-[box-shadow] duration-150 focus-within:shadow-[inset_0_0_0_2px_var(--color-zinc-900)] dark:bg-white/[0.07] dark:focus-within:shadow-[inset_0_0_0_2px_var(--color-zinc-200)]"
            )}
          >
            <Search
              aria-hidden
              className="size-[18px] shrink-0 text-zinc-500 dark:text-zinc-400"
            />
            <input
              aria-label={placeholder}
              autoComplete="off"
              className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-base outline-none placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
              enterKeyHint="next"
              onChange={(event) => search(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              ref={field}
              spellCheck={false}
              type="text"
              value={query}
            />
            {looking && (
              <>
                <span
                  aria-hidden
                  className="flex shrink-0 items-center gap-[0.3em] px-2 text-[13px] text-zinc-600 dark:text-zinc-300"
                >
                  {none ? (
                    "Not found"
                  ) : (
                    <>
                      <Rolling value={at + 1} />
                      <span>of</span>
                      <Rolling value={matches.length} />
                    </>
                  )}
                </span>
                {none ? (
                  <button
                    aria-label="Clear"
                    className={STEP}
                    onClick={() => {
                      search("");
                      field.current?.focus();
                    }}
                    type="button"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                ) : (
                  <>
                    <button
                      aria-label="Previous match"
                      className={STEP}
                      disabled={matches.length < 2}
                      onClick={() => go(at - 1)}
                      type="button"
                    >
                      <ChevronUp aria-hidden className="size-[18px]" />
                    </button>
                    <button
                      aria-label="Next match"
                      className={STEP}
                      disabled={matches.length < 2}
                      onClick={() => go(at + 1)}
                      type="button"
                    >
                      <ChevronDown aria-hidden className="size-[18px]" />
                    </button>
                  </>
                )}
              </>
            )}
            <output className="sr-only">
              {none && "Not found"}
              {current && `${at + 1} of ${matches.length}`}
            </output>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <section
            aria-label={label}
            className="h-[340px] overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] focus-visible:shadow-[inset_0_0_0_2px_var(--color-zinc-400)] [&::-webkit-scrollbar]:hidden"
            ref={view}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area has to be reachable by keyboard
            tabIndex={0}
          >
            <div className="relative isolate">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10"
              >
                <AnimatePresence>
                  {matches.map((match) =>
                    match.rects.map((rect, line) => (
                      <motion.span
                        animate={{ opacity: 1, width: rect.w }}
                        className={cn(
                          "absolute rounded-[5px] transition-[background-color] duration-150",
                          // The rest of a match that runs onto a second line.
                          match === current && line > 0
                            ? "bg-orange-400 dark:bg-orange-700"
                            : "bg-yellow-200 dark:bg-yellow-500/35"
                        )}
                        exit={{ opacity: 0, transition: { duration: 0.14 } }}
                        initial={{ opacity: 0, width: Math.min(rect.w, 10) }}
                        key={`${match.start}-${line}`}
                        style={{ left: rect.x, top: rect.y, height: rect.h }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                      />
                    ))
                  )}
                  {current && (
                    <motion.span
                      animate={{
                        opacity: 1,
                        x: current.rects[0].x,
                        y: current.rects[0].y,
                        width: current.rects[0].w,
                        height: current.rects[0].h,
                      }}
                      className="absolute top-0 left-0 rounded-[5px] bg-orange-400 dark:bg-orange-700"
                      exit={{ opacity: 0, transition: { duration: 0.14 } }}
                      initial={{
                        opacity: 0,
                        x: current.rects[0].x,
                        y: current.rects[0].y,
                        width: current.rects[0].w,
                        height: current.rects[0].h,
                      }}
                      key="current"
                      transition={GLIDE}
                    />
                  )}
                </AnimatePresence>
              </div>
              <div className="py-4 pr-10 pl-6" ref={sheet}>
                {children}
              </div>
            </div>
          </section>

          {/* Where every match sits in the whole text. */}
          <div
            className="absolute inset-y-3 right-1.5 w-5"
            data-slot="find-rail"
          >
            <AnimatePresence>
              {matches.map((match, i) => (
                <motion.button
                  animate={{ opacity: 1, scaleX: 1 }}
                  aria-label={`Go to match ${i + 1}`}
                  className="group absolute right-0 flex h-3 w-5 origin-right -translate-y-1/2 items-center justify-end outline-none"
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  initial={{ opacity: 0, scaleX: 0.3 }}
                  key={match.start}
                  onClick={() => go(i)}
                  style={{ top: `${(match.rects[0].y / height) * 100}%` }}
                  tabIndex={-1}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="button"
                >
                  <span
                    className={cn(
                      "h-[3px] rounded-full transition-[width,background-color] duration-200 ease-out",
                      match === current
                        ? "w-4 bg-orange-500"
                        : "w-2 bg-zinc-300 group-hover:w-3 group-hover:bg-zinc-500 dark:bg-zinc-600 dark:group-hover:bg-zinc-400"
                    )}
                  />
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

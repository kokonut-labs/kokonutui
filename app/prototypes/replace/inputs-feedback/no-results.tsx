"use client";

/**
 * @author: @dorianbaffier
 * @description: No Results
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { CornerDownLeft, Search, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface SearchItem {
  id: string;
  label: string;
  meta?: string;
  /** Any CSS colour, for the dot in front. */
  color?: string;
}

export interface NoResultsProps
  extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  items?: SearchItem[];
  /** Names the field, for people who can't see it. */
  label?: string;
  placeholder?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** An item in the list was picked. */
  onSelect?: (item: SearchItem) => void;
  /** Ids offered when nothing comes close. The first three items otherwise. */
  popular?: string[];
}

const DEMO_ITEMS: SearchItem[] = [
  { id: "saffron", label: "Saffron", meta: "$14.00", color: "#c2330f" },
  { id: "cardamom", label: "Cardamom", meta: "$6.50", color: "#8a9a5b" },
  { id: "turmeric", label: "Turmeric", meta: "$3.90", color: "#d98a04" },
  { id: "paprika", label: "Smoked paprika", meta: "$4.80", color: "#a4161a" },
  { id: "cinnamon", label: "Cinnamon sticks", meta: "$4.20", color: "#8b4a2b" },
  { id: "coriander", label: "Coriander", meta: "$3.20", color: "#b59a62" },
  { id: "anise", label: "Star anise", meta: "$5.10", color: "#5c3317" },
  { id: "juniper", label: "Juniper berries", meta: "$5.60", color: "#34405e" },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SLIDE = { type: "spring", duration: 0.45, bounce: 0.12 } as const;
/** Long enough to watch the letters land before the list comes in. */
const FIX_MS = 520;
const MARKS = /[\u0300-\u036f]/g;

const plain = (text: string) =>
  text.normalize("NFD").replace(MARKS, "").toLowerCase().trim();

/** Edits between two words, where swapping two neighbours counts as one. */
function distance(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array.from({ length: b.length }, () => 0),
  ]);
  for (let j = 0; j <= b.length; j++) {
    rows[0][j] = j;
  }
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/** The item whose name, or one word of it, is the fewest edits away. */
function closest(items: SearchItem[], query: string) {
  const typed = plain(query);
  let best: { item: SearchItem; word: string; edits: number } | null = null;
  for (const item of items) {
    const name = plain(item.label);
    for (const word of new Set([name, ...name.split(" ")])) {
      const edits = distance(typed, word);
      const allowed = Math.max(1, Math.floor(word.length / 3));
      if (
        edits <= allowed &&
        edits < (best?.edits ?? Number.POSITIVE_INFINITY)
      ) {
        best = { item, word, edits };
      }
    }
  }
  return best;
}

interface Letter {
  key: string;
  char: string;
}

/**
 * The right word, spelled with the letters already typed where it can be. A
 * letter keeps its key, so it slides to its new place; the rest come in new.
 */
function respell(typed: string, word: string): Letter[] {
  const used = new Set<number>();
  return [...word].map((char, at) => {
    let from = -1;
    for (let i = 0; i < typed.length; i++) {
      const near = Math.abs(i - at);
      if (
        typed[i] === char &&
        !used.has(i) &&
        near <= 2 &&
        (from === -1 || near < Math.abs(from - at))
      ) {
        from = i;
      }
    }
    if (from === -1) {
      return { key: `new-${at}`, char };
    }
    used.add(from);
    return { key: `typed-${from}`, char };
  });
}

function wordSize(length: number) {
  if (length <= 10) {
    return "text-[44px]";
  }
  return length <= 15 ? "text-[32px]" : "text-[22px]";
}

/** The word you typed, with the slips struck out, or the word you meant. */
function Word({
  typed,
  fix,
  fixed,
}: {
  typed: string;
  fix?: string;
  fixed: boolean;
}) {
  const right = fix ? respell(typed, fix) : null;
  const kept = new Set(right?.map((letter) => letter.key));
  const letters: Letter[] =
    fixed && right
      ? right
      : [...typed].map((char, i) => ({ key: `typed-${i}`, char }));

  return (
    <p
      aria-hidden="true"
      className={cn(
        "flex h-14 max-w-full items-center justify-center whitespace-pre font-semibold tracking-[-0.035em]",
        wordSize(typed.length)
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {letters.map(({ key, char }) => {
          const wrong = !(fixed || kept.has(key));
          return (
            <motion.span
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className={cn(
                "relative inline-block transition-colors duration-200",
                wrong
                  ? "text-orange-600 dark:text-orange-400"
                  : "text-zinc-900 dark:text-zinc-50"
              )}
              exit={{
                opacity: 0,
                y: 22,
                filter: "blur(4px)",
                transition: { duration: 0.2 },
              }}
              initial={{ opacity: 0, y: -22, filter: "blur(4px)" }}
              key={key}
              layout="position"
              transition={SLIDE}
            >
              {char}
              <span
                className={cn(
                  "absolute inset-x-0 top-[56%] h-[0.07em] origin-left bg-current transition-[scale] duration-250 ease-out motion-reduce:transition-none",
                  wrong ? "scale-x-100" : "scale-x-0"
                )}
              />
            </motion.span>
          );
        })}
      </AnimatePresence>
    </p>
  );
}

function Dot({ color }: { color?: string }) {
  return (
    <span
      aria-hidden="true"
      className="size-3 shrink-0 rounded-full bg-zinc-400 ring-1 ring-black/10 ring-inset dark:ring-white/15"
      style={{ backgroundColor: color }}
    />
  );
}

const ROW =
  "flex h-[52px] w-full select-none items-center gap-3 rounded-2xl px-4 text-left text-[15px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset dark:focus-visible:ring-zinc-100";

/**
 * A search that finds nothing, and then finds what you meant. The slips in
 * the word are struck out; take the suggestion and the letters you typed move
 * over to spell it right.
 */
export default function NoResults({
  items = DEMO_ITEMS,
  label = "Search spices",
  placeholder = "Search spices",
  query: controlled,
  defaultQuery = "cinammon",
  onQueryChange,
  onSelect,
  popular,
  className,
  ...props
}: NoResultsProps) {
  const [inner, setInner] = useState(defaultQuery);
  const [peek, setPeek] = useState(false);
  const [fixing, setFixing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(undefined);
  const id = useId();

  const query = controlled ?? inner;
  const typed = plain(query);
  const found = items.filter((item) => plain(item.label).includes(typed));
  const none = found.length === 0;
  const best = none ? closest(items, query) : null;
  const others = (
    popular
      ? items.filter((item) => popular.includes(item.id))
      : items.filter((item) => item !== best?.item)
  ).slice(0, 3);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const search = (next: string) => {
    window.clearTimeout(timer.current);
    setFixing(false);
    setPeek(false);
    setInner(next);
    onQueryChange?.(next);
  };

  const fix = () => {
    if (!best || fixing) {
      return;
    }
    setFixing(true);
    // Already spelled out under the pointer: no need to wait for it again.
    timer.current = window.setTimeout(
      () => search(best.word),
      peek ? FIX_MS / 3 : FIX_MS
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (none) {
      fix();
    } else if (typed) {
      onSelect?.(found[0]);
    }
  };

  const spelled = (peek || fixing) && best !== null;
  let caption = "Nothing by that name";
  if (spelled) {
    const count = items.filter((item) =>
      plain(item.label).includes(best.word)
    ).length;
    caption = `${count} ${count === 1 ? "match" : "matches"}`;
  } else if (best) {
    caption = "Nothing under that spelling";
  }

  let said = `${found.length} ${found.length === 1 ? "result" : "results"}`;
  if (none) {
    said = best
      ? `No results for ${query}. Did you mean ${best.item.label}?`
      : `No results for ${query}.`;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[400px] rounded-[28px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        <form className="relative" onSubmit={submit}>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
          />
          <input
            aria-controls={id}
            aria-label={label}
            autoComplete="off"
            className="h-[52px] w-full rounded-[20px] bg-zinc-100 pr-12 pl-11 text-[16px] outline-none ring-inset transition-shadow duration-150 placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:bg-white/[0.06] dark:focus-visible:ring-zinc-100 dark:placeholder:text-zinc-400"
            onChange={(event) => search(event.target.value)}
            placeholder={placeholder}
            ref={input}
            spellCheck={false}
            type="text"
            value={fixing && best ? best.word : query}
          />
          {query ? (
            <button
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 outline-none transition-colors duration-150 after:absolute after:-inset-1 hover:bg-black/[0.06] hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:text-zinc-400 dark:focus-visible:ring-zinc-100 dark:hover:bg-white/10 dark:hover:text-zinc-50"
              onClick={() => {
                search("");
                input.current?.focus();
              }}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </form>

        <output className="sr-only">{said}</output>

        {/* One height for both sides, so nothing around it ever moves. */}
        <div className="relative mt-2 h-[312px] overflow-hidden" id={id}>
          <AnimatePresence initial={false}>
            {none ? (
              <motion.div
                animate={{ opacity: 1 }}
                className="absolute inset-0 flex flex-col"
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                initial={{ opacity: 0 }}
                key="none"
                transition={{ duration: 0.2 }}
              >
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-4 pt-1">
                  <Word fix={best?.word} fixed={spelled} typed={typed} />
                  <p className="mt-1 text-[14px] text-zinc-500 leading-5 dark:text-zinc-400">
                    {caption}
                  </p>
                </div>

                {best ? (
                  <button
                    className={cn(
                      ROW,
                      "bg-zinc-900 text-white hover:bg-zinc-800 focus-visible:ring-offset-2 dark:bg-zinc-50 dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-white"
                    )}
                    onBlur={() => setPeek(false)}
                    onClick={fix}
                    onFocus={(event) =>
                      setPeek(event.currentTarget.matches(":focus-visible"))
                    }
                    onPointerEnter={(event) =>
                      setPeek(event.pointerType === "mouse")
                    }
                    onPointerLeave={() => setPeek(false)}
                    type="button"
                  >
                    <Dot color={best.item.color} />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="opacity-65 max-[359px]:sr-only">
                        Did you mean{" "}
                      </span>
                      <span className="font-medium">{best.item.label}</span>
                    </span>
                    <CornerDownLeft
                      aria-hidden="true"
                      className="size-4 opacity-65"
                    />
                  </button>
                ) : null}

                <div className="px-2 pt-4 pb-2">
                  <p className="px-2 text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
                    Popular right now
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {others.map((item) => (
                      <button
                        className="relative flex h-9 select-none items-center gap-2 rounded-full bg-zinc-100 pr-3.5 pl-3 text-[14px] outline-none transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:bg-white/[0.07] dark:focus-visible:ring-zinc-100 dark:hover:bg-white/[0.12]"
                        key={item.id}
                        onClick={() => search(item.label)}
                        type="button"
                      >
                        <Dot color={item.color} />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.ul
                animate={{ opacity: 1 }}
                className="absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                initial={{ opacity: 0 }}
                key="list"
                transition={{ duration: 0.2, delay: 0.08 }}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {found.map((item, i) => (
                    <motion.li
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      initial={{ opacity: 0, y: 8 }}
                      key={item.id}
                      layout="position"
                      transition={{
                        duration: 0.28,
                        ease: EASE_OUT,
                        delay: Math.min(i, 5) * 0.025,
                      }}
                    >
                      <button
                        className={cn(
                          ROW,
                          "hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                        )}
                        onClick={() => onSelect?.(item)}
                        type="button"
                      >
                        <Dot color={item.color} />
                        <Match label={item.label} typed={typed} />
                        {item.meta ? (
                          <span className="shrink-0 text-[14px] text-zinc-500 tabular-nums dark:text-zinc-400">
                            {item.meta}
                          </span>
                        ) : null}
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

/** The part you typed in full ink, the rest of the name lighter. */
function Match({ label, typed }: { label: string; typed: string }) {
  const at = plain(label).indexOf(typed);
  if (!typed || at < 0) {
    return <span className="min-w-0 flex-1 truncate">{label}</span>;
  }
  const end = at + typed.length;
  return (
    <span className="min-w-0 flex-1 truncate text-zinc-500 dark:text-zinc-400">
      {label.slice(0, at)}
      <span className="text-zinc-900 dark:text-zinc-50">
        {label.slice(at, end)}
      </span>
      {label.slice(end)}
    </span>
  );
}

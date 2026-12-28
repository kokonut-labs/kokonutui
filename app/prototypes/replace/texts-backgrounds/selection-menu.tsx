"use client";

import { ArrowUp, Check, Copy, Highlighter, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type MarkColor = "pink" | "green" | "blue";

export interface TextMark {
  /** Where the mark sits in the text, counted in characters. */
  start: number;
  end: number;
  color: MarkColor;
}

export interface TextSelectionMenuProps
  extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  /** The text people can select. Anything goes: paragraphs, headings, a message. */
  children: ReactNode;
  /** Opens the menu on the first place these words appear. */
  defaultSelection?: string;
  /** Marks that are already there, by their words. */
  defaultMarks?: { text: string; color: MarkColor }[];
  onMarksChange?: (marks: TextMark[]) => void;
  /** Return the answer, or a promise of it. Without it, there is no Ask button. */
  onAsk?: (question: string, quote: string) => string | Promise<string>;
  /** Questions to start from. */
  questions?: string[];
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Picked {
  start: number;
  end: number;
}
interface Placed extends TextMark {
  rects: Rect[];
}

interface Layout {
  width: number;
  height: number;
  marks: Placed[];
  picked: Rect[];
  /** The menu goes under the words instead of over them. */
  below: boolean;
}

const COLORS: MarkColor[] = ["pink", "green", "blue"];
const FILL: Record<MarkColor, string> = {
  pink: "bg-pink-200 dark:bg-pink-500/45",
  green: "bg-lime-200 dark:bg-lime-600/45",
  blue: "bg-sky-200 dark:bg-sky-500/45",
};
const DOT: Record<MarkColor, string> = {
  pink: "bg-pink-300",
  green: "bg-lime-300",
  blue: "bg-sky-300",
};
const EASE = [0.23, 1, 0.32, 1] as const;
const SPACE = /\s/;
const LETTER = /[\p{L}\p{N}’'-]/u;
const MENU = 264;
const ASK = 348;
const GAP = 10;
const KEY =
  "relative flex h-9 items-center justify-center rounded-[10px] text-white outline-none transition-[background-color] duration-100 hover:bg-white/12 focus-visible:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70";

/** A stretch of characters as a DOM range. */
function rangeAt(root: Node, { start, end }: Picked) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let at = 0;
  let open = false;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const next = at + node.data.length;
    if (!open && start < next) {
      range.setStart(node, start - at);
      open = true;
    }
    if (open && end <= next) {
      range.setEnd(node, end - at);
      return range;
    }
    at = next;
  }
  return null;
}

/** The place of a DOM point, counted in characters from the start. */
function placeOf(root: Node, node: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(root);
  range.setEnd(node, offset);
  return range.toString().length;
}

/** Drops the spaces around a selection and takes in the words it cut through. */
function wholeWords(text: string, from: number, to: number): Picked {
  let start = from;
  let end = to;
  while (start < end && SPACE.test(text[start])) {
    start += 1;
  }
  while (end > start && SPACE.test(text[end - 1])) {
    end -= 1;
  }
  if (end > start && LETTER.test(text[start])) {
    while (start > 0 && LETTER.test(text[start - 1])) {
      start -= 1;
    }
  }
  if (end > start && LETTER.test(text[end - 1])) {
    while (end < text.length && LETTER.test(text[end])) {
      end += 1;
    }
  }
  return { start, end };
}

/** One box per line of text, measured from the corner of `frame`. */
function linesOf(range: Range, frame: DOMRect): Rect[] {
  const lines: Rect[] = [];
  for (const box of range.getClientRects()) {
    if (box.width < 1) {
      continue;
    }
    const last = lines.at(-1);
    const x = box.left - frame.left;
    const y = box.top - frame.top;
    if (last && Math.abs(last.y + last.h / 2 - (y + box.height / 2)) < 6) {
      const right = Math.max(last.x + last.w, x + box.width);
      last.x = Math.min(last.x, x);
      last.w = right - last.x;
    } else {
      lines.push({ x, y, w: box.width, h: box.height });
    }
  }
  return lines;
}

/** Centers the menu on the words, without leaving the text's own width. */
function placeMenu(layout: Layout, wanted: number) {
  const width = Math.min(wanted, layout.width || wanted);
  const anchor = layout.below ? layout.picked.at(-1) : layout.picked[0];
  const middle = anchor ? anchor.x + anchor.w / 2 : 0;
  const left = Math.max(0, Math.min(middle - width / 2, layout.width - width));
  return { anchor, width, middle, left };
}

/** Marker strokes behind the words, laid down one line after the other. */
function Strokes({ rects, className }: { rects: Rect[]; className: string }) {
  const total = rects.reduce((sum, rect) => sum + rect.w, 0) || 1;
  let before = 0;
  return rects.map((rect, i) => {
    const delay = (before / total) * 0.4;
    before += rect.w;
    return (
      <motion.span
        animate={{ clipPath: "inset(0 0% 0 0 round 5px)" }}
        className={cn("absolute", className)}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        initial={{ clipPath: "inset(0 100% 0 0 round 5px)" }}
        // biome-ignore lint/suspicious/noArrayIndexKey: lines in reading order
        key={i}
        style={{
          left: rect.x - 3,
          top: rect.y - 1,
          width: rect.w + 6,
          height: rect.h + 2,
        }}
        transition={{
          duration: 0.12 + (rect.w / total) * 0.3,
          delay,
          ease: "easeOut",
        }}
      />
    );
  });
}

function Answer({ text }: { text: string }) {
  return (
    <p aria-live="polite" className="text-pretty text-white leading-[1.55]">
      {text.split(" ").map((word, i) => (
        <motion.span
          animate={{ opacity: 1, filter: "blur(0px)" }}
          initial={{ opacity: 0, filter: "blur(4px)" }}
          // biome-ignore lint/suspicious/noArrayIndexKey: words in reading order
          key={i}
          transition={{ duration: 0.3, delay: Math.min(i, 60) * 0.028 }}
        >
          {word}{" "}
        </motion.span>
      ))}
    </p>
  );
}

/** Asks about the selected words, right where they are. */
function AskPanel({
  questions,
  ask,
  onClose,
}: {
  questions: string[];
  ask: (question: string) => string | Promise<string>;
  onClose: () => void;
}) {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const turn = useRef(0);

  useEffect(() => {
    field.current?.focus({ preventScroll: true });
    return () => {
      turn.current = -1;
    };
  }, []);

  const send = async (words: string) => {
    const text = words.trim();
    if (!text) {
      return;
    }
    turn.current += 1;
    const mine = turn.current;
    setAsked(text);
    setQuestion("");
    setAnswer(null);
    setFailed(false);
    try {
      const reply = await ask(text);
      if (turn.current === mine) {
        setAnswer(reply);
      }
    } catch {
      if (turn.current === mine) {
        setFailed(true);
      }
    }
  };

  return (
    <div className="p-1.5 text-[14px]">
      {asked ? (
        <div className="px-2.5 pt-2 pb-3">
          <p className="mb-2 text-[13px] text-zinc-400">{asked}</p>
          {failed && <p className="text-white">That didn’t work. Ask again.</p>}
          {answer === null && !failed ? (
            <output
              aria-label="Thinking"
              className="flex h-[22px] items-center gap-1"
            >
              {[0, 1, 2].map((dot) => (
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  className="size-1.5 rounded-full bg-white"
                  key={dot}
                  transition={{
                    duration: 1,
                    delay: dot * 0.15,
                    repeat: Number.POSITIVE_INFINITY,
                  }}
                />
              ))}
            </output>
          ) : null}
          {answer !== null && <Answer text={answer} />}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5 px-0.5 pt-0.5 pb-2">
          {questions.map((words) => (
            <button
              className="h-8 rounded-full bg-white/10 px-3 text-[13px] text-white outline-none transition-[background-color] duration-150 hover:bg-white/18 focus-visible:ring-2 focus-visible:ring-white/70"
              key={words}
              onClick={() => send(words)}
              type="button"
            >
              {words}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex items-center gap-1 rounded-[11px] bg-white/10 p-1 focus-within:bg-white/14"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          send(question);
        }}
      >
        <button
          aria-label="Close"
          className={cn(KEY, "size-8 shrink-0 text-zinc-400")}
          onClick={onClose}
          type="button"
        >
          <X aria-hidden className="size-4" />
        </button>
        <input
          aria-label="Ask about the selected text"
          autoComplete="off"
          className="h-8 min-w-0 flex-1 bg-transparent text-base text-white caret-white outline-none placeholder:text-zinc-400 sm:text-sm"
          enterKeyHint="send"
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={asked ? "Ask something else" : "Ask about this"}
          ref={field}
          value={question}
        />
        <button
          aria-label="Send"
          className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-white text-zinc-900 outline-none transition-[opacity] duration-150 focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-25"
          disabled={!question.trim()}
          type="submit"
        >
          <ArrowUp aria-hidden className="size-4" strokeWidth={2.4} />
        </button>
      </form>
    </div>
  );
}

/** Reports the words the reader selects, with a mouse, a finger or the keyboard. */
function useSelected({
  text,
  menu,
  onPick,
  onClear,
}: {
  text: RefObject<HTMLElement | null>;
  menu: RefObject<HTMLElement | null>;
  onPick: (words: Picked) => void;
  onClear: () => void;
}) {
  useEffect(() => {
    let down = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const inMenu = (node: EventTarget | Node | null) =>
      Boolean(node && menu.current?.contains(node as Node));

    const read = () => {
      const body = text.current;
      const selection = getSelection();
      if (!(body && selection?.rangeCount) || selection.isCollapsed) {
        return;
      }
      const range = selection.getRangeAt(0);
      if (
        !(
          body.contains(range.startContainer) &&
          body.contains(range.endContainer)
        )
      ) {
        return;
      }
      let from = placeOf(body, range.startContainer, range.startOffset);
      let to = placeOf(body, range.endContainer, range.endOffset);
      ({ start: from, end: to } = wholeWords(body.textContent ?? "", from, to));
      if (to > from) {
        onPick({ start: from, end: to });
      }
    };
    const onDown = (event: PointerEvent) => {
      if (inMenu(event.target)) {
        return;
      }
      down = true;
      onClear();
    };
    const onUp = () => {
      if (down) {
        down = false;
        // The browser settles the selection just after the button comes up.
        timer = setTimeout(read, 10);
      }
    };
    // Shift and arrows, or the handles on a phone.
    const onChange = () => {
      if (down || inMenu(document.activeElement)) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(read, 250);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        onClear();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    document.addEventListener("selectionchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      document.removeEventListener("selectionchange", onChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [text, menu, onPick, onClear]);
}

/** Select any words and a menu rises from them: mark, copy or ask. */
export default function TextSelectionMenu({
  children,
  defaultSelection,
  defaultMarks,
  onMarksChange,
  onAsk,
  questions = ["Say it simply", "Is this true?"],
  className,
  ...props
}: TextSelectionMenuProps) {
  const root = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<TextMark[]>([]);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [layout, setLayout] = useState<Layout>({
    width: 0,
    height: 0,
    marks: [],
    picked: [],
    below: false,
  });

  const measure = useCallback(() => {
    const [frame, body] = [root.current, text.current];
    if (!(frame && body)) {
      return;
    }
    const box = frame.getBoundingClientRect();
    const lines = (part: Picked) => {
      const range = rangeAt(body, part);
      return range ? linesOf(range, box) : [];
    };
    const chosen = picked ? lines(picked) : [];
    setLayout((was) => ({
      width: box.width,
      height: box.height,
      marks: marks.map((mark) => ({ ...mark, rects: lines(mark) })),
      picked: chosen.length > 0 ? chosen : was.picked,
      // Phones put their own Copy bar above the words, so ours goes under.
      below:
        matchMedia("(pointer: coarse)").matches ||
        (chosen[0]?.y ?? 0) + box.top < (asking ? 230 : 70),
    }));
  }, [marks, picked, asking]);

  useLayoutEffect(() => measure(), [measure]);
  useEffect(() => {
    const frame = root.current;
    if (!frame) {
      return;
    }
    const watch = new ResizeObserver(measure);
    watch.observe(frame);
    document.fonts?.ready.then(measure);
    return () => watch.disconnect();
  }, [measure]);

  // What the page starts with is given in words, so it is looked up once.
  const start = useRef({ defaultSelection, defaultMarks });
  useEffect(() => {
    const all = text.current?.textContent ?? "";
    const find = (words: string) => {
      const at = all.indexOf(words);
      return at < 0 ? null : { start: at, end: at + words.length };
    };
    setMarks(
      (start.current.defaultMarks ?? []).flatMap((mark) => {
        const place = find(mark.text);
        return place ? [{ ...place, color: mark.color }] : [];
      })
    );
    if (start.current.defaultSelection) {
      setPicked(find(start.current.defaultSelection));
    }
  }, []);

  const close = useCallback(() => {
    setPicked(null);
    setAsking(false);
    setCopied(false);
  }, []);

  const pick = useCallback((words: Picked) => {
    setAsking(false);
    setCopied(false);
    setPicked(words);
  }, []);
  useSelected({ text, menu, onPick: pick, onClear: close });

  const words = () =>
    picked && text.current
      ? (text.current.textContent ?? "").slice(picked.start, picked.end)
      : "";
  const current = picked
    ? marks.find((mark) => mark.start <= picked.start && mark.end >= picked.end)
    : undefined;

  const paint = (color: MarkColor) => {
    if (!picked) {
      return;
    }
    const off = current?.color === color;
    const place = current ?? picked;
    // A mark this one runs into keeps the part that sticks out.
    const next = marks.flatMap((mark) =>
      [
        { ...mark, end: Math.min(mark.end, place.start) },
        { ...mark, start: Math.max(mark.start, place.end) },
      ].filter((part) => part.end > part.start)
    );
    if (!off) {
      next.push({ start: place.start, end: place.end, color });
    }
    setMarks(next);
    onMarksChange?.(next);
    getSelection()?.removeAllRanges();
    close();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(words());
      setCopied(true);
      setTimeout(close, 800);
    } catch {
      // No clipboard here: the words stay selected for the reader to copy.
    }
  };

  /** A click on a mark picks the whole mark, to recolor or remove it. */
  const pickMark = (x: number, y: number) => {
    const box = root.current?.getBoundingClientRect();
    if (!(box && getSelection()?.isCollapsed)) {
      return;
    }
    const hit = layout.marks.find((mark) =>
      mark.rects.some(
        (rect) =>
          x - box.left >= rect.x &&
          x - box.left <= rect.x + rect.w &&
          y - box.top >= rect.y &&
          y - box.top <= rect.y + rect.h
      )
    );
    if (hit) {
      setPicked({ start: hit.start, end: hit.end });
    }
  };

  const { anchor, width, middle, left } = placeMenu(
    layout,
    asking ? ASK : MENU - (onAsk ? 0 : 72)
  );

  const arrows = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || asking) {
      return;
    }
    const keys = [...event.currentTarget.querySelectorAll("button")];
    const at = keys.indexOf(document.activeElement as HTMLButtonElement);
    event.preventDefault();
    keys[(at + step + keys.length) % keys.length]?.focus();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div {...props} className={cn("relative isolate", className)} ref={root}>
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <AnimatePresence>
            {layout.marks.map((mark) => (
              <motion.span
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
                key={`${mark.start}-${mark.end}-${mark.color}`}
              >
                <Strokes className={FILL[mark.color]} rects={mark.rects} />
              </motion.span>
            ))}
          </AnimatePresence>
          {/* Keeps the words picked while the field below has the focus. */}
          {picked &&
            layout.picked.map((rect, i) => (
              <span
                className="absolute rounded-[5px] bg-zinc-900/[0.13] dark:bg-white/20"
                // biome-ignore lint/suspicious/noArrayIndexKey: lines in reading order
                key={i}
                style={{
                  left: rect.x - 3,
                  top: rect.y - 1,
                  width: rect.w + 6,
                  height: rect.h + 2,
                }}
              />
            ))}
        </div>

        {/* biome-ignore lint/a11y/noStaticElementInteractions: selecting the words by keyboard opens the same menu */}
        {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: same */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: same */}
        <div
          className={cn(
            "selection:text-inherit",
            // Once the menu is up, the boxes behind the words show the pick.
            picked
              ? "selection:bg-transparent"
              : "selection:bg-zinc-900/[0.13] dark:selection:bg-white/20"
          )}
          onClick={(event) => pickMark(event.clientX, event.clientY)}
          ref={text}
        >
          {children}
        </div>

        <AnimatePresence>
          {picked && anchor && (
            <motion.div
              animate={{ opacity: 1, scale: 1, y: 0, left, width }}
              aria-label="Selected text"
              className="absolute z-20 rounded-[14px] bg-zinc-900 text-white shadow-[0_16px_40px_-12px_rgb(0_0_0/0.45)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_16px_40px_-12px_rgb(0_0_0/0.8)]"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{
                opacity: 0,
                scale: 0.92,
                y: layout.below ? -8 : 8,
                left,
                width,
              }}
              key={`${picked.start}-${picked.end}`}
              onKeyDown={arrows}
              onMouseDown={(event) => {
                // Pressing a button must not drop the selection.
                if (!(event.target as Element).closest("input")) {
                  event.preventDefault();
                }
              }}
              ref={menu}
              role={asking ? "dialog" : "toolbar"}
              style={{
                transformOrigin: `${middle - left}px ${layout.below ? "0%" : "100%"}`,
                ...(layout.below
                  ? { top: anchor.y + anchor.h + GAP }
                  : { bottom: layout.height - anchor.y + GAP }),
              }}
              transition={{ type: "spring", duration: 0.34, bounce: 0.14 }}
            >
              <motion.span
                animate={{
                  x: Math.max(16, Math.min(middle - left, width - 16)) - 6,
                }}
                aria-hidden
                className={cn(
                  "absolute left-0",
                  layout.below ? "-top-1" : "-bottom-1"
                )}
                initial={false}
                transition={{ type: "spring", duration: 0.34, bounce: 0.14 }}
              >
                <span className="block size-3 rotate-45 rounded-[3px] bg-zinc-900 dark:bg-zinc-800" />
              </motion.span>
              {asking && onAsk ? (
                <motion.div
                  animate={{ opacity: 1 }}
                  className="relative overflow-hidden rounded-[inherit]"
                  initial={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  <AskPanel
                    ask={(question) => onAsk(question, words())}
                    onClose={close}
                    questions={questions}
                  />
                </motion.div>
              ) : (
                <div className="relative flex items-center p-1">
                  <Highlighter
                    aria-hidden
                    className="mx-2 size-4 shrink-0 text-zinc-400"
                  />
                  {COLORS.map((color) => {
                    const on = current?.color === color;
                    return (
                      <button
                        aria-label={
                          on ? `Remove ${color} mark` : `Mark ${color}`
                        }
                        aria-pressed={on}
                        className={cn(KEY, "w-8")}
                        key={color}
                        onClick={() => paint(color)}
                        type="button"
                      >
                        <span
                          className={cn(
                            "flex size-[18px] items-center justify-center rounded-full text-zinc-900",
                            DOT[color]
                          )}
                        >
                          {on && (
                            <X aria-hidden className="size-3" strokeWidth={3} />
                          )}
                        </span>
                      </button>
                    );
                  })}
                  <span className="mx-1 h-5 w-px bg-white/15" />
                  <button
                    aria-label={copied ? "Copied" : "Copy"}
                    className={cn(KEY, "w-9")}
                    onClick={copy}
                    type="button"
                  >
                    {copied ? (
                      <Check aria-hidden className="size-4 text-lime-300" />
                    ) : (
                      <Copy aria-hidden className="size-4" />
                    )}
                  </button>
                  {onAsk && (
                    <button
                      className={cn(
                        KEY,
                        "flex-1 whitespace-nowrap px-2.5 font-medium text-[13px]"
                      )}
                      onClick={() => setAsking(true)}
                      type="button"
                    >
                      Ask AI
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

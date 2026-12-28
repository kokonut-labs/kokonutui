"use client";

/**
 * @author: @kokonutui
 * @description: AI Token Alternatives
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, RotateCcw, X } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface TokenOption {
  text: string;
  /** How likely the model was to pick this word, from 0 to 1. */
  p: number;
}

export interface TokenSlot {
  id: string;
  /** Most likely first. The first one is what the model wrote. */
  options: TokenOption[];
}

/**
 * Plain text, plain text with the model's probability for it, or a word the
 * model nearly wrote differently.
 */
export type AnswerPiece =
  | string
  | { text: string; p: number }
  | { slot: string };

/** An answer, with its own slots when they change from one take to the next. */
export type ComposedAnswer =
  | AnswerPiece[]
  | { pieces: AnswerPiece[]; slots: TokenSlot[] };

export interface AITokenAlternativesProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** The words with alternatives. `compose` can return new ones instead. */
  slots?: TokenSlot[];
  /**
   * Builds the answer from the word picked in each slot. Return it or a
   * Promise of it: after a pick, the words up to that one stay and the rest
   * is written again once it arrives. `signal` aborts when another pick
   * replaces this one. Throw and the answer shows the error's message.
   */
  compose?: (
    choice: Record<string, string>,
    signal: AbortSignal
  ) => ComposedAnswer | Promise<ComposedAnswer>;
  className?: string;
}

/** One token of an OpenAI-style `logprobs.content` list. */
export interface LogprobToken {
  token: string;
  logprob: number;
  top_logprobs?: { token: string; logprob: number }[];
}

interface Token {
  key: string;
  /** Whitespace before the word, kept outside the button. */
  lead: string;
  word: string;
  /** How likely the model found it, when known. */
  p?: number;
  slot?: string;
}

interface Open {
  slot: string;
  x: number;
  y: number;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MENU_WIDTH = 268;
/** Above this, a word counts as certain and gets no colour. */
const SURE = 0.82;
const TOKEN_PATTERN = /\s+|[^\s,.?!]+|[,.?!]/g;
const SPACE = /^\s+$/;

const DEMO_SLOTS: TokenSlot[] = [
  {
    id: "greet",
    options: [
      { text: "Sure", p: 0.58 },
      { text: "Yes", p: 0.23 },
      { text: "Good call", p: 0.12 },
    ],
  },
  {
    id: "day",
    options: [
      { text: "Thursday", p: 0.41 },
      { text: "Friday", p: 0.34 },
      { text: "next Monday", p: 0.17 },
    ],
  },
  {
    id: "time",
    options: [
      { text: "2pm", p: 0.38 },
      { text: "10am", p: 0.31 },
      { text: "after lunch", p: 0.22 },
    ],
  },
  {
    id: "length",
    options: [
      { text: "30 minutes", p: 0.52 },
      { text: "an hour", p: 0.29 },
      { text: "15 minutes", p: 0.13 },
    ],
  },
];

const dayReason: Record<string, string> = {
  Friday: " since the build lands Thursday night.",
  "next Monday": ", so we get the weekend to fix the last bugs.",
};

const demoCompose = (c: Record<string, string>): AnswerPiece[] => [
  { slot: "greet" },
  ", ",
  { slot: "day" },
  " works better for me",
  dayReason[c.day] ?? ", and it gives design a day to finish the flows.",
  " Want to do ",
  { slot: "time" },
  c.time === "after lunch" ? " when everyone is back" : "",
  "? Let's keep it to ",
  { slot: "length" },
  c.length === "15 minutes"
    ? " and only go through the blockers."
    : " and walk through the launch checklist together.",
];

/** Words the model was less sure of, so the confidence view has texture. */
const SOFT: Record<string, number> = {
  design: 0.62,
  flows: 0.71,
  build: 0.68,
  bugs: 0.64,
  blockers: 0.6,
  checklist: 0.57,
  together: 0.74,
  everyone: 0.7,
};

/** A steady, high probability for a plain word, so renders match. */
const plainP = (word: string, index: number) => {
  if (SOFT[word] !== undefined) {
    return SOFT[word];
  }
  let h = index * 31;
  for (const ch of word) {
    h = (h * 33 + ch.charCodeAt(0)) % 997;
  }
  return 0.86 + (h % 13) / 100;
};

const LEADING_SPACE = /^\s+/;
const WORDLIKE = /\p{L}/u;

/**
 * Turns a model's logprobs into an answer: each token where another word was
 * at least `minAlternative` likely becomes a slot with those words.
 */
export function fromLogprobs(
  content: LogprobToken[],
  { minAlternative = 0.08, maxOptions = 4 } = {}
): { pieces: AnswerPiece[]; slots: TokenSlot[] } {
  const pieces: AnswerPiece[] = [];
  const slots: TokenSlot[] = [];
  content.forEach((t, i) => {
    const p = Math.exp(t.logprob);
    const lead = t.token.match(LEADING_SPACE)?.[0] ?? "";
    const word = t.token.slice(lead.length);
    const others = (t.top_logprobs ?? [])
      .map((o) => ({ text: o.token.trim(), p: Math.exp(o.logprob) }))
      .filter((o) => o.text && o.text !== word && o.p >= minAlternative);
    if (!WORDLIKE.test(word) || others.length === 0) {
      pieces.push({ text: t.token, p });
      return;
    }
    const id = `t${i}`;
    if (lead) {
      pieces.push(lead);
    }
    pieces.push({ slot: id });
    slots.push({
      id,
      options: [{ text: word, p }, ...others].slice(0, maxOptions),
    });
  });
  return { pieces, slots };
}

const normalize = (answer: ComposedAnswer, fallback: TokenSlot[]) =>
  Array.isArray(answer)
    ? { pieces: answer, slots: fallback }
    : { pieces: answer.pieces, slots: answer.slots };

const reasonOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "Couldn’t write the rest. Try another word.";

/** A piece's text and known probability, or null for a slot. */
const plainText = (piece: AnswerPiece): [string, number?] | null => {
  if (typeof piece === "string") {
    return [piece];
  }
  return "text" in piece ? [piece.text, piece.p] : null;
};

const tokenize = (
  pieces: AnswerPiece[],
  choice: Record<string, string>,
  slots: TokenSlot[],
  isDemo: boolean
) => {
  const tokens: Token[] = [];
  let lead = "";
  const push = (word: string, p?: number, slot?: string) => {
    const index = tokens.length;
    tokens.push({ key: `${index}:${word}`, lead, word, p, slot });
    lead = "";
  };
  for (const piece of pieces) {
    const plain = plainText(piece);
    if (plain) {
      const [text, known] = plain;
      for (const part of text.match(TOKEN_PATTERN) ?? []) {
        if (SPACE.test(part)) {
          lead += part;
        } else {
          push(
            part,
            known ?? (isDemo ? plainP(part, tokens.length) : undefined)
          );
        }
      }
      continue;
    }
    const id = (piece as { slot: string }).slot;
    const slot = slots.find((s) => s.id === id);
    const picked =
      slot?.options.find((o) => o.text === choice[id]) ?? slot?.options[0];
    if (picked) {
      push(picked.text, picked.p, id);
    }
  }
  return tokens;
};

/**
 * The word a slot shows: the pick while the slot still offers it, else its
 * first option.
 */
const wordOf = (slot: TokenSlot | undefined, choice: Record<string, string>) =>
  (slot?.options.find((o) => o.text === choice[slot.id]) ?? slot?.options[0])
    ?.text ?? "";

const defaults = (slots: TokenSlot[]) =>
  Object.fromEntries(slots.map((s) => [s.id, s.options[0]?.text ?? ""]));

/**
 * The answer for the current choice. A Promise holds the old answer (cut at
 * `keep` words by the caller) until the new one lands.
 */
function useAnswer(
  compose: NonNullable<AITokenAlternativesProps["compose"]>,
  choice: Record<string, string>,
  fallback: TokenSlot[]
) {
  const [answer, setAnswer] = useState<{
    pieces: AnswerPiece[];
    slots: TokenSlot[];
  }>({ pieces: [], slots: fallback });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const composeRef = useRef(compose);
  composeRef.current = compose;

  useEffect(() => {
    const controller = new AbortController();
    let result: ReturnType<typeof compose>;
    try {
      result = composeRef.current(choice, controller.signal);
    } catch (e) {
      setError(reasonOf(e));
      setLoading(false);
      return;
    }
    setError(undefined);
    if (!(result instanceof Promise)) {
      setAnswer(normalize(result, fallback));
      setLoading(false);
      return;
    }
    setLoading(true);
    result.then(
      (next) => {
        if (!controller.signal.aborted) {
          setAnswer(normalize(next, fallback));
          setLoading(false);
        }
      },
      (e: unknown) => {
        if (!controller.signal.aborted) {
          setError(reasonOf(e));
          setLoading(false);
        }
      }
    );
    return () => controller.abort();
  }, [choice, fallback]);

  return { ...answer, loading, error };
}

export default function AITokenAlternatives({
  prompt,
  slots: slotsProp,
  compose: composeProp,
  className,
  ...props
}: AITokenAlternativesProps) {
  const isDemo = composeProp === undefined;
  const compose = composeProp ?? demoCompose;
  const shownPrompt = isDemo
    ? (prompt ??
      "Sam wants to push the launch review. Can you draft a quick reply?")
    : prompt;
  const reduceMotion = useReducedMotion();
  const [startSlots] = useState(() => slotsProp ?? (isDemo ? DEMO_SLOTS : []));
  const [choice, setChoice] = useState(() => defaults(startSlots));
  const answer = useAnswer(compose, choice, startSlots);
  const { slots } = answer;
  // Words up to the last pick stay while the rest is being written again.
  const [keep, setKeep] = useState(0);
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState<Open | null>(null);
  const [heat, setHeat] = useState(true);
  // Only a rewrite the user asked for is announced, not the first answer.
  const [edited, setEdited] = useState(false);
  const answerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  /** Holds the height while a rewrite streams, so the card does not jump. */
  const [minHeight, setMinHeight] = useState<number>();
  const tokenRefs = useRef(new Map<string, HTMLButtonElement>());

  const tokens = useMemo(
    () => tokenize(answer.pieces, choice, slots, isDemo),
    [answer.pieces, choice, slots, isDemo]
  );
  const waiting = answer.loading;
  // While the rest is on its way, or failed to come, only the kept words show.
  const cut = waiting || Boolean(answer.error);
  const visible = cut ? Math.min(shown, keep) : shown;
  const streaming = waiting || (!cut && shown < tokens.length);

  // Stream the answer in a word at a time.
  useEffect(() => {
    if (!streaming || waiting) {
      return;
    }
    if (reduceMotion) {
      setShown(tokens.length);
      return;
    }
    const word = tokens[shown]?.word ?? "";
    const id = setTimeout(
      () => setShown((n) => n + 1),
      26 + Math.min(40, word.length * 6)
    );
    return () => clearTimeout(id);
  }, [shown, streaming, waiting, tokens, reduceMotion]);

  const pick = useCallback(
    (slotId: string, text: string) => {
      const index = tokens.findIndex((t) => t.slot === slotId);
      setOpen(null);
      // The list unmounts, so focus goes back to the word either way.
      requestAnimationFrame(() =>
        tokenRefs.current.get(slotId)?.focus({ preventScroll: true })
      );
      const slot = slots.find((s) => s.id === slotId);
      // Picking the same word again is how a failed rewrite is retried.
      if (wordOf(slot, choice) === text && !answer.error) {
        return;
      }
      setMinHeight(textRef.current?.offsetHeight);
      setEdited(true);
      setChoice((c) => ({ ...c, [slotId]: text }));
      // Keep everything up to the new word, then write the rest again.
      setShown(index + 1);
      setKeep(index + 1);
    },
    [choice, tokens, slots, answer.error]
  );

  const toggle = (token: Token) => {
    const slotId = token.slot;
    const button = slotId ? tokenRefs.current.get(slotId) : undefined;
    const box = answerRef.current;
    if (!(slotId && button && box)) {
      return;
    }
    if (open?.slot === slotId) {
      setOpen(null);
      return;
    }
    const b = button.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    setOpen({
      slot: slotId,
      x: Math.max(0, Math.min(b.left - r.left - 10, r.width - MENU_WIDTH)),
      y: b.bottom - r.top + 6,
    });
  };

  const close = useCallback(() => {
    const slotId = open?.slot;
    setOpen(null);
    if (slotId) {
      tokenRefs.current.get(slotId)?.focus({ preventScroll: true });
    }
  }, [open]);

  // Click anywhere else closes the list.
  useEffect(() => {
    if (!open) {
      return;
    }
    const onDown = (event: PointerEvent) => {
      // A press on a word with alternatives opens its own list, or closes it.
      const target = event.target as Element;
      const own = target.closest('[role="listbox"], [aria-haspopup="listbox"]');
      if (!(own && answerRef.current?.contains(own))) {
        setOpen(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const edits = slots.filter((s) => wordOf(s, choice) !== s.options[0]?.text);
  const openSlot = slots.find((s) => s.id === open?.slot);

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={streaming ? "streaming" : "idle"}
        {...props}
        className={cn(
          "mx-auto w-full max-w-[520px] rounded-[28px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
      >
        {shownPrompt ? (
          <div className="flex justify-end px-5 pt-5">
            <p className="max-w-[85%] text-pretty rounded-[20px] bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-950 leading-5 dark:bg-zinc-800 dark:text-white">
              {shownPrompt}
            </p>
          </div>
        ) : null}

        <div className="relative px-5 pt-5 pb-6" ref={answerRef}>
          <div className="grid">
            {/* The whole answer, unseen, so the card is full height at once. */}
            <p
              aria-hidden="true"
              className={cn(ANSWER, "invisible select-none [grid-area:1/1]")}
            >
              {tokens.map((t) => t.lead + (t.slot ? glue(t.word) : t.word))}
            </p>
            <p
              className={cn(
                ANSWER,
                "text-zinc-950 [grid-area:1/1] dark:text-white"
              )}
              ref={textRef}
              style={{ minHeight: streaming ? minHeight : undefined }}
            >
              {tokens.slice(0, visible).map((token) => (
                <TokenView
                  active={open?.slot === token.slot && Boolean(token.slot)}
                  edited={
                    Boolean(token.slot) &&
                    edits.some((s) => s.id === token.slot)
                  }
                  heat={heat}
                  key={token.key}
                  onToggle={() => toggle(token)}
                  ref={(el) => {
                    if (token.slot && el) {
                      tokenRefs.current.set(token.slot, el);
                    }
                  }}
                  token={token}
                />
              ))}
              {streaming && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-[18px] w-[7px] translate-y-[3px] animate-pulse rounded-[2px] bg-zinc-800 motion-reduce:animate-none dark:bg-zinc-200"
                />
              )}
            </p>
          </div>
          {answer.error ? (
            <p
              className="mt-2 text-[12.5px] text-rose-600 dark:text-rose-400"
              role="alert"
            >
              {answer.error}
            </p>
          ) : null}

          <AnimatePresence>
            {open && openSlot && (
              <Alternatives
                current={wordOf(openSlot, choice)}
                key={openSlot.id}
                onClose={close}
                onPick={(text) => pick(openSlot.id, text)}
                slot={openSlot}
                x={open.x}
                y={open.y}
              />
            )}
          </AnimatePresence>
        </div>

        <footer className="flex min-h-14 flex-wrap items-center gap-2 border-zinc-950/[0.06] border-t px-5 py-2.5 dark:border-white/[0.08]">
          <HeatSwitch on={heat} onToggle={() => setHeat((h) => !h)} />
          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto sm:justify-end">
            {edits.length === 0 ? (
              <p className="text-[14px] text-zinc-500 dark:text-zinc-400">
                Tap a dotted word to change it
              </p>
            ) : (
              <EditChips
                choice={choice}
                edits={edits}
                onReset={() => {
                  const first = tokens.findIndex(
                    (t) => t.slot && edits.some((s) => s.id === t.slot)
                  );
                  setMinHeight(textRef.current?.offsetHeight);
                  setEdited(true);
                  setChoice(defaults(slots));
                  // Like a pick: the word itself lands at once, the rest
                  // is written again.
                  setShown(first + 1);
                  setKeep(first + 1);
                  // Reset leaves with the chips; focus goes to the first
                  // word that changed back.
                  const slot = tokens[first]?.slot;
                  requestAnimationFrame(() => {
                    if (slot) {
                      tokenRefs.current
                        .get(slot)
                        ?.focus({ preventScroll: true });
                    }
                  });
                }}
                onRevert={(slot) => pick(slot.id, slot.options[0].text)}
              />
            )}
          </div>
        </footer>
        <p aria-live="polite" className="sr-only">
          {edited && !streaming ? "Answer updated" : ""}
        </p>
      </div>
    </MotionConfig>
  );
}

const ANSWER = "text-[17px] leading-[34px]";

/** Words picked together stay on one line, like the button they sit in. */
const glue = (word: string) => word.replaceAll(" ", "\u00a0");

/** The less sure the model was, the warmer the word. Sure words stay plain. */
const warm = (p = 1) => {
  const doubt = Math.min(1, Math.max(0, (SURE - p) / (SURE - 0.35)));
  return doubt > 0
    ? `rgb(234 88 12 / ${(0.07 + doubt * 0.27).toFixed(3)})`
    : undefined;
};

function TokenView({
  token,
  heat,
  active,
  edited,
  onToggle,
  ref,
}: {
  token: Token;
  heat: boolean;
  active: boolean;
  edited: boolean;
  onToggle: () => void;
  ref: (el: HTMLButtonElement | null) => void;
}) {
  const style = { backgroundColor: heat ? warm(token.p) : undefined };
  const enter = {
    initial: { opacity: 0, filter: "blur(3px)" },
    animate: { opacity: 1, filter: "blur(0px)" },
    transition: { duration: 0.28, ease: EASE_OUT },
  };

  if (!token.slot) {
    return (
      <>
        {token.lead}
        <motion.span
          {...enter}
          className="-mx-0.5 rounded-[6px] px-0.5 py-[3px] transition-[background-color] duration-300 [box-decoration-break:clone]"
          style={style}
        >
          {token.word}
        </motion.span>
      </>
    );
  }

  return (
    <>
      {token.lead}
      <motion.button
        {...enter}
        aria-expanded={active}
        aria-haspopup="listbox"
        aria-label={`${token.word}, ${Math.round((token.p ?? 0) * 100)}% likely. Show alternatives`}
        className={cn(
          "-mx-1 cursor-pointer rounded-[8px] px-1 leading-[26px] underline decoration-[1.5px] underline-offset-[5px] outline-none transition-[background-color,box-shadow,text-decoration-color] duration-150 [box-decoration-break:clone] focus-visible:ring-2 focus-visible:ring-orange-600/60",
          edited
            ? "decoration-orange-600 decoration-solid dark:decoration-orange-400"
            : "decoration-orange-700/50 decoration-dotted dark:decoration-orange-300/60",
          active
            ? "shadow-[0_0_0_1.5px_rgb(234_88_12/0.7)]"
            : "hover:shadow-[0_0_0_1.5px_rgb(234_88_12/0.35)]"
        )}
        onClick={onToggle}
        ref={ref}
        style={style}
        type="button"
      >
        {token.word}
      </motion.button>
    </>
  );
}

function Alternatives({
  slot,
  current,
  x,
  y,
  onPick,
  onClose,
}: {
  slot: TokenSlot;
  current: string;
  x: number;
  y: number;
  onPick: (text: string) => void;
  onClose: () => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const options = [...slot.options].sort((a, b) => b.p - a.p);

  useEffect(() => {
    const selected = listRef.current?.querySelector<HTMLButtonElement>(
      '[aria-selected="true"]'
    );
    selected?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...(listRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="option"]'
      ) ?? []),
    ];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      items.at((at + step + items.length) % items.length)?.focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <motion.div
      animate={{ opacity: 1, scale: 1, y: 0 }}
      aria-label="Other words the model considered"
      className="absolute z-20 origin-top-left rounded-[22px] bg-white p-2 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)] ring-1 ring-black/[0.08] dark:bg-zinc-800 dark:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.7)] dark:ring-white/10"
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      initial={{ opacity: 0, scale: 0.97, y: -4 }}
      onKeyDown={onKeyDown}
      ref={listRef}
      role="listbox"
      style={{ left: x, top: y, width: MENU_WIDTH }}
      transition={{ duration: 0.16, ease: EASE_OUT }}
    >
      <p className="px-2.5 pt-1 pb-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
        Words it weighed here
      </p>
      {options.map((option) => {
        const selected = option.text === current;
        return (
          <button
            aria-selected={selected}
            className="flex w-full items-center gap-2.5 rounded-[14px] px-2.5 py-2.5 text-left outline-none transition-colors duration-100 hover:bg-zinc-100 focus-visible:bg-zinc-100 dark:focus-visible:bg-white/[0.07] dark:hover:bg-white/[0.07]"
            key={option.text}
            onClick={() => onPick(option.text)}
            role="option"
            type="button"
          >
            <span
              className="min-w-0 flex-1 truncate font-medium text-[15px] text-zinc-950 leading-5 dark:text-white"
              title={option.text}
            >
              {option.text}
            </span>
            <span className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-zinc-900/[0.07] dark:bg-white/10">
              <motion.span
                animate={{ scaleX: option.p }}
                className={cn(
                  "block h-full origin-left rounded-full",
                  selected
                    ? "bg-orange-600 dark:bg-orange-400"
                    : "bg-zinc-400 dark:bg-zinc-500"
                )}
                initial={{ scaleX: 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              />
            </span>
            <span className="w-9 shrink-0 text-right text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {Math.round(option.p * 100)}%
            </span>
            <Check
              aria-hidden="true"
              className={cn(
                "size-3.5 shrink-0 text-zinc-900 dark:text-zinc-100",
                !selected && "invisible"
              )}
            />
          </button>
        );
      })}
    </motion.div>
  );
}

/** Turns the colours on and off, and says what they mean while they're on. */
function HeatSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      aria-checked={on}
      aria-label="Show how sure the model was"
      className="relative flex items-center gap-2.5 rounded-full text-[14px] text-zinc-600 outline-none after:absolute after:-inset-2 focus-visible:ring-2 focus-visible:ring-orange-600/60 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:text-zinc-300 dark:focus-visible:ring-offset-zinc-900"
      onClick={onToggle}
      role="switch"
      type="button"
    >
      <span
        className={cn(
          "relative h-6 w-10 rounded-full transition-colors duration-200",
          on ? "bg-orange-600" : "bg-zinc-300 dark:bg-zinc-600"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            on && "translate-x-4"
          )}
        />
      </span>
      Less sure, warmer
    </button>
  );
}

function EditChips({
  edits,
  choice,
  onRevert,
  onReset,
}: {
  edits: TokenSlot[];
  choice: Record<string, string>;
  onRevert: (slot: TokenSlot) => void;
  onReset: () => void;
}) {
  return (
    <>
      <AnimatePresence initial={false} mode="popLayout">
        {edits.map((slot) => (
          <motion.span
            animate={{ opacity: 1 }}
            className="flex h-8 items-center gap-1.5 rounded-full bg-zinc-100 pr-1 pl-3 text-[13px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key={slot.id}
            layout
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <span className="text-zinc-500 line-through decoration-zinc-400/70 dark:text-zinc-400">
              {slot.options[0].text}
            </span>
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {choice[slot.id]}
            </span>
            <button
              aria-label={`Back to ${slot.options[0].text}`}
              className="relative flex size-6 items-center justify-center rounded-full text-zinc-500 transition-colors duration-100 after:absolute after:-inset-1.5 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              onClick={() => onRevert(slot)}
              type="button"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      {edits.length > 1 && (
        <button
          className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[13px] text-zinc-500 transition-colors duration-100 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white"
          onClick={onReset}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          Reset
        </button>
      )}
    </>
  );
}

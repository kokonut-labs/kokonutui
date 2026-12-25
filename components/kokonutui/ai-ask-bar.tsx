"use client";

/**
 * @author: @kokonutui
 * @description: AI Ask Bar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, ChevronDown, MessageCircleQuestion } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AskExchange {
  id: string;
  question: string;
  /** The answer so far. Empty while the model thinks. */
  answer: string;
}

/** The AI SDK's `useChat` status, so it can be passed straight in. */
export type AskStatus = "ready" | "submitted" | "streaming" | "error";

export interface AIAskBarProps extends Omit<ComponentProps<"div">, "children"> {
  /** Questions and answers, oldest first. A demo answers when omitted. */
  exchanges?: AskExchange[];
  status?: AskStatus;
  onAsk?: (question: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Questions to start from. The ones already asked drop out. */
  suggestions?: string[];
  placeholder?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_MOVE = [0.32, 0.72, 0, 1] as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70";
const ROUND_BUTTON =
  "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150";

const DEMO: Record<string, string> = {
  "Can we arrive late?":
    "Yes. The door has a code, so you can come at any hour. We send it the morning you arrive, and leave the hall light on.",
  "Is there parking?":
    "There are two spaces behind the house, free for guests. In August they go early, so tell us when you book.",
  "Can the dog come?":
    "Dogs are welcome in the two garden rooms. There is no fee, and the beach five minutes away allows them all year.",
  "What’s for breakfast?":
    "Bread from the village, eggs, fruit and coffee, on the terrace from eight to eleven. It’s included in the price.",
};
const DEMO_QUESTIONS = Object.keys(DEMO);
const DEMO_FALLBACK =
  "The page doesn’t say, so I won’t guess. Write to the house and Inês will answer today.";

/** Answers from a short list until you pass `exchanges`. */
function useDemoAnswers() {
  const [exchanges, setExchanges] = useState<AskExchange[]>([]);
  const [status, setStatus] = useState<AskStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = (question: string) => {
    const id = `q${exchanges.length}`;
    const words = (DEMO[question] ?? DEMO_FALLBACK).split(" ");
    const write = (count: number) => {
      const answer = words.slice(0, count).join(" ");
      setExchanges((all) =>
        all.map((e) => (e.id === id ? { ...e, answer } : e))
      );
      setStatus(count < words.length ? "streaming" : "ready");
      if (count < words.length) {
        timer.current = setTimeout(() => write(count + 1), 55);
      }
    };
    setExchanges((all) => [...all, { id, question, answer: "" }]);
    setStatus("submitted");
    timer.current = setTimeout(() => write(1), 900);
  };
  return { exchanges, status, ask };
}

export default function AIAskBar({
  exchanges: exchangesProp,
  status: statusProp = "ready",
  onAsk,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  suggestions: suggestionsProp,
  placeholder: placeholderProp,
  className,
  ...props
}: AIAskBarProps) {
  const still = useReducedMotion() ?? false;
  const demo = useDemoAnswers();
  const isDemo = exchangesProp === undefined;
  const { exchanges, status } = isDemo
    ? demo
    : { exchanges: exchangesProp, status: statusProp };
  const suggestions = suggestionsProp ?? (isDemo ? DEMO_QUESTIONS : []);
  const placeholder =
    placeholderProp ?? (isDemo ? "Ask about the house" : "Ask about this page");
  const busy = status === "submitted" || status === "streaming";

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const [text, setText] = useState("");
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const change = (next: boolean) => {
    if (next !== open) {
      setOwnOpen(next);
      onOpenChange?.(next);
    }
  };
  const latest = useRef(change);
  useEffect(() => {
    latest.current = change;
  });

  // A press anywhere else puts it away.
  useEffect(() => {
    if (!open) {
      return;
    }
    const away = (e: globalThis.PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) {
        latest.current(false);
      }
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const ask = (value: string) => {
    const question = value.trim();
    if (question && !busy) {
      if (isDemo) {
        demo.ask(question);
      }
      onAsk?.(question);
      setText("");
      field.current?.focus({ preventScroll: true });
    }
  };

  const last = exchanges.at(-1);
  const asked = new Set(exchanges.map((e) => e.question));
  const left = suggestions.filter((s) => !asked.has(s)).slice(0, last ? 2 : 4);
  const canClose = open && !text;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-0 z-50 flex items-end justify-center p-3 text-zinc-900 sm:p-5 dark:text-zinc-100",
        className
      )}
      data-state={open ? "open" : "closed"}
      {...props}
    >
      {/* The page steps back while you read. */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-white/60 transition-opacity duration-300 dark:bg-zinc-950/60",
          !open && "opacity-0"
        )}
      />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Escape closes it from anywhere inside */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape closes it from anywhere inside */}
      <div
        className={cn(
          "pointer-events-auto relative flex max-h-full w-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_20px_50px_-18px_rgb(0_0_0/0.32)] transition-[max-width] duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_20px_50px_-18px_black]",
          open ? "max-w-[540px]" : "max-w-[340px]"
        )}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            change(false);
            field.current?.blur();
          }
        }}
        ref={bar}
      >
        <Grow open={open} still={still}>
          <Earlier exchanges={exchanges.slice(0, -1)} />
          <AnimatePresence initial={false} mode="popLayout">
            {last ? (
              <motion.div
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                // Your words leave the field and become the heading.
                initial={{ opacity: 0, transform: "translateY(36px)" }}
                key={last.id}
                transition={{ duration: still ? 0 : 0.36, ease: EASE_OUT }}
              >
                <h3 className="text-balance font-semibold text-[20px] leading-7 tracking-[-0.02em]">
                  {last.question}
                </h3>
                <Answer
                  failed={status === "error"}
                  still={still}
                  text={last.answer}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
          <div className={cn("-mx-3 mb-1", last && "mt-3")}>
            {left.map((question) => (
              <button
                className={cn(
                  "flex min-h-11 w-full items-center rounded-2xl px-3 text-left text-[15px] text-zinc-700 transition-[background-color,color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-inset disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white",
                  FOCUS
                )}
                disabled={busy}
                key={question}
                onClick={() => ask(question)}
                type="button"
              >
                {question}
              </button>
            ))}
          </div>
        </Grow>
        <form
          className="flex h-14 shrink-0 items-center gap-2 pr-2 pl-4"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <MessageCircleQuestion
            aria-hidden="true"
            className="size-5 shrink-0 text-teal-700 dark:text-teal-400"
            strokeWidth={1.7}
          />
          <input
            aria-label={placeholder}
            className="h-10 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
            onChange={(e) => setText(e.target.value)}
            onClick={() => change(true)}
            onFocus={() => change(true)}
            placeholder={last ? "Ask something else" : placeholder}
            ref={field}
            value={text}
          />
          {canClose ? (
            <button
              aria-label="Close"
              className={cn(
                ROUND_BUTTON,
                "text-zinc-500 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
                FOCUS
              )}
              onClick={() => change(false)}
              type="button"
            >
              <ChevronDown className="size-4" />
            </button>
          ) : (
            <button
              aria-label="Ask"
              className={cn(
                ROUND_BUTTON,
                "bg-zinc-900 text-white hover:bg-zinc-800 disabled:bg-zinc-100 disabled:text-zinc-400 dark:bg-white dark:text-zinc-900 dark:disabled:bg-white/[0.07] dark:disabled:text-zinc-500 dark:hover:bg-zinc-200",
                FOCUS
              )}
              disabled={!text.trim() || busy}
              type="submit"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

/** Opens upward to the height of what is in it. */
function Grow({
  open,
  still,
  children,
}: {
  open: boolean;
  still: boolean;
  children: ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const el = body.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div
      animate={{ height: open ? height : 0 }}
      className="min-h-0 overflow-y-auto overflow-x-hidden [scrollbar-width:none]"
      inert={!open}
      initial={false}
      transition={{ duration: still ? 0 : 0.36, ease: EASE_MOVE }}
    >
      <div className="px-5 pt-5 pb-1 sm:px-6" ref={body}>
        {children}
      </div>
    </motion.div>
  );
}

/** Past questions fold into one line each. */
function Earlier({ exchanges }: { exchanges: AskExchange[] }) {
  if (!exchanges.length) {
    return null;
  }
  return (
    <ul className="mb-4 space-y-1.5">
      {exchanges.map((e) => (
        <motion.li
          animate={{ opacity: 1 }}
          initial={{ opacity: 0 }}
          key={e.id}
          transition={{ duration: 0.3 }}
        >
          <details className="group">
            <summary
              className={cn(
                "flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md text-[14px] text-zinc-500 leading-6 transition-colors duration-150 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 [&::-webkit-details-marker]:hidden",
                FOCUS
              )}
            >
              {e.question}
              <ChevronDown
                aria-hidden="true"
                className="size-3.5 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="mt-1 mb-2 text-pretty text-[14px] leading-[21px]">
              {e.answer}
            </p>
          </details>
        </motion.li>
      ))}
    </ul>
  );
}

const LINES = [94, 86, 52];

/** Three lines wait for the words, so the bar opens once and stays put. */
function Answer({
  text,
  still,
  failed,
}: {
  text: string;
  still: boolean;
  failed: boolean;
}) {
  return (
    <div className="relative mt-2 min-h-[75px] text-[16px] text-zinc-700 leading-[25px] dark:text-zinc-300">
      <p aria-live="polite" className="text-pretty">
        {text
          ? text.split(" ").map((word, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: words in order
              <span key={i}>
                <motion.span
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  initial={still ? false : { opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.3 }}
                >
                  {word}
                </motion.span>{" "}
              </span>
            ))
          : null}
        {failed ? "That didn’t go through. Ask again." : null}
      </p>
      {text || failed ? null : (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex flex-col gap-[15px] pt-2"
        >
          {LINES.map((width, i) => (
            <motion.span
              animate={still ? {} : { opacity: [0.35, 1, 0.35] }}
              className="h-2.5 rounded-full bg-zinc-200/70 dark:bg-white/[0.09]"
              key={width}
              style={{ width: `${width}%` }}
              transition={{
                duration: 1.3,
                delay: i * 0.18,
                repeat: Number.POSITIVE_INFINITY,
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
}

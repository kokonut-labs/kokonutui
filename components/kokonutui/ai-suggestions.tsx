"use client";

/**
 * @author: @kokonutui
 * @description: AI Suggestions
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  ArrowUp,
  Footprints,
  Languages,
  Map as MapIcon,
  PenLine,
  RotateCcw,
} from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface Suggestion {
  /** The prompt that gets sent. */
  text: string;
  /** A short label for the chip, when the prompt is long. Defaults to `text`. */
  label?: string;
  icon?: ReactNode;
  /** A Tailwind text colour class for the icon, e.g. `text-emerald-600`. */
  tint?: string;
}

export interface AISuggestionsProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Prompts offered as chips. A demo conversation runs when omitted. */
  suggestions?: Suggestion[];
  /** Called with the prompt when a chip is picked or the composer sends. */
  onSend?: (text: string) => void;
  /** Shown above the chips in an empty chat. */
  greeting?: string;
  placeholder?: string;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SPRING = { type: "spring", duration: 0.5, bounce: 0.1 } as const;
const WORDS = /(\s+)/;
const DIGIT = /^Digit([1-9])$/;
const APPLE = /Mac|iPhone|iPad/;

const STARTERS: Suggestion[] = [
  {
    text: "Plan a slow Saturday in Seochon",
    icon: <MapIcon />,
    tint: "text-emerald-700 dark:text-emerald-400",
  },
  {
    text: "Find barefoot lifting shoes under ₩150,000",
    label: "Find barefoot lifting shoes",
    icon: <Footprints />,
    tint: "text-orange-600 dark:text-orange-400",
  },
  {
    text: "Translate my lease into plain English",
    icon: <Languages />,
    tint: "text-sky-600 dark:text-sky-400",
  },
  {
    text: "Draft a reply to my landlord about the deposit",
    label: "Draft a reply to my landlord",
    icon: <PenLine />,
    tint: "text-violet-600 dark:text-violet-400",
  },
];

const FOLLOW_UPS: Suggestion[] = [
  { text: "Make it work if it rains" },
  { text: "Add a Korean barbecue dinner" },
  { text: "Keep it under ₩50,000" },
];

const DEMO_REPLY =
  "Start late with coffee on Nuha-ro, walk up Suseong-dong Valley before noon, then spend the afternoon in the bookshops on Jahamun-ro. Everything is within twenty minutes on foot.";

const keyOf = (s: Suggestion) => s.text;

interface Turn {
  id: number;
  prompt: Suggestion;
  /** The chip it came from, so the bubble can grow out of it. */
  from?: string;
}

/** The demo's conversation: one canned reply that streams in, then follow-ups. */
function useDemo() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [reply, setReply] = useState("");
  const [streaming, setStreaming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );

  const send = (prompt: Suggestion, from?: string) => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    setTurns([{ id: Date.now(), prompt, from }]);
    setReply("");
    setStreaming(true);
    const words = DEMO_REPLY.split(WORDS);
    let shown = 0;
    const tick = () => {
      shown = Math.min(words.length, shown + 3);
      setReply(words.slice(0, shown).join(""));
      if (shown < words.length) {
        timer.current = setTimeout(tick, 55);
      } else {
        setStreaming(false);
      }
    };
    timer.current = setTimeout(tick, 650);
  };

  const reset = () => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    setTurns([]);
    setReply("");
    setStreaming(false);
  };

  return { turns, reply, streaming, send, reset };
}

export default function AISuggestions({
  suggestions: suggestionsProp,
  onSend,
  greeting = "What can I help with?",
  placeholder = "Ask anything",
  className,
  ...props
}: AISuggestionsProps) {
  const group = useId();
  const isDemo = suggestionsProp === undefined;
  const demo = useDemo();
  const [hovered, setHovered] = useState<Suggestion | null>(null);
  const [value, setValue] = useState("");

  const turn = demo.turns.at(-1);
  let suggestions = suggestionsProp ?? STARTERS;
  if (isDemo && turn) {
    suggestions = demo.streaming ? [] : FOLLOW_UPS;
  }

  const send = (prompt: Suggestion, from?: string) => {
    setHovered(null);
    setValue("");
    if (isDemo) {
      demo.send(prompt, from);
    } else {
      onSend?.(prompt.text);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim()) {
      send({ text: value.trim() });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={group}>
        <div
          data-state={turn ? "chatting" : "empty"}
          {...props}
          className={cn(
            "group/sugg flex min-h-[340px] w-full max-w-md flex-col justify-end gap-4",
            className
          )}
        >
          {isDemo && turn ? (
            <DemoTurn
              onReset={demo.reset}
              reply={demo.reply}
              streaming={demo.streaming}
              turn={turn}
            />
          ) : (
            <motion.p
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
              initial={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Orb />
              {greeting}
            </motion.p>
          )}

          <Chips
            followUp={Boolean(isDemo && turn)}
            onHover={setHovered}
            onPick={send}
            suggestions={suggestions}
          />

          <form
            className={cn(
              "relative flex h-12 items-center gap-2 rounded-full bg-white pr-2 pl-4 ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:ring-white/[0.08]",
              "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)]",
              "transition-shadow duration-200 has-[input:focus-visible]:shadow-[0_0_0_4px_rgb(139_92_246/0.12),0_12px_32px_-16px_rgb(0_0_0/0.2)] has-[input:focus-visible]:ring-violet-500/40 dark:has-[input:focus-visible]:shadow-[0_0_0_4px_rgb(167_139_250/0.14)] dark:has-[input:focus-visible]:ring-violet-400/40"
            )}
            onSubmit={submit}
          >
            <span className="relative min-w-0 flex-1">
              <input
                aria-label="Message"
                className="w-full bg-transparent text-[14px] text-zinc-900 outline-hidden placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 [@media(pointer:coarse)]:text-base"
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  // ⌥1 to ⌥9 (Alt elsewhere) pick the chip with that number.
                  // e.code, because ⌥ changes the character on a Mac.
                  const digit = DIGIT.exec(e.code);
                  const pick = digit
                    ? suggestions[Number(digit[1]) - 1]
                    : undefined;
                  if (e.altKey && pick) {
                    e.preventDefault();
                    send(pick, keyOf(pick));
                  }
                }}
                placeholder={hovered && !value ? "" : placeholder}
                value={value}
              />
              {/* A chip under the pointer writes itself here as a preview. */}
              <Ghost text={value ? null : (hovered?.text ?? null)} />
            </span>
            <button
              aria-label="Send message"
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full outline-hidden",
                "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:ring-2 focus-visible:ring-zinc-400/60",
                value.trim()
                  ? "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] hover:bg-zinc-800 active:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                  : "bg-black/5 text-black/30 dark:bg-white/10 dark:text-white/30"
              )}
              disabled={!value.trim()}
              type="submit"
            >
              <ArrowUp className="size-4" strokeWidth={2.25} />
            </button>
          </form>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

function Ghost({ text }: { text: string | null }) {
  return (
    <AnimatePresence>
      {text ? (
        <motion.span
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 flex max-w-full items-center truncate text-[14px] text-zinc-400 dark:text-zinc-500 [@media(pointer:coarse)]:text-base"
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
          initial={{ clipPath: "inset(0 100% 0 0)", opacity: 1 }}
          key={text}
          title={text}
          transition={{ duration: 0.28, ease: EASE_OUT }}
        >
          {text}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

/** True on Apple devices, where the pick key reads ⌥ instead of Alt. Starts
 * true so the server render matches, then checks once mounted. */
function useIsMac() {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(APPLE.test(navigator.userAgent));
  }, []);
  return mac;
}

function Chips({
  suggestions,
  followUp,
  onHover,
  onPick,
}: {
  suggestions: Suggestion[];
  followUp: boolean;
  onHover: (s: Suggestion | null) => void;
  onPick: (s: Suggestion, from: string) => void;
}) {
  const mac = useIsMac();
  return (
    <ul
      aria-label="Suggestions"
      className="flex min-h-8 flex-wrap gap-2"
      onPointerLeave={() => onHover(null)}
    >
      <AnimatePresence mode="popLayout">
        {suggestions.map((suggestion, i) => {
          const key = keyOf(suggestion);
          return (
            <motion.li
              animate={{
                opacity: 1,
                transform: "translateY(0px)",
                filter: "blur(0px)",
              }}
              className="list-none"
              exit={{
                opacity: 0,
                filter: "blur(2px)",
                transition: { duration: 0.15 },
              }}
              initial={{
                opacity: 0,
                transform: "translateY(6px)",
                filter: "blur(2px)",
              }}
              key={key}
              transition={{
                duration: 0.3,
                ease: EASE_OUT,
                delay: (followUp ? 0.15 : 0) + i * 0.05,
              }}
            >
              <motion.button
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] text-zinc-700 outline-hidden ring-1 ring-black/[0.07]",
                  "shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[background-color,color,box-shadow] duration-150 hover:text-zinc-950 hover:ring-black/[0.14] focus-visible:ring-2 focus-visible:ring-violet-500/50",
                  "dark:bg-white/[0.04] dark:text-zinc-300 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] dark:ring-white/[0.08] dark:hover:bg-white/[0.07] dark:hover:text-white dark:hover:ring-white/[0.16]"
                )}
                layoutId={`chip-${key}`}
                onBlur={() => onHover(null)}
                onClick={() => onPick(suggestion, key)}
                onFocus={() => onHover(suggestion)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") {
                    onHover(suggestion);
                  }
                }}
                style={{ borderRadius: 999 }}
                transition={SPRING}
                type="button"
              >
                {suggestion.icon ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-3.5 items-center justify-center [&_svg]:size-3.5",
                      suggestion.tint ?? "text-zinc-500 dark:text-zinc-400"
                    )}
                  >
                    {suggestion.icon}
                  </span>
                ) : null}
                {suggestion.label ?? suggestion.text}
                {i < 9 ? <Key mac={mac} n={i + 1} /> : null}
              </motion.button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

/**
 * The chip's number. It slides open while the composer has focus, where
 * pressing it picks the chip.
 */
function Key({ n, mac }: { n: number; mac: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="-mr-1 grid grid-cols-[0fr] transition-[grid-template-columns] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-has-[input:focus-visible]/sugg:grid-cols-[1fr] [@media(pointer:coarse)]:hidden"
    >
      <span className="overflow-hidden">
        <span className="ml-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-zinc-50 px-1 text-[10.5px] text-zinc-500 tabular-nums shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_0_rgb(0_0_0/0.06)] dark:bg-white/[0.05] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]">
          {mac ? `⌥${n}` : `Alt+${n}`}
        </span>
      </span>
    </span>
  );
}

/** A small ring of colour; it turns while a reply is on its way. */
function Orb({ spinning = false }: { spinning?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block size-4 align-middle"
    >
      <motion.span
        animate={spinning ? { rotate: 360 } : { rotate: 0 }}
        className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#a78bfa,#f472b6,#38bdf8,#34d399,#a78bfa)] [mask:radial-gradient(circle,transparent_52%,#000_56%)]"
        transition={
          spinning
            ? {
                duration: 1.4,
                ease: "linear",
                repeat: Number.POSITIVE_INFINITY,
              }
            : { duration: 0 }
        }
      />
    </span>
  );
}

/** The demo's single turn: the chip grown into a bubble, and the reply. */
function DemoTurn({
  turn,
  reply,
  streaming,
  onReset,
}: {
  turn: Turn;
  reply: string;
  streaming: boolean;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <button
          aria-label="Start over"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-zinc-500 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400/50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          onClick={onReset}
          type="button"
        >
          <RotateCcw className="size-3.5" />
        </button>
        <motion.p
          animate={{ opacity: 1 }}
          className="max-w-[85%] text-pretty bg-gradient-to-b from-zinc-50 to-zinc-100 px-3.5 py-2 text-[14px] text-zinc-800 leading-snug shadow-[inset_0_1px_0_rgb(255_255_255),0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05] dark:from-zinc-800 dark:to-zinc-800/80 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:ring-white/[0.06]"
          initial={turn.from ? false : { opacity: 0 }}
          layoutId={turn.from ? `chip-${turn.from}` : undefined}
          style={{ borderRadius: 20, borderBottomRightRadius: 6 }}
          transition={SPRING}
        >
          {turn.prompt.text}
        </motion.p>
      </div>
      <div className="min-h-[84px] text-pretty text-[15px] text-zinc-800 leading-7 dark:text-zinc-200">
        {reply || <Orb spinning />}
        {streaming && reply ? (
          <motion.span
            animate={{ opacity: [1, 0.45, 1] }}
            aria-hidden="true"
            className="ml-1 inline-block size-2 translate-y-[-1px] rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-500 align-middle shadow-[0_0_8px_rgb(168_85_247/0.6)]"
            transition={{
              duration: 1,
              ease: "easeInOut",
              repeat: Number.POSITIVE_INFINITY,
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

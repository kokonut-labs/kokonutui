"use client";

/**
 * @author: @kokonutui
 * @description: AI Dictation
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Check, Mic, X } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface DictationWord {
  id: string | number;
  /** The word as it was heard. */
  said: string;
  /** What to write instead. Empty takes the word out. */
  fixed?: string;
}

export interface AIDictationProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Words from your speech engine, oldest first. A demo speaks when omitted. */
  words?: DictationWord[];
  listening?: boolean;
  onListeningChange?: (listening: boolean) => void;
  /** Loudness now, from 0 to 1. Read on every frame, so keep it cheap. */
  getLevel?: () => number;
  onSend?: (text: string) => void;
  placeholder?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { duration: 0.2, ease: EASE_OUT } as const;
/** How long a crossed out word stays readable before it goes. */
const STRUCK_MS = 520;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";
const ROUND =
  "relative flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 after:absolute after:-inset-1 disabled:pointer-events-none";
const INK =
  "bg-zinc-900 text-white hover:bg-zinc-700 disabled:bg-zinc-100 disabled:text-zinc-400 dark:bg-white dark:text-zinc-900 dark:disabled:bg-white/[0.06] dark:disabled:text-zinc-500 dark:hover:bg-zinc-200";
const QUIET =
  "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100";
/** The words and the textarea share this, so one can stand in for the other. */
const TEXT = "px-2 pt-1 text-[17px] leading-7 tracking-[-0.006em]";

/** `after` is how many more words it takes to know the word was wrong. */
const DEMO: { said: string; fixed?: string; after?: number }[] = [
  { said: "Hey" },
  { said: "Sam," },
  { said: "um,", fixed: "" },
  { said: "can" },
  { said: "we" },
  { said: "move" },
  { said: "the" },
  { said: "the", fixed: "" },
  { said: "review" },
  { said: "to" },
  { said: "Tuesday,", fixed: "", after: 2 },
  { said: "no,", fixed: "" },
  { said: "Wednesday" },
  { said: "at" },
  { said: "three?", fixed: "3\u00a0pm?" },
  { said: "I’ll" },
  { said: "send" },
  { said: "the" },
  { said: "uh,", fixed: "" },
  { said: "deck" },
  { said: "before." },
];
const DEMO_STEPS = DEMO.length + 1;

const demoWords = (heard: number): DictationWord[] =>
  DEMO.slice(0, heard).map((word, i) => ({
    id: i,
    said: word.said,
    fixed: heard > i + (word.after ?? 1) ? word.fixed : undefined,
  }));

const PAUSE = /[,.?!]$/;
const wordMs = (word?: string) => {
  if (!word) {
    return 500;
  }
  return 170 + word.length * 24 + (PAUSE.test(word) ? 240 : 0);
};

const cleanText = (words: DictationWord[]) =>
  words
    .map((word) => word.fixed ?? word.said)
    .filter(Boolean)
    .join(" ");

/** Speaks the demo at talking pace. */
function useDemoSpeech(on: boolean, onEnd: () => void) {
  const [heard, setHeard] = useState(0);
  const last = useRef(0);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!on) {
      return;
    }
    const id = setTimeout(
      () => {
        if (heard < DEMO_STEPS) {
          last.current = performance.now();
          setHeard(heard + 1);
        } else {
          end.current();
        }
      },
      heard < DEMO_STEPS ? wordMs(DEMO[heard - 1]?.said) : 700
    );
    return () => clearTimeout(id);
  }, [on, heard]);

  // A burst for each word, with some grain in it.
  const level = useCallback(() => {
    const now = performance.now();
    const burst = Math.exp(-((now - last.current) / 210));
    const grain = 0.55 + 0.45 * Math.sin(now / 37) * Math.sin(now / 91);
    return 0.05 + 0.95 * burst * grain;
  }, []);
  return { words: demoWords(heard), restart: () => setHeard(0), level };
}

export default function AIDictation({
  words: wordsProp,
  listening: listeningProp,
  onListeningChange,
  getLevel,
  onSend,
  placeholder = "Write a message, or say it",
  className,
  ...props
}: AIDictationProps) {
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const seen = useInView(root, { amount: 0.6 });
  const isDemo = !wordsProp;

  const [listeningState, setListeningState] = useState(false);
  const listening = listeningProp ?? listeningState;
  const [text, setText] = useState("");
  const [original, setOriginal] = useState<DictationWord[]>([]);
  const [showOriginal, setShowOriginal] = useState(false);

  const setListening = (next: boolean) => {
    setListeningState(next);
    onListeningChange?.(next);
  };

  const finish = (byHand: boolean) => {
    setText(cleanText(words));
    setOriginal(words);
    setListening(false);
    if (byHand) {
      requestAnimationFrame(() => field.current?.focus());
    }
  };

  const demo = useDemoSpeech(isDemo && listening && seen, () => finish(false));
  const words = wordsProp ?? demo.words;

  const start = () => {
    demo.restart();
    setShowOriginal(false);
    setListening(true);
  };
  const cancel = () => {
    setListening(false);
    requestAnimationFrame(() => field.current?.focus());
  };

  // The demo says its line once, the first time it's on screen.
  const played = useRef(false);
  const begin = useRef(start);
  useEffect(() => {
    begin.current = start;
  });
  useEffect(() => {
    if (!(isDemo && seen) || played.current) {
      return;
    }
    const id = setTimeout(() => {
      played.current = true;
      begin.current();
    }, 900);
    return () => clearTimeout(id);
  }, [isDemo, seen]);

  const send = () => {
    const message = text.trim();
    if (!message) {
      return;
    }
    onSend?.(message);
    setText("");
    setOriginal([]);
    setShowOriginal(false);
    field.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send();
    }
  };

  const fixes = original.filter((word) => word.fixed !== undefined).length;
  const spoken = listening || showOriginal;

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[460px] rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
        ref={root}
      >
        <div className="relative h-[124px]">
          <textarea
            aria-label="Message"
            className={cn(
              "block size-full resize-none bg-transparent text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-400",
              TEXT,
              spoken && "invisible"
            )}
            onChange={(event) => {
              setText(event.target.value);
              // Edited by hand, it no longer matches what was said.
              setOriginal([]);
            }}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            ref={field}
            value={text}
          />
          {spoken && (
            <SpokenWords
              listening={listening}
              showAll={showOriginal}
              words={listening ? words : original}
            />
          )}
        </div>

        <div className="grid h-10 items-center">
          <AnimatePresence initial={false}>
            {listening ? (
              <motion.div
                animate={{ opacity: 1 }}
                className="col-start-1 row-start-1 flex items-center gap-3"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key="listening"
                transition={{ duration: 0.16, ease: EASE_OUT }}
              >
                <button
                  aria-label="Cancel dictation"
                  className={cn(ROUND, QUIET, FOCUS)}
                  onClick={cancel}
                  type="button"
                >
                  <X aria-hidden="true" className="size-[18px]" />
                </button>
                <Waveform active={seen} getLevel={getLevel ?? demo.level} />
                <button
                  aria-label="Finish dictation"
                  className={cn(ROUND, INK, FOCUS)}
                  onClick={() => finish(true)}
                  type="button"
                >
                  <Check aria-hidden="true" className="size-[18px]" />
                </button>
              </motion.div>
            ) : (
              <motion.div
                animate={{ opacity: 1 }}
                className="col-start-1 row-start-1 flex items-center justify-end gap-1.5"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key="typing"
                transition={{ duration: 0.16, ease: EASE_OUT }}
              >
                {fixes > 0 && (
                  <button
                    aria-pressed={showOriginal}
                    className={cn(
                      "mr-auto h-9 rounded-full px-3 font-medium text-[13px] tabular-nums transition-colors duration-150 aria-pressed:bg-zinc-100 aria-pressed:text-zinc-900 dark:aria-pressed:bg-white/[0.08] dark:aria-pressed:text-zinc-100",
                      QUIET,
                      FOCUS
                    )}
                    onClick={() => setShowOriginal(!showOriginal)}
                    type="button"
                  >
                    {fixes === 1 ? "1 fix" : `${fixes} fixes`}
                    <span aria-hidden="true" className="px-1.5 opacity-50">
                      ·
                    </span>
                    {showOriginal ? "Hide what I said" : "See what I said"}
                  </button>
                )}
                <button
                  aria-label="Dictate"
                  className={cn(ROUND, QUIET, FOCUS)}
                  onClick={start}
                  type="button"
                >
                  <Mic aria-hidden="true" className="size-[18px]" />
                </button>
                <button
                  aria-label="Send"
                  className={cn(ROUND, INK, FOCUS)}
                  disabled={!text.trim()}
                  onClick={send}
                  type="button"
                >
                  <ArrowUp aria-hidden="true" className="size-[18px]" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <output className="sr-only">{listening ? "Listening" : ""}</output>
      </div>
    </MotionConfig>
  );
}

interface Piece {
  key: string;
  text: string;
  struck: boolean;
  corrected: boolean;
}

/** Splits each word into what was heard and what is written instead. */
const toPieces = (
  words: DictationWord[],
  gone: ReadonlySet<string>,
  showAll: boolean
) =>
  words.flatMap((word): Piece[] => {
    const struck = word.fixed !== undefined;
    const pieces: Piece[] = [];
    if (!struck || showAll || !gone.has(`${word.id}`)) {
      pieces.push({
        key: `${word.id}`,
        text: word.said,
        struck,
        corrected: false,
      });
    }
    if (word.fixed) {
      pieces.push({
        key: `${word.id}-fixed`,
        text: word.fixed,
        struck: false,
        corrected: true,
      });
    }
    return pieces;
  });

/** Words land, the wrong ones are crossed out, and the rest close the gap. */
function SpokenWords({
  words,
  listening,
  showAll,
}: {
  words: DictationWord[];
  listening: boolean;
  showAll: boolean;
}) {
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set());
  // One string, so only a new fix starts the wait.
  const struck = words
    .filter((word) => word.fixed !== undefined)
    .map((word) => word.id)
    .join(" ");

  useEffect(() => {
    if (!struck) {
      return;
    }
    const id = setTimeout(() => setGone(new Set(struck.split(" "))), STRUCK_MS);
    return () => clearTimeout(id);
  }, [struck]);

  const pieces = toPieces(words, gone, showAll);
  const newest = pieces.at(-1)?.key;

  return (
    <p
      className={cn(
        "absolute inset-0 overflow-hidden text-zinc-900 dark:text-zinc-100",
        TEXT
      )}
    >
      <AnimatePresence initial={!showAll} mode="popLayout">
        {pieces.map((piece) => (
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className={cn(
              "relative mr-[0.26em] inline-block transition-colors duration-500",
              piece.struck && "text-zinc-500 dark:text-zinc-400",
              ((listening && piece.key === newest) ||
                (showAll && piece.corrected)) &&
                "text-emerald-700 dark:text-emerald-400"
            )}
            exit={{
              opacity: 0,
              filter: "blur(4px)",
              transition: { duration: 0.18 },
            }}
            initial={{ opacity: 0, filter: "blur(5px)" }}
            key={piece.key}
            layout="position"
            transition={{ duration: 0.28, ease: EASE_OUT, layout: GLIDE }}
          >
            {piece.struck ? (
              <s className="no-underline">{piece.text}</s>
            ) : (
              piece.text
            )}
            {piece.struck && <Strike />}
          </motion.span>
        ))}
        {listening && (
          <motion.span
            aria-hidden="true"
            className="inline-block h-[1.15em] w-[2px] translate-y-[0.2em] rounded-full bg-emerald-600 dark:bg-emerald-400"
            key="caret"
            layout="position"
            transition={{ layout: GLIDE }}
          />
        )}
      </AnimatePresence>
    </p>
  );
}

/** The line is drawn through the word, in the direction it's read. */
function Strike() {
  return (
    <motion.span
      animate={{ clipPath: "inset(0 0% 0 0)" }}
      aria-hidden="true"
      className="absolute inset-x-[-1px] top-[0.86em] h-[1.5px] bg-current"
      initial={{ clipPath: "inset(0 100% 0 0)" }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
    />
  );
}

const BAR = 2;
const STEP = 5;
const SAMPLE_MS = 70;

/** The last few seconds of sound. New bars come in on the right. */
function Waveform({
  getLevel,
  active,
}: {
  getLevel: () => number;
  active: boolean;
}) {
  const still = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const level = useRef(getLevel);
  useEffect(() => {
    level.current = getLevel;
  }, [getLevel]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!(active && el && ctx)) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    const width = el.clientWidth;
    const height = el.clientHeight;
    el.width = width * ratio;
    el.height = height * ratio;
    ctx.scale(ratio, ratio);
    const count = Math.ceil(width / STEP) + 1;
    const bars: number[] = new Array(count).fill(0);
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      id = requestAnimationFrame(tick);
      while (now - last >= SAMPLE_MS) {
        last += SAMPLE_MS;
        bars.shift();
        bars.push(Math.min(1, Math.max(0, level.current())));
      }
      const slide = still ? 0 : ((now - last) / SAMPLE_MS) * STEP;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(el).color;
      bars.forEach((bar, i) => {
        const x = i * STEP - slide;
        const tall = BAR + bar * (height - BAR);
        // The past thins out towards the left edge.
        ctx.globalAlpha = Math.min(1, x / (width * 0.4)) * 0.9;
        if (x > 0) {
          ctx.beginPath();
          ctx.roundRect(x, (height - tall) / 2, BAR, tall, BAR / 2);
          ctx.fill();
        }
      });
    });
    return () => cancelAnimationFrame(id);
  }, [active, still]);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a drawing that takes no focus
    <canvas
      aria-hidden="true"
      className="h-7 min-w-0 flex-1 text-emerald-600 dark:text-emerald-400"
      ref={canvas}
    />
  );
}

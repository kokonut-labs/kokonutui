"use client";

/**
 * @author: @kokonutui
 * @description: AI Rewind
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, ChevronsUpDown } from "lucide-react";
import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface RewindTurn {
  id: string;
  /** What the person asked. */
  ask: string;
  /** The reply. Leave it out while the assistant is still working. */
  reply?: string;
  /** What the result looked like after this turn. */
  result?: ReactNode;
}

export interface AIRewindProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** The conversation, oldest first. A demo runs when omitted. */
  turns?: RewindTurn[];
  /** Which turn is showing, as an index. */
  value?: number;
  onValueChange?: (index: number) => void;
  /** Called with the new message and the turns that should stay. */
  onContinue?: (message: string, kept: RewindTurn[]) => void;
  /** Called with the turns to bring back. */
  onUndo?: (turns: RewindTurn[]) => void;
  /** Names the result for screen readers. */
  resultLabel?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SETTLE = { type: "spring", stiffness: 420, damping: 40 } as const;
const KNOB = 40;
const GIVE = 0.14; // how far the knob stretches past either end, in turns

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** Turns a place in the conversation, like 1.4, into a height on the rail. */
const heightAt = (stops: number[], position: number) => {
  if (stops.length < 2) {
    return stops[0] ?? 0;
  }
  const from = clamp(Math.floor(position), 0, stops.length - 2);
  return stops[from] + (stops[from + 1] - stops[from]) * (position - from);
};

/** The other way round: a height on the rail into a place. */
const positionAt = (stops: number[], y: number) => {
  const last = stops.length - 1;
  if (last < 1) {
    return 0;
  }
  let from = 0;
  while (from < last - 1 && y > stops[from + 1]) {
    from += 1;
  }
  const raw = from + (y - stops[from]) / (stops[from + 1] - stops[from]);
  return clamp(raw, -GIVE, last + GIVE);
};

export default function AIRewind({
  turns: turnsProp,
  value,
  onValueChange,
  onContinue,
  onUndo,
  resultLabel,
  className,
  ...props
}: AIRewindProps) {
  const isDemo = turnsProp === undefined;
  const demo = useDemoTurns();
  const turns = turnsProp ?? demo.turns;
  const ready = turns.filter((turn) => turn.result !== undefined);
  const last = Math.max(0, ready.length - 1);
  const working = turns.length > ready.length;

  const [own, setOwn] = useState(last);
  const index = clamp(value ?? own, 0, last);
  const [removed, setRemoved] = useState<RewindTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [stops, setStops] = useState<number[]>([]);
  const [dragging, setDragging] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const touched = useRef(false);
  const inView = useInView(root, { amount: 0.6, once: true });
  const still = useReducedMotion();

  // Both follow the knob. A new version wipes in slowly on the result, while
  // its reply in the chat is there at once.
  const shown = useMotionValue(last);
  const heard = useMotionValue(last);
  const knobY = useTransform(shown, (at) => heightAt(stops, at) - KNOB / 2);
  const fill = useTransform(shown, (at) => Math.max(0, heightAt(stops, at)));

  const pick = useCallback(
    (next: number) => {
      setOwn(next);
      onValueChange?.(next);
    },
    [onValueChange]
  );

  const settle = useCallback(
    (next: number) => {
      const move = still ? { duration: 0 } : SETTLE;
      animate(shown, next, move);
      animate(heard, next, move);
    },
    [heard, shown, still]
  );

  const goTo = (next: number) => {
    touched.current = true;
    const target = clamp(next, 0, last);
    if (target !== index) {
      pick(target);
    }
    settle(target);
  };

  // A new version arrived: show it, wiping down over the old one.
  const known = useRef(last);
  useEffect(() => {
    if (last === known.current) {
      return;
    }
    const grew = last > known.current;
    known.current = last;
    pick(last);
    if (grew) {
      heard.jump(last);
      animate(
        shown,
        last,
        still ? { duration: 0 } : { duration: 0.7, ease: [0.32, 0.72, 0, 1] }
      );
    } else {
      shown.jump(last);
      heard.jump(last);
    }
  }, [heard, last, pick, shown, still]);

  // Where each turn sits, so the stops line up with the messages.
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) {
      return;
    }
    const measure = () => {
      const next = [...element.querySelectorAll<HTMLElement>("[data-turn]")]
        .slice(0, last + 1)
        .map((turn) => turn.offsetTop + turn.offsetHeight / 2);
      setStops((old) =>
        old.length === next.length && old.every((y, i) => y === next[i])
          ? old
          : next
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [last]);

  // The demo pulls the knob back once, so the gesture explains itself.
  useEffect(() => {
    if (!(isDemo && inView) || still) {
      return;
    }
    let alive = true;
    const step = async (target: number) => {
      if (!alive || touched.current) {
        return;
      }
      setOwn(target);
      const move = { duration: 0.9, ease: [0.32, 0.72, 0, 1] } as const;
      animate(heard, target, move);
      await animate(shown, target, move);
    };
    const timers = [
      setTimeout(() => step(1), 900),
      setTimeout(() => step(3), 3200),
    ];
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [heard, inView, isDemo, shown, still]);

  const follow = (event: PointerEvent<HTMLElement>) => {
    const top = list.current?.getBoundingClientRect().top ?? 0;
    const at = positionAt(stops, event.clientY - top);
    shown.set(at);
    heard.set(at);
    const near = clamp(Math.round(at), 0, last);
    if (near !== index) {
      pick(near);
    }
  };

  const release = () => {
    setDragging(false);
    settle(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const to: Record<string, number> = {
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      Home: 0,
      End: last,
    };
    if (event.key in to) {
      event.preventDefault();
      goTo(to[event.key]);
    }
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || working) {
      return;
    }
    touched.current = true;
    const kept = ready.slice(0, index + 1);
    setRemoved(ready.slice(index + 1));
    setDraft("");
    known.current = kept.length - 1;
    shown.jump(kept.length - 1);
    heard.jump(kept.length - 1);
    setOwn(kept.length - 1);
    if (isDemo) {
      demo.ask(message, kept);
    }
    onContinue?.(message, kept);
    requestAnimationFrame(() => {
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
    });
  };

  const undo = () => {
    // The new turn goes, and the ones it replaced come back.
    const kept = ready.slice(0, last);
    const back = [...kept, ...removed];
    known.current = back.length - 1;
    shown.jump(back.length - 1);
    heard.jump(back.length - 1);
    pick(back.length - 1);
    setRemoved([]);
    if (isDemo) {
      demo.restore(back);
    }
    onUndo?.(back);
    input.current?.focus({ preventScroll: true });
  };

  const later = last - index;
  const canUndo = removed.length > 0 && later === 0 && !working;

  return (
    <div
      className={cn(
        "@container mx-auto w-full max-w-[640px] rounded-[28px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] sm:p-6 dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      data-state={later > 0 ? "rewound" : "latest"}
      {...props}
    >
      <div
        className="grid @[500px]:grid-cols-[230px_minmax(0,1fr)] gap-5"
        ref={root}
      >
        <div
          aria-label={
            resultLabel ??
            (isDemo ? `Poster, version ${index + 1} of ${last + 1}` : "Result")
          }
          className="relative mx-auto @[500px]:aspect-auto aspect-[3/4] @[500px]:h-full w-full @[500px]:max-w-none max-w-[210px] overflow-hidden rounded-[20px] bg-zinc-100 dark:bg-zinc-800"
          role="img"
        >
          {ready.map((turn, i) => (
            <Version at={shown} index={i} key={turn.id}>
              {turn.result}
            </Version>
          ))}
          <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]" />
        </div>

        <div className="flex min-w-0 flex-col">
          <div
            className="-mx-1 @[500px]:h-[332px] h-[384px] overflow-y-auto overflow-x-hidden overscroll-contain px-1 [scrollbar-width:none]"
            ref={scroller}
          >
            <div className="relative pl-14" ref={list}>
              <div className="absolute inset-y-0 left-0 w-10">
                <div className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <motion.div
                    className="w-full rounded-full bg-zinc-900 dark:bg-zinc-100"
                    style={{ height: fill }}
                  />
                </div>
                {stops.map((y, i) => (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150",
                      i <= index
                        ? "bg-white/60 dark:bg-zinc-900/50"
                        : "bg-zinc-400 dark:bg-zinc-500"
                    )}
                    // biome-ignore lint/suspicious/noArrayIndexKey: a stop is its place
                    key={i}
                    style={{ top: y }}
                  />
                ))}
                <div
                  aria-label="Go back in the conversation"
                  aria-orientation="vertical"
                  aria-valuemax={last + 1}
                  aria-valuemin={1}
                  aria-valuenow={index + 1}
                  aria-valuetext={`After “${ready[index]?.ask ?? ""}”`}
                  className={cn(
                    "absolute inset-0 touch-none select-none rounded-full",
                    dragging ? "cursor-grabbing" : "cursor-grab",
                    "group outline-none"
                  )}
                  onKeyDown={onKeyDown}
                  onPointerCancel={release}
                  onPointerDown={(event) => {
                    if (event.button !== 0 || working) {
                      return;
                    }
                    touched.current = true;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDragging(true);
                    follow(event);
                  }}
                  onPointerMove={(event) => {
                    if (dragging) {
                      follow(event);
                    }
                  }}
                  onPointerUp={release}
                  role="slider"
                  tabIndex={0}
                >
                  <motion.span
                    className={cn(
                      "absolute inset-x-1 top-0 flex items-center justify-center rounded-full bg-white text-zinc-500 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.08),0_4px_12px_-2px_rgb(0_0_0/0.16)] transition-[box-shadow,color,opacity] duration-150 group-hover:text-zinc-950 group-focus-visible:ring-2 group-focus-visible:ring-zinc-900/70 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-white dark:bg-zinc-700 dark:text-zinc-300 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12),0_4px_12px_-2px_rgb(0_0_0/0.6)] dark:group-focus-visible:ring-white/70 dark:group-focus-visible:ring-offset-zinc-900 dark:group-hover:text-white",
                      dragging && "text-zinc-950 dark:text-white",
                      stops.length === 0 && "opacity-0"
                    )}
                    style={{ height: KNOB, y: knobY }}
                  >
                    <ChevronsUpDown aria-hidden="true" className="size-4" />
                  </motion.span>
                </div>
              </div>

              <AnimatePresence initial={false} mode="popLayout">
                {turns.map((turn, i) => (
                  <Turn at={heard} index={i} key={turn.id} turn={turn} />
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-3 flex h-8 items-center justify-between gap-3 text-[13px] text-zinc-500 dark:text-zinc-400">
            <output className="min-w-0 truncate">
              {hint({ canUndo, later, removed: removed.length, working })}
            </output>
            {later > 0 && !working && (
              <TextButton
                onClick={() => {
                  goTo(last);
                  input.current?.focus({ preventScroll: true });
                }}
              >
                Latest
              </TextButton>
            )}
            {canUndo && <TextButton onClick={undo}>Undo</TextButton>}
          </div>

          <form
            className="mt-1 flex items-center gap-2 rounded-full bg-zinc-100 py-1.5 pr-1.5 pl-4 transition-shadow duration-150 focus-within:shadow-[0_0_0_1.5px_rgb(0_0_0/0.5)] dark:bg-zinc-800 dark:focus-within:shadow-[0_0_0_1.5px_rgb(255_255_255/0.5)]"
            onSubmit={send}
          >
            <input
              aria-label={later > 0 ? "Continue from here" : "Ask for a change"}
              autoComplete="off"
              className="h-8 min-w-0 flex-1 bg-transparent text-[14px] text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && event.nativeEvent.isComposing) {
                  event.preventDefault();
                }
              }}
              placeholder={
                later > 0 ? "Continue from here…" : "Ask for a change…"
              }
              ref={input}
              value={draft}
            />
            <button
              aria-label="Send"
              className={cn(
                "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-[background-color,opacity] duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-700 disabled:opacity-25 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
                FOCUS
              )}
              disabled={!draft.trim() || working}
              type="submit"
            >
              <ArrowUp aria-hidden="true" className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function hint({
  canUndo,
  later,
  removed,
  working,
}: {
  canUndo: boolean;
  later: number;
  removed: number;
  working: boolean;
}) {
  if (working) {
    return "Making a new version";
  }
  if (later > 0) {
    return `${plural(later, "change")} rolled back`;
  }
  if (canUndo) {
    return `Replaced ${plural(removed, "later change")}`;
  }
  return "Drag back to any version";
}

function TextButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "relative shrink-0 rounded-full font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 transition-colors duration-150 after:absolute after:-inset-x-2 after:-inset-y-2.5 hover:decoration-zinc-900 dark:text-zinc-100 dark:decoration-zinc-600 dark:hover:decoration-zinc-100",
        FOCUS,
        className
      )}
      type="button"
      {...props}
    />
  );
}

/** One state of the result. It wipes off from the bottom as you go back. */
function Version({
  at,
  index,
  children,
}: {
  at: MotionValue<number>;
  index: number;
  children: ReactNode;
}) {
  const clipPath = useTransform(at, (position) => {
    const seen = index === 0 ? 1 : clamp(position - (index - 1), 0, 1);
    return `inset(0 0 ${((1 - seen) * 100).toFixed(2)}% 0)`;
  });
  return (
    <motion.div className="absolute inset-0" style={{ clipPath }}>
      {children}
    </motion.div>
  );
}

/** One question and its reply. It fades while the knob is above it. */
function Turn({
  at,
  index,
  turn,
  ref,
}: {
  at: MotionValue<number>;
  index: number;
  turn: RewindTurn;
  ref?: Ref<HTMLDivElement>;
}) {
  const working = turn.result === undefined;
  const past = (position: number) =>
    working ? 0 : clamp(index - position, 0, 1);
  const opacity = useTransform(at, (position) => 1 - past(position) * 0.68);
  const filter = useTransform(
    at,
    (position) => `blur(${(past(position) * 1.6).toFixed(2)}px)`
  );
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="pb-4 last:pb-1"
      data-turn=""
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      initial={{ opacity: 0, y: 8 }}
      ref={ref}
      transition={{ duration: 0.28, ease: EASE_OUT }}
    >
      <motion.div className="flex flex-col gap-2" style={{ filter, opacity }}>
        <p className="max-w-[92%] self-end text-pretty rounded-[18px] bg-zinc-100 px-3.5 py-2 text-[14px] text-zinc-900 leading-snug dark:bg-zinc-800 dark:text-zinc-100">
          {turn.ask}
        </p>
        <p className="min-h-[21px] text-pretty text-[14px] text-zinc-600 leading-normal dark:text-zinc-300">
          {turn.reply ?? <Dots />}
        </p>
      </motion.div>
    </motion.div>
  );
}

function Dots() {
  return (
    <span className="flex h-[21px] items-center gap-1">
      <span className="sr-only">Working</span>
      {[0, 1, 2].map((dot) => (
        <motion.span
          animate={{ opacity: [0.25, 1, 0.25] }}
          className="size-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500"
          key={dot}
          transition={{
            duration: 1.1,
            delay: dot * 0.14,
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      ))}
    </span>
  );
}

/* Demo: a poster that changes with every message. */

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=640&h=1100&fit=crop&q=75`;
const TULIP = photo("1520763185298-1b434c919102");
const NIGHT = photo("1524413840807-0c3cb6fa808d");

function Poster({
  image,
  big = false,
  hue,
  tone,
}: {
  image?: string;
  big?: boolean;
  hue?: number;
  tone: string;
}) {
  return (
    <div className={cn("relative size-full overflow-hidden", tone)}>
      {image && (
        // biome-ignore lint/performance/noImgElement: fixed-size demo photo
        <img
          alt=""
          className="absolute inset-0 size-full object-cover"
          draggable={false}
          height={1100}
          src={image}
          style={hue ? { filter: `hue-rotate(${hue}deg)` } : undefined}
          width={640}
        />
      )}
      <div className="absolute inset-0 flex flex-col justify-between p-4">
        <p
          className={cn(
            "text-balance font-semibold",
            big
              ? "text-[46px] leading-[0.88] tracking-[-0.055em]"
              : "text-[17px] leading-tight tracking-[-0.02em]"
          )}
        >
          Spring Market
        </p>
        <p className="font-medium text-[12px] leading-snug">
          Saturday 20 March
          <br />
          10 to 4, Rua do Norte
        </p>
      </div>
    </div>
  );
}

const DEMO_TURNS: RewindTurn[] = [
  {
    id: "first",
    ask: "Make a poster for our spring market",
    reply: "Here’s a plain one to start from.",
    result: <Poster tone="bg-zinc-200 text-zinc-900" />,
  },
  {
    id: "photo",
    ask: "Put a flower on it",
    reply: "Added a tulip.",
    result: <Poster image={TULIP} tone="bg-pink-300 text-rose-950" />,
  },
  {
    id: "title",
    ask: "Bigger title, people walk past fast",
    reply: "The title now fills the top.",
    result: <Poster big image={TULIP} tone="bg-pink-300 text-rose-950" />,
  },
  {
    id: "night",
    ask: "What about at night?",
    reply: "Moved it to the canal, after dark.",
    result: <Poster big image={NIGHT} tone="bg-rose-950 text-white" />,
  },
];
const DEMO_HUES = [215, 110, 265];
const DEMO_WAIT = 1300;

function useDemoTurns() {
  const [turns, setTurns] = useState(DEMO_TURNS);
  const made = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    turns,
    restore: setTurns,
    ask: (message: string, kept: RewindTurn[]) => {
      const hue = DEMO_HUES[made.current % DEMO_HUES.length];
      made.current += 1;
      const id = `new-${made.current}`;
      setTurns([...kept, { id, ask: message }]);
      timer.current = setTimeout(() => {
        setTurns([
          ...kept,
          {
            id,
            ask: message,
            reply: "Here’s another take from that version.",
            result: (
              <Poster
                big
                hue={hue}
                image={TULIP}
                tone="bg-sky-200 text-zinc-950"
              />
            ),
          },
        ]);
      }, DEMO_WAIT);
    },
  };
}

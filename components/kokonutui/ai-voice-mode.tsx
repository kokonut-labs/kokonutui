"use client";

/**
 * @author: @kokonutui
 * @description: AI Voice Mode
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Mic, MicOff, X } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface VoiceTurn {
  who: "you" | "agent";
  text: string;
  /**
   * How many words have been said. Leave it out once the turn is finished. An
   * agent turn that was cut short keeps the count it stopped at.
   */
  said?: number;
}

export interface AIVoiceModeProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The conversation, oldest first. A demo runs when omitted. */
  turns?: VoiceTurn[];
  /** Who is talking now, or null. */
  speaker?: "you" | "agent" | null;
  /** Loudness now, from 0 to 1. Read on every frame, so keep it cheap. */
  getLevel?: () => number;
  /** False once the conversation is over. */
  live?: boolean;
  muted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  /** Called when the words are tapped while the agent talks. */
  onInterrupt?: () => void;
  onStart?: () => void;
  onEnd?: () => void;
}

const DEMO_TURNS: VoiceTurn[] = [
  {
    who: "agent",
    text: "Morning. Three meetings today, and the first one is at ten.",
  },
  { who: "you", text: "Can you move the two o’clock?" },
  {
    who: "agent",
    text: "Sure. Four today or nine tomorrow, both work for everyone.",
  },
  { who: "you", text: "Four is good." },
  { who: "agent", text: "Done. They have the new time, and lunch is yours." },
];
const DEMO_WORDS = DEMO_TURNS.map((turn) => turn.text.split(" "));
const PAUSE_MS = 750;
const STOP = /[.?!]$/;
const DOTS = [0, 1, 2, 3, 4];
const TAIL = 20; // px kept under the last line

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

/** How long a word takes to say, with a breath after a comma or a stop. */
const wordMs = (word: string) => {
  const spoken = 130 + word.length * 34;
  if (word.endsWith(",")) {
    return spoken + 150;
  }
  return STOP.test(word) ? spoken + 260 : spoken;
};

/** Plays a written conversation at speaking pace, until you pass `turns`. */
function useDemoTalk(playing: boolean, muted: boolean) {
  const [turn, setTurn] = useState(0);
  const [word, setWord] = useState(0);
  const [cuts, setCuts] = useState<Record<number, number>>({});
  const now = DEMO_TURNS[turn];
  const running = playing && now !== undefined;
  const held = muted && now?.who === "you";

  useEffect(() => {
    if (!running || held) {
      return;
    }
    const words = DEMO_WORDS[turn];
    const wait = word === 0 ? PAUSE_MS : wordMs(words[word - 1]);
    const id = setTimeout(() => {
      if (word < words.length) {
        setWord(word + 1);
      } else {
        setTurn(turn + 1);
        setWord(0);
      }
    }, wait);
    return () => clearTimeout(id);
  }, [running, held, turn, word]);

  return {
    turns: DEMO_TURNS.slice(0, word > 0 ? turn + 1 : turn).map((t, i) => ({
      ...t,
      said: i === turn ? word : cuts[i],
    })),
    speaker: running && word > 0 && !held ? now.who : null,
    interrupt: () => {
      setCuts({ ...cuts, [turn]: word });
      setTurn(turn + 1);
      setWord(0);
    },
    restart: () => {
      setTurn(0);
      setWord(0);
      setCuts({});
    },
  };
}

/** Speech-like loudness for the demo: syllables, grouped into phrases. */
const demoLevel = () => {
  const t = performance.now() / 1000;
  const syllable = Math.abs(Math.sin(t * 9.3 + Math.sin(t * 3.1) * 2));
  return 0.35 + 0.65 * syllable * (0.6 + 0.4 * Math.sin(t * 2.3));
};

export default function AIVoiceMode({
  turns: turnsProp,
  speaker: speakerProp = null,
  getLevel = demoLevel,
  live: liveProp = true,
  muted: mutedProp,
  onMutedChange,
  onInterrupt,
  onStart,
  onEnd,
  className,
  ...props
}: AIVoiceModeProps) {
  const isDemo = turnsProp === undefined;
  const view = useRef<HTMLDivElement>(null);
  const inView = useInView(view, { amount: 0.3 });
  const [demoLive, setDemoLive] = useState(true);
  const [ownMuted, setOwnMuted] = useState(false);
  const muted = mutedProp ?? ownMuted;
  const live = isDemo ? demoLive : liveProp;
  const demo = useDemoTalk(isDemo && demoLive && inView, muted);
  const turns = turnsProp ?? demo.turns;
  const talking = isDemo ? demo.speaker : speakerProp;
  const speaker = live ? talking : null;
  const agentTalks = speaker === "agent";

  const mute = (next: boolean) => {
    setOwnMuted(next);
    onMutedChange?.(next);
  };
  const interrupt = () => {
    if (agentTalks) {
      demo.interrupt();
      onInterrupt?.();
    }
  };
  const toggle = () => {
    if (live) {
      onEnd?.();
    } else {
      demo.restart();
      onStart?.();
    }
    setDemoLive(!live);
  };

  return (
    <div
      className={cn(
        "relative mx-auto flex h-[540px] w-full max-w-[460px] flex-col overflow-hidden rounded-[32px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:text-white dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      data-speaker={speaker ?? "none"}
      data-state={live ? "live" : "ended"}
      {...props}
    >
      {/* The whole surface cuts in, so you never aim for a button mid-sentence. */}
      <button
        aria-disabled={!agentTalks}
        aria-label="Cut in"
        className={cn(
          "absolute inset-0 rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-inset dark:focus-visible:ring-white/70",
          !agentTalks && "cursor-default"
        )}
        onClick={interrupt}
        type="button"
      />
      <div
        className="pointer-events-none relative flex-1 overflow-hidden px-7 [mask-image:linear-gradient(to_bottom,transparent,black_22%)]"
        ref={view}
      >
        <Transcript speaking={speaker !== null} turns={turns} view={view} />
      </div>

      <div className="relative flex h-[88px] items-center justify-between px-5">
        <button
          aria-label="Mute"
          aria-pressed={muted}
          className={cn(
            "flex size-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition-[background-color,color,opacity] duration-150 hover:bg-zinc-200 disabled:opacity-40 aria-pressed:bg-zinc-900 aria-pressed:text-white dark:bg-white/[0.08] dark:text-zinc-200 dark:aria-pressed:bg-white dark:aria-pressed:text-zinc-900 dark:hover:bg-white/[0.14]",
            FOCUS
          )}
          disabled={!live}
          onClick={() => mute(!muted)}
          type="button"
        >
          <Swap
            off={<Mic className="size-[18px]" />}
            on={<MicOff className="size-[18px]" />}
            value={muted}
          />
        </button>
        <div className="pointer-events-none flex flex-col items-center gap-2.5">
          <Dots
            active={inView && speaker !== null}
            className={
              speaker === "you" ? "text-violet-600 dark:text-violet-400" : ""
            }
            getLevel={getLevel}
          />
          <span className="text-[13px] text-zinc-500 leading-none dark:text-zinc-400">
            {statusOf(live, muted, speaker)}
          </span>
        </div>
        <button
          aria-label={live ? "End" : "Start again"}
          className={cn(
            "flex size-12 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors duration-150 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
            FOCUS
          )}
          onClick={toggle}
          type="button"
        >
          <Swap
            off={<Mic className="size-[18px]" />}
            on={<X className="size-[18px]" />}
            value={live}
          />
        </button>
      </div>
    </div>
  );
}

function statusOf(live: boolean, muted: boolean, speaker: string | null) {
  if (!live) {
    return "Ended";
  }
  if (speaker === "agent") {
    return "Tap to cut in";
  }
  return muted ? "You’re muted" : "Listening";
}

/** The talk in big type. The newest line keeps its height, the rest move up. */
function Transcript({
  turns,
  speaking,
  view,
}: {
  turns: VoiceTurn[];
  speaking: boolean;
  view: { current: HTMLDivElement | null };
}) {
  const still = useReducedMotion() ?? false;
  const track = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (view.current && track.current) {
        const over = track.current.offsetHeight - view.current.clientHeight;
        setShift(Math.max(0, over + TAIL));
      }
    };
    const observer = new ResizeObserver(measure);
    for (const el of [view.current, track.current]) {
      if (el) {
        observer.observe(el);
      }
    }
    return () => observer.disconnect();
  }, [view]);

  return (
    <motion.div
      animate={{ transform: `translateY(${-shift}px)` }}
      className="space-y-5 pt-20"
      initial={false}
      ref={track}
      transition={{ duration: still ? 0 : 0.5, ease: [0.32, 0.72, 0, 1] }}
    >
      {turns.map((turn, i) => {
        const newest = i === turns.length - 1;
        return (
          <p
            className={cn(
              "text-pretty font-medium text-[29px] leading-[35px] tracking-[-0.03em] transition-opacity duration-500 sm:text-[32px] sm:leading-[38px]",
              turn.who === "you" &&
                "text-right text-violet-600 dark:text-violet-400",
              !newest && "opacity-45"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: turns only grow
            key={i}
          >
            <span className="sr-only">
              {turn.who === "you" ? "You: " : "Agent: "}
            </span>
            <Words cut={!(newest && speaking)} still={still} turn={turn} />
          </p>
        );
      })}
    </motion.div>
  );
}

/**
 * Your words appear as they are heard. The agent's are known ahead, so the
 * whole line stands there and lights up. What it never got to say is struck out.
 */
function Words({
  turn,
  cut,
  still,
}: {
  turn: VoiceTurn;
  cut: boolean;
  still: boolean;
}) {
  const words = turn.text.split(" ");
  const said = turn.said ?? words.length;
  const shown = turn.who === "you" ? words.slice(0, said) : words;
  return shown.map((word, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: words in order
    <span key={i}>
      <motion.span
        animate={{ opacity: i < said ? 1 : 0.22, filter: "blur(0px)" }}
        className={cn(
          "inline-block",
          cut && i >= said && "line-through decoration-2"
        )}
        initial={still ? false : { opacity: 0, filter: "blur(6px)" }}
        transition={{ duration: 0.22 }}
      >
        {word}
      </motion.span>{" "}
    </span>
  ));
}

/** Five dots that stretch with the voice. */
function Dots({
  active,
  getLevel,
  className,
}: {
  active: boolean;
  getLevel: () => number;
  className?: string;
}) {
  const still = useReducedMotion() ?? false;
  const root = useRef<HTMLSpanElement>(null);
  const level = useRef(getLevel);
  useEffect(() => {
    level.current = getLevel;
  }, [getLevel]);

  useEffect(() => {
    const dots = Array.from(root.current?.children ?? []) as HTMLElement[];
    if (!active || still) {
      for (const dot of dots) {
        dot.style.scale = "";
      }
      return;
    }
    let id = requestAnimationFrame(function tick(now) {
      const loud = Math.max(0, Math.min(1, level.current()));
      dots.forEach((dot, i) => {
        const own = 0.55 + 0.45 * Math.sin(now / 95 + i * 1.35);
        dot.style.scale = `1 ${1 + loud * own * (i % 2 ? 5 : 3.5)}`;
      });
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [active, still]);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-8 items-center gap-1.5 transition-colors duration-300",
        className
      )}
      ref={root}
    >
      {DOTS.map((i) => (
        <span
          className="size-1.5 rounded-full bg-current transition-[scale] duration-100"
          key={i}
        />
      ))}
    </span>
  );
}

/** Two icons in one slot. They crossfade, so the control reads as one thing. */
function Swap({
  value,
  on,
  off,
}: {
  value: boolean;
  on: ReactNode;
  off: ReactNode;
}) {
  const face =
    "absolute inset-0 transition-[opacity,filter,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity";
  const away = "scale-75 opacity-0 blur-[2px]";
  return (
    <span aria-hidden="true" className="relative block size-[18px]">
      <span className={cn(face, value && away)}>{off}</span>
      <span className={cn(face, !value && away)}>{on}</span>
    </span>
  );
}

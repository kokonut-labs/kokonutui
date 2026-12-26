"use client";

/**
 * @author: @kokonutui
 * @description: AI Voice Agent
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Mic, MicOff, Phone, PhoneOff } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type CallSpeaker = "you" | "agent" | null;

export interface AIVoiceAgentProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Who is talking now, or null. A demo call runs when omitted. */
  speaker?: CallSpeaker;
  /** The words under the string. */
  caption?: string;
  /** How long the call has lasted. */
  seconds?: number;
  /** Loudness now, from 0 to 1. Read on every frame, so keep it cheap. */
  getLevel?: () => number;
  /** False once the call is over. */
  live?: boolean;
  muted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  onStart?: () => void;
  onEnd?: () => void;
  agentName?: string;
  youName?: string;
}

const HEIGHT = 190;
const STRANDS = 9;
const INSET = 34; // px between the frame and the ends of the string
const COLOUR = { you: [37, 99, 235], agent: [234, 88, 12] };
const REST = [148, 148, 157];
const MEMORY = 150; // frames of sound the string remembers
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const TONE = {
  you: { text: "text-blue-700 dark:text-blue-400", dot: "bg-blue-600" },
  agent: {
    text: "text-orange-700 dark:text-orange-400",
    dot: "bg-orange-600",
  },
};

const DEMO_NAME = "Osteria Nove";
const DEMO_CALL = [
  { who: "agent", text: "Good evening, Osteria Nove. How can I help?" },
  { who: "you", text: "Hi. I need to move my table tonight." },
  { who: "agent", text: "Of course. What name is it under?" },
  { who: "you", text: "Rivera, for four." },
  {
    who: "agent",
    text: "Found it, seven o’clock by the window. What time suits you better?",
  },
  { who: "you", text: "Could we do eight thirty?" },
  {
    who: "agent",
    text: "Eight thirty works, and I kept the window. See you tonight.",
  },
] as const;
const PAUSE_MS = 750;
const STOP = /[.?!]$/;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, "0")}`;

/** How long a word takes to say, with a breath after a comma or a stop. */
const wordMs = (word: string) => {
  const spoken = 130 + word.length * 34;
  if (word.endsWith(",")) {
    return spoken + 150;
  }
  return STOP.test(word) ? spoken + 260 : spoken;
};

/** Plays a written call at speaking pace, until you pass `speaker`. */
function useDemoCall(playing: boolean, muted: boolean) {
  const [turn, setTurn] = useState(0);
  const [word, setWord] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const now = DEMO_CALL[turn];
  const words = useMemo(() => now?.text.split(" ") ?? [], [now]);
  const running = playing && turn < DEMO_CALL.length;
  const held = muted && now?.who === "you";

  useEffect(() => {
    if (!running || held) {
      return;
    }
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
  }, [running, held, turn, word, words]);

  useEffect(() => {
    if (!running) {
      return;
    }
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  // Between two turns the last words stay up.
  const speaking = word > 0 && !held;
  const caption = speaking
    ? words.slice(0, word).join(" ")
    : (DEMO_CALL[turn - 1]?.text ?? "");
  return {
    caption: held ? "You’re muted. They can’t hear you." : caption,
    seconds,
    speaker: speaking && running ? now.who : null,
    restart: () => {
      setTurn(0);
      setWord(0);
      setSeconds(0);
    },
  };
}

/** Speech-like loudness for the demo: syllables, grouped into phrases. */
const demoLevel = () => {
  const t = performance.now() / 1000;
  const syllable = Math.abs(Math.sin(t * 9.3 + Math.sin(t * 3.1) * 2));
  return 0.35 + 0.65 * syllable * (0.6 + 0.4 * Math.sin(t * 2.3));
};

interface Sound {
  speaker: CallSpeaker;
  level: () => number;
}

/** Draws the string. Returns a function that draws the next frame. */
function createString(canvas: HTMLCanvasElement, still: boolean) {
  const ctx = canvas.getContext("2d");
  const width = canvas.clientWidth;
  if (!(ctx && width)) {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(HEIGHT * dpr);
  ctx.scale(dpr, dpr);
  ctx.lineCap = "round";

  // The recent sound, newest first. It travels down the string.
  const past = new Float32Array(MEMORY);
  const tone = [...REST];
  const span = width - INSET * 2;
  let side = 0; // 0 plucks from your end, 1 from the agent's
  let loud = 0;

  const heightAt = (u: number, strand: number, time: number) => {
    const away = side > 0.5 ? 1 - u : u;
    const heard = Math.min(MEMORY - 1, Math.floor(away * 62 + strand * 1.4));
    const amp = past[heard];
    // Held at both ends, loudest near whoever is talking.
    const hold = Math.sin(Math.PI * u) ** 0.8 || 0;
    const near = 0.45 + 0.75 * (1 - away) ** 1.3;
    const wave =
      Math.sin(away * 21 - time * 11 + strand * 0.17) * 0.62 +
      Math.sin(away * 34 - time * 17 - strand * 0.31) * 0.3 +
      Math.sin(away * 9 - time * 5 + strand * 0.45) * 0.4;
    return (
      amp * hold * (wave * near * (62 - strand * 4.5) + (strand - 4) * 1.6)
    );
  };

  const drawStrand = (strand: number, time: number) => {
    ctx.beginPath();
    for (let x = 0; x <= span; x += 3) {
      ctx.lineTo(INSET + x, HEIGHT / 2 + heightAt(x / span, strand, time));
    }
    const front = strand === 0;
    const alpha = front ? 1 : 0.42 * (1 - strand / (STRANDS - 1)) + 0.05;
    ctx.strokeStyle = `rgba(${tone.map(Math.round).join(", ")}, ${alpha})`;
    ctx.lineWidth = front ? 2.25 : 1.1;
    ctx.stroke();
  };

  const hear = ({ speaker, level }: Sound) => {
    if (!speaker) {
      return 0;
    }
    side += ((speaker === "you" ? 0 : 1) - side) * 0.14;
    return still ? 0.4 : Math.max(0, Math.min(1, level()));
  };

  return (now: number, sound: Sound) => {
    const target = hear(sound);
    loud += (target - loud) * (target > loud ? 0.3 : 0.1);
    past.copyWithin(1, 0);
    past[0] = loud;
    const goal = sound.speaker ? COLOUR[sound.speaker] : REST;
    tone.forEach((c, i) => {
      tone[i] = c + (goal[i] - c) * 0.1;
    });
    ctx.clearRect(0, 0, width, HEIGHT);
    for (let strand = STRANDS - 1; strand >= 0; strand--) {
      drawStrand(strand, still ? 0 : now / 1000);
    }
  };
}

export default function AIVoiceAgent({
  speaker: speakerProp,
  caption: captionProp = "",
  seconds: secondsProp = 0,
  getLevel,
  live: liveProp = true,
  muted: mutedProp,
  onMutedChange,
  onStart,
  onEnd,
  agentName,
  youName = "You",
  className,
  ...props
}: AIVoiceAgentProps) {
  const isDemo = speakerProp === undefined;
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.3 });
  const [demoLive, setDemoLive] = useState(true);
  const [ownMuted, setOwnMuted] = useState(false);
  const muted = mutedProp ?? ownMuted;
  const live = isDemo ? demoLive : liveProp;
  const demo = useDemoCall(isDemo && demoLive && inView, muted);
  const { speaker, caption, seconds } = isDemo
    ? demo
    : { speaker: speakerProp, caption: captionProp, seconds: secondsProp };
  const talking = live ? speaker : null;

  const mute = (next: boolean) => {
    setOwnMuted(next);
    onMutedChange?.(next);
  };
  const toggleCall = () => {
    if (live) {
      onEnd?.();
    } else {
      demo.restart();
      mute(false);
      onStart?.();
    }
    setDemoLive(!live);
  };

  const names = {
    you: muted ? `${youName}, muted` : youName,
    agent: agentName ?? (isDemo ? DEMO_NAME : "Agent"),
  };
  const nameTag = (who: "you" | "agent") => (
    <span
      className={cn(
        "min-w-0 flex-1 truncate transition-colors duration-300",
        who === "agent" && "text-right",
        talking === who && TONE[who].text
      )}
    >
      {names[who]}
    </span>
  );

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[540px] rounded-[28px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] sm:p-6 dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      data-speaker={talking ?? "none"}
      data-state={live ? "live" : "ended"}
      {...props}
    >
      <div className="flex items-center gap-3 text-[14px] text-zinc-500 dark:text-zinc-400">
        {nameTag("you")}
        <span className="tabular-nums">{clock(seconds)}</span>
        {nameTag("agent")}
      </div>

      <div className="relative -mx-2" ref={box} style={{ height: HEIGHT }}>
        <VoiceString
          active={inView}
          getLevel={getLevel ?? demoLevel}
          speaker={talking}
        />
        {(["you", "agent"] as const).map((who) => (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1/2 size-3 -translate-y-1/2 rounded-full ring-4 ring-white transition-[background-color] duration-300 dark:ring-zinc-900",
              who === "you" ? "left-7" : "right-7",
              talking === who ? TONE[who].dot : "bg-zinc-300 dark:bg-zinc-600"
            )}
            key={who}
          />
        ))}
      </div>

      <Caption
        id={live ? `${talking ?? "pause"}` : "ended"}
        text={live ? caption : "Call ended"}
      />

      <div className="flex items-center justify-center gap-3 pt-3">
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
        <button
          aria-label={live ? "End call" : "Call again"}
          className={cn(
            "flex h-12 w-20 items-center justify-center rounded-full text-white transition-colors duration-200",
            live
              ? "bg-red-600 hover:bg-red-700"
              : "bg-emerald-700 hover:bg-emerald-800",
            FOCUS
          )}
          onClick={toggleCall}
          type="button"
        >
          <Swap
            off={<Phone className="size-[18px]" />}
            on={<PhoneOff className="size-[18px]" />}
            value={live}
          />
        </button>
      </div>
    </div>
  );
}

/** One string between two people. Whoever talks plucks it from their end. */
function VoiceString({
  speaker,
  getLevel,
  active,
}: {
  speaker: CallSpeaker;
  getLevel: () => number;
  active: boolean;
}) {
  const still = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const sound = useRef<Sound>({ speaker, level: getLevel });
  useEffect(() => {
    sound.current = { speaker, level: getLevel };
  }, [speaker, getLevel]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!(active && width && canvas.current)) {
      return;
    }
    const draw = createString(canvas.current, still);
    let last = 0;
    let id = requestAnimationFrame(function tick(now) {
      id = requestAnimationFrame(tick);
      // Same speed on a 120 Hz screen.
      if (now - last > 15) {
        last = now;
        draw?.(now, sound.current);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [active, width, still]);

  // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a drawing that takes no focus
  return <canvas aria-hidden="true" className="size-full" ref={canvas} />;
}

function Caption({ id, text }: { id: string; text: string }) {
  // The words stay on one line of thought: only a new speaker fades them.
  const [shown, setShown] = useState(id);
  if (id !== shown && id !== "pause") {
    setShown(id);
  }
  return (
    <div className="flex h-[84px] items-start justify-center px-2 text-center">
      <AnimatePresence initial={false} mode="wait">
        <motion.p
          animate={{ opacity: 1, filter: "blur(0px)" }}
          className="max-w-[34ch] text-pretty text-[19px] text-zinc-900 leading-[27px] tracking-[-0.01em] dark:text-zinc-100"
          exit={{ opacity: 0, filter: "blur(4px)" }}
          initial={{ opacity: 0, filter: "blur(4px)" }}
          key={shown}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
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

"use client";

/**
 * @author: @kokonutui
 * @description: AI Background Task
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Check } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AIBackgroundTaskProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** What is being made, such as “your photo book”. */
  name?: string;
  /** From 0 to 1. A demo runs when omitted. */
  progress?: number;
  /** Time left, already written out. */
  timeLeft?: string;
  /** Up to three pictures that stand for the job. */
  images?: string[];
  /** True while the job waits in the pill, out of the chat. */
  away?: boolean;
  onAwayChange?: (away: boolean) => void;
  onSend?: (message: string) => void;
  /** The chat before the job started. */
  before?: ReactNode;
  /** What was said while it ran. */
  children?: ReactNode;
  /** What comes back into the chat at the end. */
  result?: ReactNode;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MOVE = { type: "spring", stiffness: 330, damping: 34 } as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const RAISED =
  "bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_10px_26px_-14px_rgb(0_0_0/0.28)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09),0_10px_26px_-14px_rgb(0_0_0/0.8)]";

export default function AIBackgroundTask(props: AIBackgroundTaskProps) {
  return props.progress === undefined ? (
    <DemoTask {...props} />
  ) : (
    <Task {...props} progress={props.progress} />
  );
}

function Task({
  name: label = "your file",
  progress,
  timeLeft = "",
  images = [],
  away: awayProp,
  onAwayChange,
  onSend,
  before,
  children,
  result,
  className,
  messages: messagesProp,
  ...props
}: AIBackgroundTaskProps & {
  progress: number;
  messages?: RefObject<HTMLDivElement | null>;
}) {
  const ownMessages = useRef<HTMLDivElement>(null);
  const messages = messagesProp ?? ownMessages;
  const pill = useRef<HTMLButtonElement>(null);
  const leave = useRef<HTMLButtonElement>(null);
  const atEnd = useRef(true);
  const [ownAway, setOwnAway] = useState(false);
  const done = progress >= 1;
  const away = (awayProp ?? ownAway) && !done;
  // Once it has left the chat, it only comes back at the end of it.
  const [left, setLeft] = useState(away);
  if (away && !left) {
    setLeft(true);
  }
  const group = useId();
  const still = useReducedMotion();

  const setAway = (next: boolean) => {
    setOwnAway(next);
    onAwayChange?.(next);
    atEnd.current = true;
    requestAnimationFrame(() =>
      (next ? pill : leave).current?.focus({ preventScroll: true })
    );
  };

  // The newest message stays in sight, unless the person scrolled up.
  useLayoutEffect(() => {
    const box = messages.current;
    if (box && atEnd.current) {
      box.scrollTop = box.scrollHeight;
    }
  });

  const card = (
    <JobCard
      images={images}
      label={label}
      onLeave={() => setAway(true)}
      progress={progress}
      ref={leave}
      still={still}
      timeLeft={timeLeft}
    />
  );

  return (
    <LayoutGroup id={group}>
      <div
        className={cn(
          "mx-auto flex h-[464px] w-full max-w-[540px] flex-col rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
        data-state={jobState(done, away)}
        {...props}
      >
        <div
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain rounded-[18px] px-2 pt-2 [scrollbar-width:none]"
          onScroll={({ currentTarget: box }) => {
            atEnd.current =
              box.scrollHeight - box.scrollTop - box.clientHeight < 24;
          }}
          ref={messages}
        >
          <div className="mt-auto flex flex-col gap-4 pb-4">
            {before}

            {left && (
              <Reply>I’ll keep working on {label} and bring it here.</Reply>
            )}
            {!(left || done) && card}

            {children}

            {left && !(away || done) && card}
            {done && <Reply>{capital(label)} is ready.</Reply>}
            {done && result}
          </div>
        </div>

        <div className="relative">
          <AnimatePresence initial={false}>
            {away && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-center pb-3"
                exit={{ opacity: 0, y: -10, transition: { duration: 0.16 } }}
                initial={{ opacity: 0, y: 10 }}
                key="pill"
                transition={{ duration: 0.28, ease: EASE_OUT }}
              >
                <button
                  aria-label={`${sentence(label)}, ${timeLeft}. Show it in the chat.`}
                  className={cn(
                    "flex h-12 max-w-full items-center gap-3 rounded-full pr-4 text-left text-[14px] transition-[background-color] duration-150 hover:bg-zinc-50 dark:hover:bg-zinc-700",
                    images.length > 0 ? "pl-2.5" : "pl-5",
                    RAISED,
                    FOCUS
                  )}
                  onClick={() => setAway(false)}
                  ref={pill}
                  type="button"
                >
                  <Stack
                    images={images}
                    moved={away}
                    size="pill"
                    still={still}
                  />
                  <span className="min-w-0 truncate font-medium text-zinc-950 dark:text-white">
                    {sentence(label)}
                  </span>
                  <span className="shrink-0 text-zinc-500 tabular-nums dark:text-zinc-400">
                    {timeLeft}
                  </span>
                  <Ring progress={progress} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <Composer
            onSend={(message) => {
              atEnd.current = true;
              onSend?.(message);
            }}
          />
        </div>
      </div>
      <output className="sr-only">
        {done ? `${sentence(label)} is ready` : ""}
      </output>
    </LayoutGroup>
  );
}

function Composer({ onSend }: { onSend: (message: string) => void }) {
  const [draft, setDraft] = useState("");
  const send = (event: FormEvent) => {
    event.preventDefault();
    const message = draft.trim();
    if (message) {
      setDraft("");
      onSend(message);
    }
  };
  return (
    <form
      className="flex items-center gap-2 rounded-full bg-zinc-100 py-1.5 pr-1.5 pl-4 transition-shadow duration-150 focus-within:shadow-[0_0_0_1.5px_rgb(0_0_0/0.5)] dark:bg-zinc-800 dark:focus-within:shadow-[0_0_0_1.5px_rgb(255_255_255/0.5)]"
      onSubmit={send}
    >
      <input
        aria-label="Message"
        autoComplete="off"
        className="h-9 min-w-0 flex-1 bg-transparent text-[14px] text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.nativeEvent.isComposing) {
            event.preventDefault();
          }
        }}
        placeholder="Ask something else…"
        value={draft}
      />
      <button
        aria-label="Send"
        className={cn(
          "relative flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-[background-color,opacity] duration-150 after:absolute after:-inset-1 hover:bg-zinc-700 disabled:opacity-25 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
          FOCUS
        )}
        disabled={!draft.trim()}
        type="submit"
      >
        <ArrowUp aria-hidden="true" className="size-4" />
      </button>
    </form>
  );
}

/** The job while it is still in the chat. */
function JobCard({
  label,
  timeLeft,
  progress,
  images,
  still,
  onLeave,
  ref,
}: {
  label: string;
  timeLeft: string;
  progress: number;
  images: string[];
  still: boolean | null;
  onLeave: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-4 rounded-[20px] bg-zinc-50 p-4 dark:bg-zinc-800/60"
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      <Stack images={images} moved={false} size="card" still={still} />
      <div className="min-w-0 flex-1">
        <p className="text-pretty font-medium text-[15px] text-zinc-950 leading-snug dark:text-white">
          Making {label}
        </p>
        <p className="mt-0.5 text-[14px] text-zinc-500 tabular-nums dark:text-zinc-400">
          {timeLeft}
        </p>
        <div
          aria-label={`Making ${label}`}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Math.round(progress * 100)}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700"
          role="progressbar"
        >
          <div
            className="h-full w-full origin-left rounded-full bg-orange-600 transition-transform duration-500 ease-linear dark:bg-orange-500"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        <button
          className={cn(
            "relative mt-3.5 flex h-9 items-center rounded-full bg-white px-3.5 font-medium text-[14px] text-zinc-900 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] dark:hover:bg-zinc-700",
            FOCUS
          )}
          onClick={onLeave}
          ref={ref}
          type="button"
        >
          Keep chatting
        </button>
      </div>
    </motion.div>
  );
}

const jobState = (done: boolean, away: boolean) => {
  if (done) {
    return "done";
  }
  return away ? "away" : "here";
};

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** “your photo book” reads as “Photo book” on its own. */
const YOUR = /^(your|the|this|a|an) /;
const sentence = (name: string) => {
  return capital(name.replace(YOUR, ""));
};

const FAN = [
  { rotate: -9, x: "-14%" },
  { rotate: 7, x: "14%" },
  { rotate: -1, x: "0%" },
];

/**
 * The pictures of the job. They fly between the card and the pill, so you
 * can see it is the same job.
 */
function Stack({
  images,
  size,
  moved,
  still,
}: {
  images: string[];
  size: "card" | "pill";
  moved: boolean;
  still: boolean | null;
}) {
  const card = size === "card";
  if (images.length === 0) {
    return null;
  }
  return (
    <span
      aria-hidden="true"
      className={cn("relative shrink-0", card ? "mx-2 h-24 w-20" : "h-8 w-9")}
    >
      {images.slice(0, 3).map((src, i) => (
        <motion.span
          className="absolute inset-0 flex items-center justify-center"
          key={src}
          layoutDependency={moved}
          layoutId={still ? undefined : `job-picture-${i}`}
          transition={{ ...MOVE, delay: i * 0.03 }}
        >
          {/* biome-ignore lint/performance/noImgElement: tiny fixed-size picture */}
          <img
            alt=""
            className={cn(
              "h-full object-cover shadow-[0_0_0_1.5px_white,0_2px_6px_rgb(0_0_0/0.25)] dark:shadow-[0_0_0_1.5px_var(--color-zinc-800),0_2px_6px_rgb(0_0_0/0.5)]",
              card ? "w-[72px] rounded-[10px]" : "w-6 rounded-[5px]"
            )}
            draggable={false}
            height={160}
            src={src}
            style={{ rotate: `${FAN[i].rotate}deg`, translate: FAN[i].x }}
            width={120}
          />
        </motion.span>
      ))}
    </span>
  );
}

function Ring({ progress }: { progress: number }) {
  return (
    <svg
      aria-hidden="true"
      className="size-5 shrink-0 -rotate-90"
      fill="none"
      viewBox="0 0 20 20"
    >
      <circle
        className="stroke-zinc-200 dark:stroke-zinc-600"
        cx="10"
        cy="10"
        r="8"
        strokeWidth="2.5"
      />
      <circle
        className="stroke-orange-600 transition-[stroke-dashoffset] duration-500 ease-linear dark:stroke-orange-500"
        cx="10"
        cy="10"
        pathLength={1}
        r="8"
        strokeDasharray={1}
        strokeDashoffset={1 - progress}
        strokeLinecap="round"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function Bubble({ children }: { children: ReactNode }) {
  return (
    <motion.p
      animate={{ opacity: 1, y: 0 }}
      className="max-w-[85%] self-end text-pretty rounded-[20px] bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-900 leading-snug dark:bg-zinc-800 dark:text-zinc-100"
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      {children}
    </motion.p>
  );
}

function Reply({ children }: { children: ReactNode }) {
  return (
    <motion.p
      animate={{ opacity: 1, y: 0 }}
      className="max-w-[92%] text-pretty px-1 text-[15px] text-zinc-700 leading-relaxed dark:text-zinc-300"
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      {children}
    </motion.p>
  );
}

/* Demo: a photo book that is made while you ask about something else. */

const DEMO_ASK = "Make a photo book from my trip to Japan";
const TALK = [
  { you: true, text: "How do I write a thank you note to our host?" },
  {
    you: false,
    text: "Keep it short: thank them for the room, name one thing you loved, and say you hope to return. I can write it in Japanese too.",
  },
];
const REPLY = "Sure, let’s do that next.";

const DEMO_IDS = [
  "1490806843957-31f4c9a91c65",
  "1478436127897-769e1b3f0f36",
  "1493976040374-85c8e12f0c0e",
  "1524413840807-0c3cb6fa808d",
  "1503899036084-c55cdd92da26",
];
const photo = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=75`;
const DEMO_THUMBS = DEMO_IDS.slice(0, 3).map((id) => photo(id, 180, 240));
const DEMO_PAGES = DEMO_IDS.map((id) => photo(id, 360, 480));

const DEMO_MS = 13_000;
const DEMO_MINUTES = 6;
const DEMO_TICK = 250;
const LEAVES_AT = 0.2; // the job steps aside by itself if you don't press
const TALK_AT = [0.38, 0.52];

function useDemoJob(playing: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [extra, setExtra] = useState<{ id: number; text: string }[]>([]);
  // Your own messages end the scripted ones.
  const [stopAt, setStopAt] = useState(TALK.length);
  const progress = Math.min(1, elapsed / DEMO_MS);
  const running = playing && progress < 1;

  useEffect(() => {
    if (!running) {
      return;
    }
    const id = setInterval(() => setElapsed((ms) => ms + DEMO_TICK), DEMO_TICK);
    return () => clearInterval(id);
  }, [running]);

  const said = TALK_AT.filter((at) => progress >= at).length;
  const minutes = Math.ceil((1 - progress) * DEMO_MINUTES);
  return {
    progress,
    extra,
    away: choice ?? progress >= LEAVES_AT,
    setAway: setChoice,
    step: Math.min(stopAt, said),
    timeLeft: `${minutes} min left`,
    say: (text: string) => {
      const id = extra.length;
      setExtra([...extra, { id, text }]);
      if (id === 0) {
        setStopAt(said);
      }
    },
    restart: () => {
      setElapsed(0);
      setChoice(null);
      setExtra([]);
      setStopAt(TALK.length);
    },
  };
}

/** The whole demo: a job that runs by itself, with a chat around it. */
function DemoTask(props: AIBackgroundTaskProps) {
  const messages = useRef<HTMLDivElement>(null);
  const inView = useInView(messages, { amount: 0.5 });
  const [run, setRun] = useState(0);
  const demo = useDemoJob(inView);
  const still = useReducedMotion();
  const again = () => {
    demo.restart();
    setRun(run + 1);
  };
  return (
    <Task
      away={demo.away}
      before={<DemoAsk />}
      images={DEMO_THUMBS}
      key={run}
      messages={messages}
      name="your photo book"
      result={<PhotoBook onAgain={again} still={still} />}
      timeLeft={demo.timeLeft}
      {...props}
      onAwayChange={(away) => {
        demo.setAway(away);
        props.onAwayChange?.(away);
      }}
      onSend={(message) => {
        demo.say(message);
        props.onSend?.(message);
      }}
      progress={demo.progress}
    >
      <DemoTalk extra={demo.extra} step={demo.step} />
    </Task>
  );
}

/** The message that started it, with the photos it came with. */
function DemoAsk() {
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-1.5">
        {DEMO_THUMBS.map((src) => (
          // biome-ignore lint/performance/noImgElement: fixed-size demo photo
          <img
            alt=""
            className="size-[68px] rounded-[14px] object-cover"
            draggable={false}
            height={240}
            key={src}
            src={src}
            width={180}
          />
        ))}
        <span className="flex size-[68px] items-center justify-center rounded-[14px] bg-zinc-100 font-medium text-[14px] text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
          +211
        </span>
      </div>
      <Bubble>{DEMO_ASK}</Bubble>
    </div>
  );
}

function DemoTalk({
  step,
  extra,
}: {
  step: number;
  extra: { id: number; text: string }[];
}) {
  return (
    <>
      {TALK.slice(0, step).map(({ you, text }) =>
        you ? (
          <Bubble key={text}>{text}</Bubble>
        ) : (
          <Reply key={text}>{text}</Reply>
        )
      )}
      {extra.map(({ id, text }) => (
        <DemoAnswer key={id} text={text} />
      ))}
    </>
  );
}

function DemoAnswer({ text }: { text: string }) {
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setAnswered(true), 700);
    return () => clearTimeout(id);
  }, []);
  return (
    <>
      <Bubble>{text}</Bubble>
      {answered && <Reply>{REPLY}</Reply>}
    </>
  );
}

const SPREAD = [
  { x: 0, y: 6, rotate: -3 },
  { x: -46, y: 10, rotate: -11 },
  { x: 46, y: 10, rotate: 8 },
  { x: -84, y: 22, rotate: -18 },
  { x: 84, y: 22, rotate: 16 },
];

/** The finished book: the pictures fan out of the pile as it comes back. */
function PhotoBook({
  onAgain,
  still,
}: {
  onAgain: () => void;
  still: boolean | null;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-[20px] bg-zinc-50 dark:bg-zinc-800/60"
      initial={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
    >
      <div className="relative flex h-[186px] justify-center pt-5">
        {DEMO_PAGES.map((src, i) => (
          <motion.span
            animate={SPREAD[i]}
            className="absolute"
            initial={still ? false : { x: 0, y: 90, rotate: 0 }}
            key={src}
            style={{ zIndex: DEMO_PAGES.length - i }}
            transition={{
              type: "spring",
              stiffness: 210,
              damping: 22,
              delay: 0.12 + i * 0.05,
            }}
          >
            {/* biome-ignore lint/performance/noImgElement: fixed-size demo photo */}
            <img
              alt=""
              className="h-[128px] w-24 rounded-[12px] object-cover shadow-[0_0_0_2px_white,0_6px_16px_rgb(0_0_0/0.22)] dark:shadow-[0_0_0_2px_var(--color-zinc-800),0_6px_16px_rgb(0_0_0/0.55)]"
              draggable={false}
              height={480}
              src={src}
              width={360}
            />
          </motion.span>
        ))}
      </div>
      <div className="relative z-10 flex items-center gap-3 bg-zinc-50 px-4 py-3.5 dark:bg-[#212124]">
        <Check
          aria-hidden="true"
          className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          strokeWidth={2.5}
        />
        <p className="min-w-0 flex-1 truncate text-[14px] text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-950 dark:text-white">
            Two weeks in Japan
          </span>
          , 24 pages
        </p>
        <button
          className={cn(
            "relative h-9 shrink-0 rounded-full bg-white px-3.5 font-medium text-[14px] text-zinc-900 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] dark:hover:bg-zinc-700",
            FOCUS
          )}
          onClick={onAgain}
          type="button"
        >
          Make another
        </button>
      </div>
    </motion.div>
  );
}

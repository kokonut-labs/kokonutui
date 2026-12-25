"use client";

/**
 * @author: @kokonutui
 * @description: AI Chat
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ChatMessage {
  /** Stable across renders, e.g. the AI SDK message id. */
  id: string;
  role: "user" | "assistant";
  /** The message's text. For AI SDK messages, join the text parts. */
  text: string;
}

/** The AI SDK's `useChat` status, so it can be passed straight in. */
export type ChatStatus = "ready" | "submitted" | "streaming" | "error";

export type Feedback = "up" | "down" | null;

export interface AIChatProps extends Omit<ComponentProps<"div">, "children"> {
  /** The conversation, oldest first. A demo chat runs when omitted. */
  messages?: ChatMessage[];
  /** Where the latest reply is. Defaults to "ready". */
  status?: ChatStatus;
  /** Called with the text when the person sends a message. */
  onSend?: (text: string) => void;
  /** Called when Stop is pressed while a reply streams. */
  onStop?: () => void;
  /** Called with a reply's id when Retry is pressed under it. */
  onRetry?: (id: string) => void;
  /** Called when a reply is rated, or the rating is taken back (null). */
  onFeedback?: (id: string, value: Feedback) => void;
  placeholder?: string;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const AT_BOTTOM = 8;
const PAD = 16;
const WORDS = /(\s+)/;

const DEMO_HISTORY: ChatMessage[] = [
  {
    id: "u1",
    role: "user",
    text: "I have one free Saturday in Seoul. I want it slow, no big sights.",
  },
  {
    id: "a1",
    role: "assistant",
    text: "Then stay on the west side of Gyeongbokgung, in Seochon. Start late with coffee at a hanok café on Nuha-ro, walk up to Suseong-dong Valley before lunch while it is still quiet, and spend the afternoon in the small bookshops along Jahamun-ro. It is a neighbourhood you can cross on foot in twenty minutes, so nothing needs a plan.",
  },
  {
    id: "u2",
    role: "user",
    text: "And if it rains?",
  },
  {
    id: "a2",
    role: "assistant",
    text: "Swap the valley for the Park No-soo house, a 1930s villa turned gallery, and the Daelim Museum a few streets south. Both are ten minutes apart and the walk between them is mostly under eaves.",
  },
];

const DEMO_DRAFT = "Where should I eat at the end of the day?";

const DEMO_REPLIES = [
  "Walk ten minutes east to Tongin Market before it closes at six and buy a tray of small dishes with the old brass coins they sell at the door. For dinner, go back toward Sajik-ro for Korean barbecue: most places there grill pork neck over charcoal, and the side dishes keep coming without asking. Book nothing. On a Saturday the wait is short before seven, and the street gets quieter once the market shuts. If you still have room, the hotteok stand at the corner of Jahamun-ro stays open late, and it is the only queue worth joining all day. End on the bench by the Sajik Park gate: the lanterns come on around half past seven and it is the slowest part of the neighbourhood.",
  "Take the 7022 bus up to Buam-dong and ride it to the last stop for the view back over the city. The cafés up there stay open late and are almost empty after dark.",
];

/** A message's turns: each starts with a person's message. */
function toTurns(messages: ChatMessage[]) {
  const turns: ChatMessage[][] = [];
  for (const message of messages) {
    const last = turns.at(-1);
    if (message.role === "user" || !last) {
      turns.push([message]);
    } else {
      last.push(message);
    }
  }
  return turns;
}

/**
 * The demo's own chat: replies stream word by word, Stop and Retry work, and
 * every send gets the next canned reply.
 */
function useDemoChat(active: boolean) {
  const [messages, setMessages] = useState(DEMO_HISTORY);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sent = useRef(0);
  /** Each reply in full, so Retry after Stop has all of it. */
  const replies = useRef(new Map<string, string>());

  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const stream = useCallback((id: string, full: string) => {
    replies.current.set(id, full);
    const words = full.split(WORDS);
    let shown = 0;
    setStatus("submitted");
    const tick = () => {
      shown = Math.min(words.length, shown + 2 + Math.floor(Math.random() * 4));
      const text = words.slice(0, shown).join("");
      setStatus(shown >= words.length ? "ready" : "streaming");
      setMessages((list) => {
        const rest = list.filter((m) => m.id !== id);
        return [...rest, { id, role: "assistant", text }];
      });
      if (shown < words.length) {
        timer.current = setTimeout(tick, 45 + Math.random() * 50);
      }
    };
    timer.current = setTimeout(tick, 700);
  }, []);

  const send = (text: string) => {
    if (!active) {
      return;
    }
    clear();
    const n = sent.current++;
    const reply = DEMO_REPLIES[n % DEMO_REPLIES.length];
    setMessages((list) => [...list, { id: `u-${n}`, role: "user", text }]);
    stream(`a-${n}`, reply);
  };

  const stop = () => {
    clear();
    setStatus("ready");
  };

  const retry = (id: string) => {
    const old = messages.find((m) => m.id === id);
    if (!old) {
      return;
    }
    clear();
    // A new id, as a regenerated message gets one, so it streams in afresh.
    setMessages((list) => list.filter((m) => m.id !== id));
    stream(`${id}~`, replies.current.get(id) ?? old.text);
  };

  return { messages, status, send, stop, retry };
}

/**
 * Whether the bottom of the thread is in view, kept up to date as the
 * person scrolls and as the reply grows under them.
 */
function useAtBottom(
  viewport: React.RefObject<HTMLDivElement | null>,
  content: React.RefObject<HTMLDivElement | null>
) {
  const [atBottom, setAtBottom] = useState(true);
  const check = useCallback(() => {
    const el = viewport.current;
    if (el) {
      setAtBottom(
        el.scrollHeight - el.scrollTop - el.clientHeight <= AT_BOTTOM
      );
    }
  }, [viewport]);

  useEffect(() => {
    const el = content.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [content, check]);

  return { atBottom, check };
}

/** The viewport's inner height, so the newest turn can fill it. */
function useViewportHeight(viewport: React.RefObject<HTMLDivElement | null>) {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const el = viewport.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(el.clientHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, [viewport]);
  return height;
}

const smooth = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

export default function AIChat({
  messages: messagesProp,
  status: statusProp,
  onSend,
  onStop,
  onRetry,
  onFeedback,
  placeholder = "Ask anything",
  className,
  ...props
}: AIChatProps) {
  const isDemo = messagesProp === undefined;
  const demo = useDemoChat(isDemo);
  const messages = messagesProp ?? demo.messages;
  const status = isDemo ? demo.status : (statusProp ?? "ready");
  const responding = status === "submitted" || status === "streaming";

  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const lastTurn = useRef<HTMLDivElement>(null);
  const { atBottom, check } = useAtBottom(viewport, content);
  const viewportHeight = useViewportHeight(viewport);

  // The turn the person started here. It is given the viewport's height and
  // scrolled to the top, so the reply streams into space that is already
  // there and nothing under the person's eyes moves.
  const turns = toTurns(messages);
  const lastUser = turns.at(-1)?.[0];
  const [pinned, setPinned] = useState<string | null>(null);
  const seen = useRef(lastUser?.id);

  useLayoutEffect(() => {
    const el = viewport.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  useLayoutEffect(() => {
    if (!lastUser || lastUser.id === seen.current) {
      return;
    }
    seen.current = lastUser.id;
    if (lastUser.role === "user") {
      setPinned(lastUser.id);
    }
  }, [lastUser]);

  useLayoutEffect(() => {
    const el = viewport.current;
    const turn = lastTurn.current;
    if (!(pinned && el && turn)) {
      return;
    }
    el.scrollTo({ top: turn.offsetTop - PAD, behavior: smooth() });
  }, [pinned]);

  const toBottom = () => {
    const el = viewport.current;
    el?.scrollTo({ top: el.scrollHeight, behavior: smooth() });
  };

  const send = (text: string) => {
    if (isDemo) {
      demo.send(text);
    } else {
      onSend?.(text);
    }
  };
  const stop = () => (isDemo ? demo.stop() : onStop?.());
  const retry = isDemo ? demo.retry : onRetry;

  const lastReply = messages.at(-1);
  const streamingId =
    status === "streaming" && lastReply?.role === "assistant"
      ? lastReply.id
      : null;
  const waiting = status === "submitted" && lastReply?.role === "user";

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={status}
        {...props}
        className={cn(
          "relative flex h-[560px] w-full max-w-xl flex-col overflow-hidden",
          className
        )}
      >
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)] [scrollbar-width:thin]"
            onScroll={check}
            ref={viewport}
          >
            <div className="flex flex-col gap-6 px-4 pt-4 pb-6" ref={content}>
              {turns.map((turn, i) => {
                const isLast = i === turns.length - 1;
                const fill =
                  isLast && pinned === turn[0].id && viewportHeight > 0;
                return (
                  <div
                    className="flex flex-col gap-4"
                    key={turn[0].id}
                    ref={isLast ? lastTurn : undefined}
                    style={
                      fill
                        ? { minHeight: viewportHeight - PAD - 24 }
                        : undefined
                    }
                  >
                    {turn.map((message) =>
                      message.role === "user" ? (
                        <UserBubble
                          fresh={pinned === message.id}
                          key={message.id}
                          text={message.text}
                        />
                      ) : (
                        <Reply
                          isLatest={message.id === lastReply?.id}
                          key={message.id}
                          message={message}
                          onFeedback={onFeedback}
                          onRetry={
                            responding || message.id !== lastReply?.id
                              ? undefined
                              : retry
                          }
                          streaming={message.id === streamingId}
                        />
                      )
                    )}
                    {isLast && waiting ? <Thinking /> : null}
                    {isLast && status === "error" ? (
                      <p className="flex items-center gap-2 text-[13px] text-rose-600 dark:text-rose-400">
                        Something went wrong.
                        {lastReply && retry ? (
                          <button
                            className="rounded-full px-2 py-0.5 font-medium underline-offset-2 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-rose-500/40"
                            onClick={() => retry(lastReply.id)}
                            type="button"
                          >
                            Retry
                          </button>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <JumpPill
            onClick={toBottom}
            show={!atBottom}
            streaming={streamingId !== null}
          />
        </div>

        <Composer
          initial={isDemo ? DEMO_DRAFT : ""}
          onSend={send}
          onStop={stop}
          placeholder={placeholder}
          responding={responding}
        />
        <p aria-live="polite" className="sr-only">
          {status === "streaming" ? "Replying" : ""}
        </p>
      </div>
    </MotionConfig>
  );
}

function UserBubble({ text, fresh }: { text: string; fresh: boolean }) {
  return (
    <motion.p
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      className="max-w-[85%] self-end whitespace-pre-wrap text-pretty break-words rounded-[20px] rounded-br-md bg-gradient-to-b from-zinc-50 to-zinc-100 px-3.5 py-2 text-[14px] text-zinc-800 leading-snug shadow-[inset_0_1px_0_rgb(255_255_255),0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05] dark:from-zinc-800 dark:to-zinc-800/80 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:ring-white/[0.06]"
      initial={fresh ? { opacity: 0, transform: "translateY(8px)" } : false}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      {text}
    </motion.p>
  );
}

/**
 * Words that arrive while streaming fade in; the text that was already
 * there never re-renders its animation.
 */
function StreamedText({
  text,
  streaming,
}: {
  text: string;
  streaming: boolean;
}) {
  const [settled] = useState(() => (streaming ? 0 : text.length));
  const words = text.split(WORDS);
  let offset = 0;
  return (
    <>
      {words.map((word) => {
        const start = offset;
        offset += word.length;
        // Text that opens with a space splits into an empty first word.
        if (start < settled || !word) {
          return word;
        }
        return (
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            initial={{ opacity: 0, filter: "blur(3px)" }}
            key={start}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            {word}
          </motion.span>
        );
      })}
      {streaming ? (
        <motion.span
          animate={{ opacity: [1, 0.45, 1] }}
          aria-hidden="true"
          className="ml-1 inline-block size-2 translate-y-[-1px] rounded-full bg-gradient-to-br from-indigo-400 to-fuchsia-500 align-middle shadow-[0_0_8px_rgb(139_92_246/0.6)]"
          transition={{
            duration: 1,
            ease: "easeInOut",
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      ) : null}
    </>
  );
}

function Reply({
  message,
  streaming,
  isLatest,
  onRetry,
  onFeedback,
}: {
  message: ChatMessage;
  streaming: boolean;
  isLatest: boolean;
  onRetry?: (id: string) => void;
  onFeedback?: (id: string, value: Feedback) => void;
}) {
  return (
    <div className="group/reply flex flex-col gap-1.5">
      <div className="text-pretty break-words text-[15px] text-zinc-800 leading-7 dark:text-zinc-200">
        <StreamedText streaming={streaming} text={message.text} />
      </div>
      <AnimatePresence initial={false}>
        {streaming ? null : (
          <motion.div
            animate={{ opacity: 1 }}
            initial={{ opacity: 0 }}
            transition={{ duration: 0.2, delay: 0.1 }}
          >
            <Actions
              alwaysShown={isLatest}
              id={message.id}
              onFeedback={onFeedback}
              onRetry={onRetry}
              text={message.text}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const iconButton = cn(
  "group/tip relative flex size-7 items-center justify-center rounded-full text-zinc-500 outline-hidden",
  "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
  "hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-indigo-500/40",
  "disabled:pointer-events-none disabled:opacity-40",
  "dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
);

/** A small label that shows after a beat when the pointer rests on a button. */
function Tip({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 translate-y-0.5 whitespace-nowrap rounded-md bg-zinc-900 px-1.5 py-0.5 text-[11px] text-white opacity-0 shadow-[0_4px_12px_rgb(0_0_0/0.15)] transition-[opacity,translate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-zinc-100 dark:text-zinc-900 [@media(hover:hover)]:group-hover/tip:translate-y-0 [@media(hover:hover)]:group-hover/tip:opacity-100 [@media(hover:hover)]:group-hover/tip:delay-300"
    >
      {children}
    </span>
  );
}

const face =
  "absolute inset-0 flex items-center justify-center transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]";

/** Two icons in one slot that crossfade, so the button reads as one control. */
function Swap({
  on,
  off,
  active,
}: {
  on: ReactNode;
  off: ReactNode;
  active: boolean;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(face, active ? "opacity-0 blur-[2px]" : "opacity-100")}
      >
        {off}
      </span>
      <span
        aria-hidden="true"
        className={cn(face, active ? "opacity-100" : "opacity-0 blur-[2px]")}
      >
        {on}
      </span>
    </>
  );
}

function Actions({
  id,
  text,
  alwaysShown,
  onRetry,
  onFeedback,
}: {
  id: string;
  text: string;
  alwaysShown: boolean;
  onRetry?: (id: string) => void;
  onFeedback?: (id: string, value: Feedback) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState<Feedback>(null);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const reset = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(reset);
  }, [copied]);

  const rate = (value: Exclude<Feedback, null>) => {
    const next = rating === value ? null : value;
    setRating(next);
    onFeedback?.(id, next);
  };

  return (
    <div
      className={cn(
        "-ml-1.5 flex items-center gap-0.5 transition-opacity duration-150",
        // Older replies keep their row out of the way until hovered.
        !alwaysShown &&
          "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:group-hover/reply:opacity-100"
      )}
    >
      <button
        aria-label={copied ? "Copied" : "Copy reply"}
        className={iconButton}
        onClick={() => {
          navigator.clipboard?.writeText(text).then(
            () => setCopied(true),
            () => undefined
          );
        }}
        type="button"
      >
        <Swap
          active={copied}
          off={<Copy className="size-3.5" />}
          on={
            <Check
              className="size-3.5 text-indigo-600 dark:text-indigo-400"
              strokeWidth={2.5}
            />
          }
        />
        <Tip>Copy</Tip>
      </button>
      <button
        aria-label="Good reply"
        aria-pressed={rating === "up"}
        className={cn(
          iconButton,
          rating === "up" && "text-indigo-600 dark:text-indigo-400"
        )}
        onClick={() => rate("up")}
        type="button"
      >
        <ThumbUp filled={rating === "up"} />
        <Tip>Good reply</Tip>
      </button>
      <button
        aria-label="Bad reply"
        aria-pressed={rating === "down"}
        className={cn(
          iconButton,
          rating === "down" && "text-rose-600 dark:text-rose-400"
        )}
        onClick={() => rate("down")}
        type="button"
      >
        <ThumbDown filled={rating === "down"} />
        <Tip>Bad reply</Tip>
      </button>
      <button
        aria-label="Retry"
        className={iconButton}
        disabled={!onRetry}
        onClick={() => onRetry?.(id)}
        type="button"
      >
        <RotateCcw className="size-3.5" />
        <Tip>Retry</Tip>
      </button>
      <AnimatePresence>
        {copied ? (
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className="pl-1 text-[12px] text-zinc-500 dark:text-zinc-400"
            exit={{ opacity: 0, filter: "blur(2px)" }}
            initial={{ opacity: 0, filter: "blur(2px)" }}
            transition={{ duration: 0.18 }}
          >
            Copied
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** The thumb fills from its base when chosen and empties when taken back. */
function ThumbUp({ filled }: { filled: boolean }) {
  return (
    <span className="relative size-3.5">
      <ThumbsUp className="absolute inset-0 size-3.5" />
      <ThumbsUp
        className={cn(
          "absolute inset-0 size-3.5 fill-current transition-[clip-path] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          filled
            ? "[clip-path:inset(0_0_0_0)]"
            : "[clip-path:inset(100%_0_0_0)]"
        )}
      />
    </span>
  );
}

function ThumbDown({ filled }: { filled: boolean }) {
  return (
    <span className="relative size-3.5">
      <ThumbsDown className="absolute inset-0 size-3.5" />
      <ThumbsDown
        className={cn(
          "absolute inset-0 size-3.5 fill-current transition-[clip-path] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          filled
            ? "[clip-path:inset(0_0_0_0)]"
            : "[clip-path:inset(0_0_100%_0)]"
        )}
      />
    </span>
  );
}

/** Before the first word: a small orb that turns, and the word Thinking. */
function Thinking() {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      aria-label="Thinking"
      className="flex h-7 items-center gap-2"
      initial={{ opacity: 0 }}
      role="status"
      transition={{ duration: 0.2, delay: 0.15 }}
    >
      <span className="relative size-3.5">
        <motion.span
          animate={{ rotate: 360 }}
          className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#818cf8,#e879f9,#38bdf8,#818cf8)] blur-[0.5px] [mask:radial-gradient(circle,transparent_52%,#000_56%)]"
          transition={{
            duration: 1.6,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      </span>
      <Shimmer>Thinking</Shimmer>
    </motion.div>
  );
}

/** Sweeps a light across text while it runs; off for reduced motion. */
function Shimmer({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 1600, iterations: Number.POSITIVE_INFINITY, easing: "linear" }
    );
    return () => sweep.cancel();
  }, []);
  return (
    <span
      className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-[14px] text-transparent [--base:#a1a1aa] [background-image:linear-gradient(90deg,var(--base)_38%,#6366f1_50%,var(--base)_62%)] dark:[--base:#71717a] dark:[background-image:linear-gradient(90deg,var(--base)_38%,#c7d2fe_50%,var(--base)_62%)]"
      ref={ref}
    >
      {children}
    </span>
  );
}

/**
 * Shown when the person is not at the bottom. While a reply is still being
 * written below the fold it widens to say so.
 */
function JumpPill({
  show,
  streaming,
  onClick,
}: {
  show: boolean;
  streaming: boolean;
  onClick: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
      <AnimatePresence>
        {show ? (
          <motion.button
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            aria-label={streaming ? "Jump to the new reply" : "Jump to latest"}
            className={cn(
              "pointer-events-auto flex h-8 items-center gap-1.5 overflow-hidden rounded-full bg-white px-2 text-[12.5px] text-zinc-700 outline-hidden",
              "shadow-[0_1px_2px_rgb(0_0_0/0.06),0_6px_16px_-6px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.08]",
              "transition-colors duration-150 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500/50",
              "dark:bg-zinc-800 dark:text-zinc-200 dark:ring-white/10 dark:hover:text-white"
            )}
            exit={{ opacity: 0, transform: "translateY(6px) scale(0.96)" }}
            initial={{ opacity: 0, transform: "translateY(6px) scale(0.96)" }}
            layout
            onClick={onClick}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            type="button"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {streaming ? (
                <motion.span
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5 pl-1 font-medium"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  key="new"
                  transition={{ duration: 0.15 }}
                >
                  <motion.span
                    animate={{ opacity: [1, 0.3, 1] }}
                    className="size-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400"
                    transition={{
                      duration: 1,
                      repeat: Number.POSITIVE_INFINITY,
                    }}
                  />
                  New reply
                </motion.span>
              ) : null}
            </AnimatePresence>
            <motion.span layout="position">
              <ArrowDown className="size-4" />
            </motion.span>
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Composer({
  initial,
  placeholder,
  responding,
  onSend,
  onStop,
}: {
  initial: string;
  placeholder: string;
  responding: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !responding;

  // Grow with the text, up to five lines, then scroll.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the text changes
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [value]);

  const submit = () => {
    if (!canSend) {
      return;
    }
    onSend(value.trim());
    setValue("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="shrink-0 px-3 pt-2 pb-3">
      <div className="rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] transition-[background-color,box-shadow] duration-200 has-[textarea:focus-visible]:bg-indigo-500/[0.07] has-[textarea:focus-visible]:ring-indigo-500/20 dark:bg-white/[0.035] dark:ring-white/[0.04] dark:has-[textarea:focus-visible]:bg-indigo-400/[0.08] dark:has-[textarea:focus-visible]:ring-indigo-400/25">
        <div
          className={cn(
            "flex items-end gap-2 rounded-[18px] bg-white py-1.5 pr-1.5 pl-4 ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:ring-white/[0.08]",
            "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)]",
            "transition-shadow duration-150 has-[textarea:focus-visible]:ring-indigo-500/30 dark:has-[textarea:focus-visible]:ring-indigo-400/30"
          )}
        >
          <textarea
            aria-label="Message"
            className="min-h-8 flex-1 resize-none bg-transparent py-[5px] text-[14px] text-zinc-900 leading-[22px] caret-indigo-500 outline-hidden placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 [@media(pointer:coarse)]:text-base"
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            ref={ref}
            rows={1}
            value={value}
          />
          <span
            aria-hidden="true"
            className={cn(
              "mb-[7px] hidden h-[18px] items-center rounded-[5px] bg-zinc-50 px-1.5 font-sans text-[10.5px] text-zinc-500 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_0_rgb(0_0_0/0.06)] transition-opacity duration-150 sm:flex dark:bg-white/[0.05] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)] [@media(pointer:coarse)]:hidden",
              canSend ? "opacity-100" : "opacity-0"
            )}
          >
            ↵ send
          </span>
          <button
            aria-label={responding ? "Stop response" : "Send message"}
            className={cn(
              "relative size-8 shrink-0 rounded-full",
              "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500/60",
              "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
              responding || canSend
                ? "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] hover:bg-zinc-800 active:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                : "bg-black/5 text-black/30 dark:bg-white/10 dark:text-white/30"
            )}
            disabled={!(responding || canSend)}
            onClick={responding ? onStop : submit}
            type="button"
          >
            <Swap
              active={responding}
              off={<ArrowUp className="size-4" strokeWidth={2.25} />}
              on={<span className="size-2.5 rounded-[2px] bg-current" />}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

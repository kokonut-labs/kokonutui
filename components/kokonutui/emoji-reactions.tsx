"use client";

/**
 * @author: @dorianbaffier
 * @description: Emoji Reactions
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { SmilePlus } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface MessageReaction {
  emoji: string;
  /** Who reacted. */
  name: string;
}

export interface ReactionMessage {
  id: string;
  text: string;
  name: string;
  /** Image URL. Without one, the first letter shows. */
  avatar?: string;
  /** Yours sit on the right. */
  mine?: boolean;
  /** Everyone else's reactions. */
  reactions?: MessageReaction[];
  /** The emoji you already picked. */
  myReaction?: string;
}

export interface EmojiChoice {
  emoji: string;
  label: string;
}

export interface EmojiReactionsProps
  extends Omit<ComponentProps<"div">, "children"> {
  messages?: ReactionMessage[];
  /** What the tray offers. A double tap sends the first one. */
  emojis?: EmojiChoice[];
  /** Called with `null` when you take your reaction back. */
  onReact?: (messageId: string, emoji: string | null) => void;
  /** Line under the chat. Pass an empty string to leave it out. */
  hint?: string;
}

const face = (seed: string, tint: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${seed}&size=128&scale=138&translateY=6&backgroundColor=${tint}`;
const DEMO_MESSAGES: ReactionMessage[] = [
  {
    id: "scarf",
    name: "Sofia",
    avatar: face("Sofia", "ffdfbf"),
    text: "I found your scarf. It was in the piano.",
    reactions: [{ name: "Theo", emoji: "😂" }],
  },
  { id: "piano", name: "You", mine: true, text: "In the piano??" },
  {
    id: "sunday",
    name: "Theo",
    avatar: face("Theo", "b6e3f4"),
    text: "That explains the D. I’ll bring it on Sunday with the soup pot and your umbrella.",
  },
];
const EMOJIS: EmojiChoice[] = [
  { emoji: "❤️", label: "Love" },
  { emoji: "👍", label: "Like" },
  { emoji: "😂", label: "Haha" },
  { emoji: "😮", label: "Wow" },
  { emoji: "😢", label: "Sad" },
  { emoji: "🙏", label: "Thanks" },
];

const EASE = [0.23, 1, 0.32, 1] as const;
const STICK = { type: "spring", duration: 0.5, bounce: 0.35 } as const;
/** How crooked each sticker sits, in degrees. */
const TILT = [-9, 7, -5];
const HOLD_MS = 420;
/** A finger that moves this far is scrolling, not holding. */
const SLOP = 10;
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900";

function Avatar({
  name,
  src,
  size,
  className,
}: {
  name: string;
  src?: string;
  size: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-center bg-cover bg-zinc-200 font-medium text-zinc-600 outline outline-1 outline-black/[0.06] -outline-offset-1",
        className
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        backgroundImage: src && `url(${JSON.stringify(src)})`,
      }}
    >
      {src ? null : name.charAt(0)}
    </span>
  );
}
/** The emoji tray over a held message. */
function Tray({
  id,
  mine,
  picked,
  emojis,
  onPick,
}: {
  id: string;
  mine: boolean;
  picked: string | null;
  emojis: EmojiChoice[];
  onPick: (emoji: string) => void;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, scale: 1, y: 0 }}
      aria-label="React"
      className={cn(
        "absolute bottom-full z-20 mb-2.5 flex rounded-full bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_12px_32px_-10px_rgb(0_0_0/0.28)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]",
        mine ? "right-0 origin-bottom-right" : "left-0 origin-bottom-left"
      )}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        const keys = [...e.currentTarget.querySelectorAll("button")];
        const at = keys.indexOf(document.activeElement as HTMLButtonElement);
        if (step && at >= 0) {
          e.preventDefault();
          keys[(at + step + keys.length) % keys.length].focus();
        }
      }}
      role="toolbar"
      transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
    >
      {emojis.map(({ emoji, label }, i) => (
        <motion.button
          animate={{ opacity: 1, y: 0 }}
          aria-label={label}
          aria-pressed={picked === emoji}
          className={cn(
            "group/emoji flex size-10 items-center justify-center rounded-full text-[23px] outline-none focus-visible:bg-zinc-100 sm:size-11 dark:focus-visible:bg-white/10",
            picked === emoji && "bg-zinc-100 dark:bg-white/15"
          )}
          initial={{ opacity: 0, y: 12 }}
          key={emoji}
          onClick={() => onPick(emoji)}
          transition={{
            delay: 0.04 + i * 0.025,
            type: "spring",
            duration: 0.4,
            bounce: 0.3,
          }}
          type="button"
        >
          <motion.span
            className="origin-bottom transition-[scale,translate] duration-150 ease-out group-hover/emoji:-translate-y-1 group-hover/emoji:scale-[1.25] group-focus-visible/emoji:scale-[1.25] motion-reduce:transition-none"
            layoutId={`${id}-${emoji}`}
            transition={STICK}
          >
            {emoji}
          </motion.span>
        </motion.button>
      ))}
    </motion.div>
  );
}

/** Stuck on the corner, slightly crooked, newest on top. */
function Stickers({
  id,
  mine,
  picked,
  reactions,
}: {
  id: string;
  mine: boolean;
  picked: string | null;
  reactions: MessageReaction[];
}) {
  const all = [
    ...reactions.map((r) => ({ ...r, own: false })),
    ...(picked ? [{ name: "you", emoji: picked, own: true }] : []),
  ];
  return (
    <div
      className={cn(
        "absolute -bottom-[18px] flex",
        mine ? "left-2" : "right-2"
      )}
    >
      <AnimatePresence initial={false}>
        {all.map((r, i) => (
          <motion.span
            animate={{ opacity: 1, scale: 1, rotate: TILT[i % TILT.length] }}
            className={cn(
              "relative flex size-[30px] items-center justify-center text-[17px] leading-none",
              i > 0 && "-ml-2"
            )}
            exit={{
              opacity: 0,
              scale: 0.7,
              rotate: 20,
              transition: { duration: 0.16 },
            }}
            initial={{
              opacity: 0,
              scale: 1.5,
              rotate: TILT[i % TILT.length] * 2.5,
            }}
            key={`${r.own ? "own" : r.name}-${r.emoji}`}
            transition={STICK}
          >
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              aria-hidden
              className="absolute inset-0 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-1px_rgb(0_0_0/0.18)] dark:bg-zinc-700 dark:shadow-[0_0_0_1px_rgb(0_0_0/0.5)]"
              initial={{ opacity: 0, scale: 0.6 }}
              transition={{ ...STICK, delay: 0.2 }}
            />
            <motion.span
              className="relative"
              layoutId={r.own ? `${id}-${r.emoji}` : undefined}
              transition={STICK}
            >
              {r.emoji}
            </motion.span>
            <span className="sr-only">from {r.name}</span>
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Hold a message to lift it out of the chat, then stick a reaction on it. */
export default function EmojiReactions({
  messages = DEMO_MESSAGES,
  emojis = EMOJIS,
  onReact,
  hint = "Hold a message, or double-tap to love it",
  className,
  ...props
}: EmojiReactionsProps) {
  const scope = useId();
  /** What you picked here, over what came with the messages. */
  const [picks, setPicks] = useState<Record<string, string | null>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [pressing, setPressing] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const from = useRef({ x: 0, y: 0 });
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!held) {
      return;
    }
    const onPointer = (e: globalThis.PointerEvent) => {
      if (!(e.target as Element).closest?.("[data-held]")) {
        setHeld(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHeld(null);
        opener.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [held]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const press = (id: string, e: PointerEvent) => {
    if (e.button !== 0) {
      return;
    }
    from.current = { x: e.clientX, y: e.clientY };
    opener.current = null;
    setPressing(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setPressing(null);
      setHeld(id);
    }, HOLD_MS);
  };
  const release = () => {
    clearTimeout(timer.current);
    setPressing(null);
  };

  const pickOf = (message: ReactionMessage) =>
    picks[message.id] === undefined
      ? (message.myReaction ?? null)
      : picks[message.id];

  const react = (message: ReactionMessage, emoji: string) => {
    const next = pickOf(message) === emoji ? null : emoji;
    setPicks((all) => ({ ...all, [message.id]: next }));
    onReact?.(message.id, next);
    setHeld(null);
    opener.current?.focus({ preventScroll: true });
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div
          {...props}
          className={cn(
            "flex w-full max-w-[380px] flex-col gap-6 pt-12 text-[15px] text-zinc-900 leading-snug dark:text-zinc-100",
            className
          )}
        >
          {messages.map((message) => {
            const mine = Boolean(message.mine);
            const up = held === message.id;
            const picked = pickOf(message);
            return (
              <div
                className={cn(
                  "group relative flex items-end gap-2 transition-[opacity,filter] duration-250 ease-out",
                  mine && "flex-row-reverse",
                  held && !up && "opacity-30 blur-[1.5px]",
                  up && "z-10"
                )}
                data-held={up || undefined}
                key={message.id}
              >
                {!mine && (
                  <Avatar name={message.name} size={28} src={message.avatar} />
                )}
                <div className="relative max-w-[76%]">
                  <AnimatePresence>
                    {up && (
                      <Tray
                        emojis={emojis}
                        id={`${scope}-${message.id}`}
                        mine={mine}
                        onPick={(emoji) => react(message, emoji)}
                        picked={picked}
                      />
                    )}
                  </AnimatePresence>
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: the button beside it does the same with a keyboard */}
                  {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: same */}
                  <div
                    className={cn(
                      "touch-manipulation select-none text-pretty break-words rounded-[20px] px-4 py-2.5 transition-[scale,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [-webkit-touch-callout:none] motion-reduce:transition-none",
                      mine
                        ? "origin-bottom-right rounded-br-md bg-sky-600 text-white"
                        : "origin-bottom-left rounded-bl-md bg-zinc-100 dark:bg-zinc-800",
                      pressing === message.id && "scale-[0.975]",
                      up &&
                        "scale-[1.025] shadow-[0_14px_32px_-14px_rgb(0_0_0/0.35)]"
                    )}
                    onContextMenu={(e) => {
                      // A long press on a phone would open the browser's own menu.
                      if (pressing || up) {
                        e.preventDefault();
                      }
                    }}
                    onDoubleClick={() =>
                      emojis[0] && react(message, emojis[0].emoji)
                    }
                    onPointerCancel={release}
                    onPointerDown={(e) => press(message.id, e)}
                    onPointerLeave={release}
                    onPointerMove={(e) => {
                      const x = e.clientX - from.current.x;
                      const y = e.clientY - from.current.y;
                      if (Math.hypot(x, y) > SLOP) {
                        release();
                      }
                    }}
                    onPointerUp={release}
                  >
                    {message.text}
                  </div>
                  <Stickers
                    id={`${scope}-${message.id}`}
                    mine={mine}
                    picked={picked}
                    reactions={message.reactions ?? []}
                  />
                </div>
                <button
                  aria-expanded={up}
                  aria-label={`React to ${mine ? "your message" : `${message.name}’s message`}`}
                  className={cn(
                    "mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-500 opacity-0 transition-[opacity,color,background-color] duration-150 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100",
                    !up && "focus-visible:opacity-100 group-hover:opacity-100",
                    FOCUS
                  )}
                  onClick={(e) => {
                    opener.current = e.currentTarget;
                    setHeld(message.id);
                    // Pressed with a key: go straight to the first emoji.
                    const row = e.currentTarget.parentElement;
                    if (e.detail === 0) {
                      requestAnimationFrame(() =>
                        row
                          ?.querySelector<HTMLElement>(
                            '[role="toolbar"] button'
                          )
                          ?.focus()
                      );
                    }
                  }}
                  type="button"
                >
                  <SmilePlus aria-hidden className="size-[18px]" />
                </button>
              </div>
            );
          })}
          {hint && (
            <motion.p
              animate={{ opacity: held ? 0 : 1 }}
              className="text-center text-[13px] text-zinc-500 dark:text-zinc-400"
              initial={false}
              transition={{ duration: 0.2, ease: EASE }}
            >
              {hint}
            </motion.p>
          )}
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

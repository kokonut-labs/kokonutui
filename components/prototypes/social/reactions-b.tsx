"use client";

import { SmilePlus } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EASE, Face, FOCUS } from "./lib";

const TRAY = [
  ["❤️", "Love"],
  ["👍", "Like"],
  ["😂", "Haha"],
  ["😮", "Wow"],
  ["😢", "Sad"],
  ["🙏", "Thanks"],
];
const ME = "Yuna";

interface Bubble {
  id: string;
  from: string;
  text: string;
  marks: { name: string; emoji: string }[];
}

const START: Bubble[] = [
  {
    id: "1",
    from: "Sofia",
    text: "I found your scarf. It was in the piano.",
    marks: [{ name: "Theo", emoji: "😂" }],
  },
  { id: "2", from: ME, text: "In the piano??", marks: [] },
  {
    id: "3",
    from: "Theo",
    text: "That explains the D. I’ll bring it on Sunday with the soup pot and your umbrella.",
    marks: [],
  },
];

const STICK = { type: "spring", duration: 0.5, bounce: 0.35 } as const;
const TILT = [-9, 7, -5];

/** Hold a message to lift it out of the chat, then stick a reaction on it. */
export default function ReactionsTapback() {
  const [chat, setChat] = useState(START);
  const [held, setHeld] = useState<string | null>(null);
  const [pressing, setPressing] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const from = useRef({ x: 0, y: 0 });
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!held) {
      return;
    }
    const away = (e: globalThis.PointerEvent) => {
      if (!(e.target as Element).closest?.("[data-held]")) {
        setHeld(null);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHeld(null);
        opener.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [held]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const press = (id: string) => (e: PointerEvent) => {
    from.current = { x: e.clientX, y: e.clientY };
    setPressing(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setPressing(null);
      setHeld(id);
    }, 420);
  };
  const release = () => {
    clearTimeout(timer.current);
    setPressing(null);
  };

  const mark = (id: string, emoji: string) => {
    setChat((list) =>
      list.map((b) => {
        if (b.id !== id) {
          return b;
        }
        const mine = b.marks.find((m) => m.name === ME);
        const rest = b.marks.filter((m) => m.name !== ME);
        return {
          ...b,
          marks: mine?.emoji === emoji ? rest : [...rest, { name: ME, emoji }],
        };
      })
    );
    setHeld(null);
    opener.current?.focus({ preventScroll: true });
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div
          className="flex w-full max-w-[380px] flex-col gap-6 pt-12 text-[15px] leading-snug"
          ref={root}
        >
          {chat.map((b) => {
            const mine = b.from === ME;
            const up = held === b.id;
            const my = b.marks.find((m) => m.name === ME)?.emoji;
            return (
              <div
                className={cn(
                  "group relative flex items-end gap-2 transition-[opacity,filter] duration-250 ease-out",
                  mine && "flex-row-reverse",
                  held && !up && "opacity-30 blur-[1.5px]",
                  up && "z-10"
                )}
                data-held={up || undefined}
                key={b.id}
              >
                {!mine && <Face name={b.from} size={28} />}
                <div className="relative max-w-[76%]">
                  <AnimatePresence>
                    {up && (
                      <motion.div
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        aria-label="React"
                        className={cn(
                          "absolute bottom-full z-20 mb-2.5 flex rounded-full bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_12px_32px_-10px_rgb(0_0_0/0.28)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]",
                          mine
                            ? "right-0 origin-bottom-right"
                            : "left-0 origin-bottom-left"
                        )}
                        exit={{
                          opacity: 0,
                          scale: 0.96,
                          transition: { duration: 0.12 },
                        }}
                        initial={{ opacity: 0, scale: 0.9, y: 6 }}
                        role="toolbar"
                        transition={{
                          type: "spring",
                          duration: 0.35,
                          bounce: 0.15,
                        }}
                      >
                        {TRAY.map(([emoji, label], i) => (
                          <motion.button
                            animate={{ opacity: 1, y: 0 }}
                            aria-label={label}
                            aria-pressed={my === emoji}
                            className={cn(
                              "group/e flex size-10 items-center justify-center rounded-full text-[23px] outline-none focus-visible:bg-zinc-100 sm:size-11 dark:focus-visible:bg-white/10",
                              my === emoji && "bg-zinc-100 dark:bg-white/15"
                            )}
                            initial={{ opacity: 0, y: 12 }}
                            key={emoji}
                            onClick={() => mark(b.id, emoji)}
                            transition={{
                              delay: 0.04 + i * 0.025,
                              type: "spring",
                              duration: 0.4,
                              bounce: 0.3,
                            }}
                            type="button"
                          >
                            <motion.span
                              className="origin-bottom transition-[scale,translate] duration-150 ease-out group-hover/e:-translate-y-1 group-hover/e:scale-[1.25] group-focus-visible/e:scale-[1.25]"
                              layoutId={`${b.id}-${emoji}`}
                              transition={STICK}
                            >
                              {emoji}
                            </motion.span>
                          </motion.button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: the button beside it does the same with a keyboard */}
                  <div
                    className={cn(
                      "touch-manipulation select-none text-pretty rounded-[20px] px-4 py-2.5 transition-[scale,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [-webkit-touch-callout:none]",
                      mine
                        ? "rounded-br-md bg-sky-600 text-white"
                        : "rounded-bl-md bg-zinc-100 dark:bg-zinc-800",
                      pressing === b.id && "scale-[0.975]",
                      up &&
                        "scale-[1.025] shadow-[0_14px_32px_-14px_rgb(0_0_0/0.35)]",
                      mine ? "origin-bottom-right" : "origin-bottom-left"
                    )}
                    onContextMenu={(e) => e.preventDefault()}
                    onDoubleClick={() => mark(b.id, "❤️")}
                    onPointerCancel={release}
                    onPointerDown={press(b.id)}
                    onPointerLeave={release}
                    onPointerMove={(e) => {
                      if (
                        Math.hypot(
                          e.clientX - from.current.x,
                          e.clientY - from.current.y
                        ) > 10
                      ) {
                        release();
                      }
                    }}
                    onPointerUp={release}
                  >
                    {b.text}
                  </div>

                  {/* Stuck on the corner, slightly crooked, newest on top. */}
                  <div
                    className={cn(
                      "absolute -bottom-[18px] flex",
                      mine ? "left-2" : "right-2"
                    )}
                  >
                    <AnimatePresence>
                      {b.marks.map((m, i) => (
                        <motion.span
                          animate={{
                            opacity: 1,
                            scale: 1,
                            rotate: TILT[i % 3],
                          }}
                          className={cn(
                            "group/m relative flex size-[30px] items-center justify-center text-[17px] leading-none",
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
                            rotate: TILT[i % 3] * 2.5,
                          }}
                          key={`${m.name}-${m.emoji}`}
                          transition={STICK}
                        >
                          <motion.span
                            animate={{ opacity: 1, scale: 1 }}
                            aria-hidden
                            className="absolute inset-0 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-1px_rgb(0_0_0/0.18)] dark:bg-zinc-700 dark:shadow-[0_0_0_2px_var(--color-zinc-950)]"
                            initial={{ opacity: 0, scale: 0.6 }}
                            transition={{ ...STICK, delay: 0.2 }}
                          />
                          <motion.span
                            className="relative"
                            layoutId={
                              m.name === ME ? `${b.id}-${m.emoji}` : undefined
                            }
                            transition={STICK}
                          >
                            {m.emoji}
                          </motion.span>
                          <span className="sr-only">
                            from {m.name === ME ? "you" : m.name}
                          </span>
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
                <button
                  aria-expanded={up}
                  aria-label="React to message"
                  className={cn(
                    "mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-[opacity,color,background-color] duration-150 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100",
                    up
                      ? "opacity-0"
                      : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
                    FOCUS
                  )}
                  onClick={(e) => {
                    opener.current = e.currentTarget;
                    setHeld(b.id);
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
          <motion.p
            animate={{ opacity: held ? 0 : 1 }}
            className="text-center text-[13px] text-zinc-500 dark:text-zinc-400"
            initial={false}
            transition={{ duration: 0.2, ease: EASE }}
          >
            Hold a message, or double-tap to love it
          </motion.p>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

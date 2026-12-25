"use client";

import { SmilePlus } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE, Face, FOCUS, Rolling } from "./lib";

interface Reaction {
  emoji: string;
  label: string;
  who: string[];
}

const START: Reaction[] = [
  { emoji: "🎉", label: "party", who: ["Theo", "Ines", "Noah", "Lena", "Jun"] },
  { emoji: "👀", label: "eyes", who: ["Sofia", "Priya"] },
];
const PICKS = [
  ["👍", "thumbs up"],
  ["❤️", "heart"],
  ["😂", "laughing"],
  ["🎉", "party"],
  ["🔥", "fire"],
  ["👀", "eyes"],
];
const ME = "Yuna";
const SPRING = { type: "spring", duration: 0.45, bounce: 0.22 } as const;

const sentence = (who: string[]) => {
  const all = who.map((w) => (w === ME ? "You" : w));
  const sorted = [
    ...all.filter((w) => w === "You"),
    ...all.filter((w) => w !== "You"),
  ];
  if (sorted.length === 1) {
    return sorted[0];
  }
  if (sorted.length > 3) {
    return `${sorted.slice(0, 2).join(", ")} and ${sorted.length - 2} others`;
  }
  return `${sorted.slice(0, -1).join(", ")} and ${sorted.at(-1)}`;
};

/** The add button opens into the picker, and the pick drops into the row. */
export default function ReactionsRow() {
  const [list, setList] = useState(START);
  const [open, setOpen] = useState(false);
  const [flying, setFlying] = useState<string | null>(null);
  const [tip, setTip] = useState<{ emoji: string; x: number } | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);

  const toggle = (emoji: string, label: string) =>
    setList((old) => {
      const found = old.find((r) => r.emoji === emoji);
      if (!found) {
        return [...old, { emoji, label, who: [ME] }];
      }
      const mine = found.who.includes(ME);
      return old
        .map((r) =>
          r.emoji === emoji
            ? {
                ...r,
                who: mine ? r.who.filter((w) => w !== ME) : [...r.who, ME],
              }
            : r
        )
        .filter((r) => r.who.length > 0);
    });

  useEffect(() => {
    if (!open) {
      return;
    }
    const away = (e: PointerEvent) => {
      if (!picker.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };

  const shown = tip && list.find((r) => r.emoji === tip.emoji);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className={cn(CARD, "flex w-full max-w-[460px] gap-3 p-4 sm:p-5")}>
        <Face name="Marc" size={36} />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-2 text-[14px]">
            <span className="font-semibold">Marc</span>
            <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
              10:42
            </span>
          </p>
          <p className="mt-0.5 text-pretty text-[15px] text-zinc-700 leading-[1.5] dark:text-zinc-300">
            The bakery on the corner said yes. We get the keys on Monday.
          </p>
          <LayoutGroup>
            <div className="relative mt-3" ref={row}>
              <div className="flex flex-wrap items-center gap-1.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {list.map((r) => {
                    const mine = r.who.includes(ME);
                    return (
                      <motion.button
                        animate={{ opacity: 1, scale: 1 }}
                        aria-label={`${r.label}, ${r.who.length}. ${sentence(r.who)}`}
                        aria-pressed={mine}
                        className={cn(
                          "relative flex h-9 items-center gap-1.5 rounded-full pr-3 pl-2.5 font-medium text-[13px] transition-[background-color,color,box-shadow] duration-200",
                          mine
                            ? "bg-orange-100 text-orange-900 shadow-[inset_0_0_0_1.5px_var(--color-orange-500)] dark:bg-orange-400/15 dark:text-orange-200 dark:shadow-[inset_0_0_0_1.5px_var(--color-orange-400)]"
                            : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80 dark:bg-white/[0.07] dark:text-zinc-300 dark:hover:bg-white/[0.12]",
                          FOCUS
                        )}
                        exit={{
                          opacity: 0,
                          scale: 0.8,
                          transition: { duration: 0.14 },
                        }}
                        initial={{ opacity: 0, scale: 0.8 }}
                        key={r.emoji}
                        layout="position"
                        onClick={() => toggle(r.emoji, r.label)}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== "mouse") {
                            return;
                          }
                          const el = e.currentTarget;
                          const x = el.offsetLeft + el.offsetWidth / 2;
                          clearTimeout(hold.current);
                          if (tip) {
                            setTip({ emoji: r.emoji, x });
                          } else {
                            hold.current = setTimeout(
                              () => setTip({ emoji: r.emoji, x }),
                              350
                            );
                          }
                        }}
                        onPointerLeave={() => {
                          clearTimeout(hold.current);
                          hold.current = setTimeout(() => setTip(null), 80);
                        }}
                        type="button"
                      >
                        <span className="relative size-[18px] text-[16px] leading-[18px]">
                          <motion.span
                            className="absolute inset-0 flex items-center justify-center"
                            layoutId={
                              flying === r.emoji ? `pick-${r.emoji}` : undefined
                            }
                            onLayoutAnimationComplete={() => setFlying(null)}
                          >
                            {r.emoji}
                          </motion.span>
                        </span>
                        <Rolling value={r.who.length} />
                      </motion.button>
                    );
                  })}
                  <motion.div
                    className={cn(
                      "flex h-9 items-center overflow-hidden",
                      open
                        ? "bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_8px_24px_-8px_rgb(0_0_0/0.22)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
                        : "bg-zinc-100 dark:bg-white/[0.07]"
                    )}
                    key="add"
                    layout
                    ref={picker}
                    style={{ borderRadius: 18 }}
                  >
                    {open ? (
                      <div
                        className="flex px-1"
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            close();
                            return;
                          }
                          const step =
                            { ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? 0;
                          if (step) {
                            e.preventDefault();
                            const all = [
                              ...e.currentTarget.querySelectorAll("button"),
                            ];
                            const at = all.indexOf(
                              document.activeElement as HTMLButtonElement
                            );
                            all.at((at + step) % all.length)?.focus();
                          }
                        }}
                        role="toolbar"
                      >
                        {PICKS.map(([emoji, label], i) => (
                          <motion.button
                            animate={{ opacity: 1, y: 0 }}
                            aria-label={label}
                            // biome-ignore lint/a11y/noAutofocus: focus follows the button that opened it
                            autoFocus={i === 0}
                            className="group flex h-9 w-9 items-center justify-center rounded-full text-[18px] outline-none focus-visible:bg-zinc-100 dark:focus-visible:bg-white/10"
                            initial={{ opacity: 0, y: 8 }}
                            key={emoji}
                            onClick={() => {
                              setFlying(emoji);
                              setOpen(false);
                              const has = list
                                .find((r) => r.emoji === emoji)
                                ?.who.includes(ME);
                              if (!has) {
                                toggle(emoji, label);
                              }
                            }}
                            transition={{
                              delay: 0.03 + i * 0.022,
                              duration: 0.28,
                              ease: EASE,
                            }}
                            type="button"
                          >
                            <motion.span
                              className="transition-[translate,scale] duration-150 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.18] group-focus-visible:scale-[1.18]"
                              layoutId={`pick-${emoji}`}
                            >
                              {emoji}
                            </motion.span>
                          </motion.button>
                        ))}
                      </div>
                    ) : (
                      <motion.button
                        animate={{ opacity: 1 }}
                        aria-label="Add reaction"
                        className="flex h-9 w-11 items-center justify-center rounded-full text-zinc-500 outline-none transition-colors hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset dark:text-zinc-400 dark:focus-visible:ring-zinc-100 dark:hover:text-zinc-100"
                        initial={{ opacity: 0 }}
                        onClick={() => {
                          setTip(null);
                          setOpen(true);
                        }}
                        ref={trigger}
                        transition={{ duration: 0.2 }}
                        type="button"
                      >
                        <SmilePlus aria-hidden className="size-[18px]" />
                      </motion.button>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* One label that slides from chip to chip. */}
              <AnimatePresence>
                {tip && shown && (
                  <motion.div
                    animate={{ opacity: 1, y: 0, x: tip.x }}
                    className="pointer-events-none absolute top-full left-0 z-10 mt-2"
                    exit={{ opacity: 0, y: 3, transition: { duration: 0.1 } }}
                    initial={{ opacity: 0, y: 4, x: tip.x }}
                    transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                  >
                    <div className="-translate-x-[24px] whitespace-nowrap rounded-[14px] bg-zinc-900 py-1.5 pr-3 pl-1.5 text-[12.5px] text-white dark:bg-zinc-100 dark:text-zinc-900">
                      <span className="flex items-center gap-2">
                        <span className="flex">
                          {shown.who.slice(0, 3).map((w, i) => (
                            <span
                              className={cn(
                                "rounded-full ring-2 ring-zinc-900 dark:ring-zinc-100",
                                i > 0 && "-ml-1.5"
                              )}
                              key={w}
                            >
                              <Face name={w} size={20} />
                            </span>
                          ))}
                        </span>
                        {sentence(shown.who)}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </LayoutGroup>
        </div>
      </div>
    </MotionConfig>
  );
}

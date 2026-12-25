"use client";

import { X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE, Face, FOCUS, Rolling } from "./lib";

interface Person {
  name: string;
  where: string;
  state: "editing" | "viewing" | "away";
}

const START: Person[] = [
  { name: "Ines", where: "Editing the budget", state: "editing" },
  { name: "Theo", where: "Editing the guest list", state: "editing" },
  { name: "Sofia", where: "Reading page 2", state: "viewing" },
  { name: "Noah", where: "Reading the cover", state: "viewing" },
  { name: "Lena", where: "Away for 12 min", state: "away" },
];
const LATE: Person = {
  name: "Jun",
  where: "Just opened it",
  state: "viewing",
};
const SPRING = { type: "spring", duration: 0.5, bounce: 0.12 } as const;
const DOT = {
  editing: "bg-emerald-500",
  viewing: "bg-sky-500",
  away: "bg-zinc-400 dark:bg-zinc-500",
};

/** The stack is the list, folded. Open it and every face walks to its row. */
export default function AvatarsPresence() {
  const id = useId();
  const [people, setPeople] = useState(START);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const here = people.filter((p) => p.state !== "away").length;

  useEffect(() => {
    const t = setTimeout(() => setPeople((p) => [LATE, ...p]), 3500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => trigger.current?.focus());
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const face = (p: Person, size: number) => (
    <motion.span
      className="relative block shrink-0"
      layoutId={`${id}-${p.name}`}
      style={{ borderRadius: 999 }}
    >
      <Face
        className={cn(
          "transition-[filter,opacity] duration-300",
          p.state === "away" && "opacity-55 grayscale"
        )}
        name={p.name}
        size={size}
      />
    </motion.span>
  );

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className="flex h-[372px] w-full max-w-[420px] flex-col">
        <div className="flex h-11 items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate font-semibold text-[15px]">
              Spring dinner plan
            </p>
          </div>
          <div className="relative h-11 shrink-0" ref={root}>
            <AnimatePresence initial={false} mode="popLayout">
              {open ? (
                <motion.div
                  className={cn(
                    CARD,
                    "absolute top-0 right-0 z-10 w-[264px] overflow-hidden"
                  )}
                  key="list"
                  layoutId={`${id}-shell`}
                  style={{ borderRadius: 24 }}
                >
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="flex h-12 items-center justify-between pr-1.5 pl-4"
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    layout="position"
                    transition={{ duration: 0.2, delay: 0.08 }}
                  >
                    <p className="flex items-baseline gap-1.5 font-semibold text-[14px]">
                      <Rolling value={here} /> here now
                    </p>
                    <button
                      aria-label="Close"
                      // biome-ignore lint/a11y/noAutofocus: focus follows the button that opened it
                      autoFocus
                      className={cn(
                        "flex size-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100",
                        FOCUS,
                        "focus-visible:ring-inset focus-visible:ring-offset-0"
                      )}
                      onClick={() => {
                        setOpen(false);
                        requestAnimationFrame(() => trigger.current?.focus());
                      }}
                      type="button"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </motion.div>
                  <ul className="px-2 pb-2">
                    {people.map((p, i) => (
                      <motion.li
                        className="flex h-[50px] items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-zinc-100/80 dark:hover:bg-white/[0.05]"
                        key={p.name}
                        layout="position"
                      >
                        {face(p, 34)}
                        <motion.span
                          animate={{ opacity: 1, x: 0 }}
                          className="flex min-w-0 flex-1 items-center justify-between gap-3"
                          initial={{ opacity: 0, x: -8 }}
                          transition={{
                            delay: 0.08 + i * 0.03,
                            duration: 0.3,
                            ease: EASE,
                          }}
                        >
                          <span className="min-w-0 text-[14px] leading-[1.35]">
                            <span className="block font-medium">{p.name}</span>
                            <span className="block truncate text-[12.5px] text-zinc-500 dark:text-zinc-400">
                              {p.where}
                            </span>
                          </span>
                          <span
                            aria-hidden
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              DOT[p.state]
                            )}
                          />
                        </motion.span>
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              ) : (
                <motion.button
                  aria-label={`${here} people here now. Show who`}
                  className={cn(
                    CARD,
                    "flex h-11 items-center gap-2 pr-3.5 pl-1.5",
                    FOCUS
                  )}
                  key="stack"
                  layoutId={`${id}-shell`}
                  onClick={() => setOpen(true)}
                  ref={trigger}
                  style={{ borderRadius: 22 }}
                  type="button"
                >
                  <span className="flex">
                    <AnimatePresence initial={false}>
                      {people.slice(0, 4).map((p, i) => (
                        <motion.span
                          animate={{ opacity: 1, scale: 1 }}
                          className={cn(
                            "relative rounded-full ring-2 ring-white dark:ring-zinc-900",
                            i > 0 && "-ml-2"
                          )}
                          initial={{ opacity: 0, scale: 0.5 }}
                          key={p.name}
                          layout="position"
                          style={{ zIndex: 5 - i }}
                        >
                          {face(p, 32)}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </span>
                  <motion.span
                    className="font-semibold text-[13.5px]"
                    layout="position"
                  >
                    <Rolling value={people.length} />
                  </motion.span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div aria-hidden className="mt-6 space-y-3">
          {[92, 100, 84, 0, 96, 100, 58].map((w, i) => (
            <span
              className="block h-2.5 rounded-full bg-zinc-100 dark:bg-white/[0.05]"
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed list
              key={i}
              style={{ width: `${w}%` }}
            />
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}

"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  EASE_OUT,
  FOCUS,
  INK,
  MUTED,
  PHOTOS,
  photo,
  Rolling,
  Stepper,
} from "./shared";

interface Line {
  id: string;
  name: string;
  detail: string;
  price: number;
  quantity: number;
  photo: string;
}

const LINES: Line[] = [
  {
    id: "mug",
    name: "Everyday mug",
    detail: "White, 350 ml",
    price: 18,
    quantity: 2,
    photo: PHOTOS.mug,
  },
  {
    id: "lamp",
    name: "Reading lamp",
    detail: "Graphite",
    price: 89,
    quantity: 1,
    photo: PHOTOS.lamp,
  },
  {
    id: "stool",
    name: "Counter stool",
    detail: "Washed oak, 65 cm",
    price: 120,
    quantity: 1,
    photo: PHOTOS.stool,
  },
];

const OPEN = { type: "spring", stiffness: 340, damping: 34 } as const;
const ROW = 76;
const HEAD = 60;
const FOOT = 140;
/** Resting tilt of each photo in the pile. */
const TILT = [-7, 4, -3, 6];

/**
 * A pill that holds the cart as a small pile of photos. Open it and the same
 * photos deal out into rows; close it and they gather again.
 */
export function CartFan() {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState(LINES);
  const [full, setFull] = useState(376);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapper.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setFull(entry.contentRect.width)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, l) => sum + l.quantity * l.price, 0);
  const pile = Math.min(lines.length, 4);
  const empty = lines.length === 0;
  const height = open ? HEAD + Math.max(lines.length * ROW, 96) + FOOT : 64;

  const change = (id: string, quantity: number) =>
    setLines((all) =>
      quantity === 0
        ? all.filter((line) => line.id !== id)
        : all.map((line) => (line.id === id ? { ...line, quantity } : line))
    );

  return (
    <MotionConfig reducedMotion="user" transition={OPEN}>
      <div
        className="flex w-full max-w-[376px] items-start justify-center"
        ref={wrapper}
        style={{ height: HEAD + LINES.length * ROW + FOOT }}
      >
        <motion.section
          animate={{
            width: open ? full : Math.min(full, 296),
            height,
            borderRadius: open ? 28 : 32,
          }}
          aria-label="Shopping cart"
          className={cn("relative overflow-hidden", CARD)}
          initial={false}
        >
          <button
            aria-expanded={open}
            className={cn(
              "absolute inset-x-0 top-0 flex h-16 items-center rounded-[28px] text-left focus-visible:ring-inset",
              FOCUS
            )}
            onClick={() => setOpen((on) => !on)}
            type="button"
          >
            <motion.span
              animate={{
                x: open ? 20 : 26 + (pile ? 40 + (pile - 1) * 20 : 0),
              }}
              className="absolute left-0 flex flex-col"
              initial={false}
            >
              <span className="font-semibold text-[15px] tracking-tight">
                {open ? "Your cart" : null}
                {!open && empty && "Your cart is empty"}
                {!(open || empty) && <Rolling value={total} />}
              </span>
              {!(open || empty) && (
                <span className={cn("text-[12.5px] leading-tight", MUTED)}>
                  {count} {count === 1 ? "item" : "items"}
                </span>
              )}
            </motion.span>
            <span className="absolute right-2.5 flex size-11 items-center justify-center rounded-full bg-zinc-100 dark:bg-white/10">
              <motion.span
                animate={{ rotate: open ? 180 : 0 }}
                className="flex"
                initial={false}
              >
                <ChevronDown aria-hidden="true" className="size-[18px]" />
              </motion.span>
            </span>
          </button>

          <ul className="pointer-events-none absolute inset-x-0 top-0">
            <AnimatePresence initial={false}>
              {lines.map((line, i) => (
                <motion.li
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  initial={{ opacity: 0 }}
                  key={line.id}
                >
                  <motion.span
                    animate={
                      open
                        ? {
                            x: 20,
                            y: HEAD + i * ROW + 8,
                            rotate: 0,
                            width: 60,
                            height: 60,
                            borderRadius: 14,
                          }
                        : {
                            x: 12 + i * 20,
                            y: 12,
                            rotate: TILT[i % 4],
                            width: 40,
                            height: 40,
                            borderRadius: 11,
                          }
                    }
                    className="absolute top-0 left-0 overflow-hidden bg-zinc-200 ring-2 ring-white dark:ring-zinc-900"
                    initial={false}
                    style={{ zIndex: 10 - i }}
                    transition={{ ...OPEN, delay: i * 0.025 }}
                  >
                    <Image
                      alt=""
                      className="object-cover"
                      fill
                      src={photo(line.photo, 200, 200)}
                      unoptimized
                    />
                  </motion.span>
                  <motion.div
                    animate={{
                      opacity: open ? 1 : 0,
                      y: HEAD + i * ROW,
                      x: open ? 0 : -10,
                    }}
                    className="absolute right-5 left-[94px] flex items-center gap-3"
                    inert={!open}
                    initial={false}
                    style={{ height: ROW }}
                    transition={{
                      ...OPEN,
                      opacity: {
                        duration: open ? 0.2 : 0.1,
                        delay: open ? 0.08 + i * 0.03 : 0,
                      },
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[14px]">
                        {line.name}
                      </p>
                      <p className={cn("truncate text-[13px]", MUTED)}>
                        {line.detail}
                      </p>
                    </div>
                    <div className="pointer-events-auto flex flex-col items-end gap-1.5">
                      <Rolling
                        className="font-medium text-[14px]"
                        value={line.price * line.quantity}
                      />
                      <Stepper
                        name={line.name}
                        onChange={(quantity) => change(line.id, quantity)}
                        value={line.quantity}
                      />
                    </div>
                  </motion.div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <AnimatePresence>
            {open && empty && (
              <motion.div
                animate={{ opacity: 1 }}
                className="absolute inset-x-0 flex h-24 flex-col items-center justify-center gap-2 text-[14px]"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                style={{ top: HEAD }}
                transition={{ duration: 0.2 }}
              >
                <span className={MUTED}>Nothing in here yet.</span>
                <button
                  className={cn(
                    "rounded-md font-medium underline underline-offset-4",
                    FOCUS
                  )}
                  onClick={() => setLines(LINES)}
                  type="button"
                >
                  Bring the three back
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            animate={{ opacity: open ? 1 : 0, y: open ? 0 : 12 }}
            className="absolute inset-x-5 bottom-0 pt-2"
            inert={!open}
            initial={false}
            style={{ height: FOOT }}
            transition={{
              duration: open ? 0.28 : 0.12,
              ease: EASE_OUT,
              delay: open ? 0.1 : 0,
            }}
          >
            <div className="flex items-baseline justify-between border-zinc-200 border-t pt-4 dark:border-white/10">
              <span className={cn("text-[14px]", MUTED)}>
                Total, tax included
              </span>
              <Rolling
                className="font-semibold text-[19px] tracking-tight"
                value={total}
              />
            </div>
            <button
              className={cn(
                "mt-3.5 h-12 w-full rounded-[14px] font-medium text-[15px] transition-colors disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500 dark:disabled:bg-white/5 dark:disabled:text-zinc-400",
                INK,
                FOCUS
              )}
              disabled={empty}
              type="button"
            >
              Check out
            </button>
          </motion.div>
        </motion.section>
      </div>
    </MotionConfig>
  );
}

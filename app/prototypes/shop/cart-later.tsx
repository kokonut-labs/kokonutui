"use client";

import { Plus } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import Image from "next/image";
import { useState } from "react";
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

const MOVE = { type: "spring", stiffness: 380, damping: 36 } as const;

interface Line {
  id: string;
  name: string;
  detail: string;
  price: number;
  photo: string;
  quantity: number;
  later: boolean;
}

const LINES: Line[] = [
  {
    id: "vase",
    name: "Stoneware vase",
    detail: "Chalk, 32 cm",
    price: 64,
    photo: PHOTOS.vase,
    quantity: 1,
    later: false,
  },
  {
    id: "bottle",
    name: "Steel bottle",
    detail: "Sage, 500 ml",
    price: 32,
    photo: PHOTOS.bottle,
    quantity: 2,
    later: false,
  },
  {
    id: "jacket",
    name: "Rust bomber",
    detail: "Size M",
    price: 120,
    photo: PHOTOS.jacket,
    quantity: 1,
    later: true,
  },
  {
    id: "cups",
    name: "Speckled cups",
    detail: "Set of five",
    price: 72,
    photo: PHOTOS.cups,
    quantity: 1,
    later: true,
  },
];

/**
 * A cart with a shelf under it. "Later" sets a thing on the shelf without
 * losing it; a tap on the shelf puts it back in the cart.
 */
export function CartLater() {
  const [lines, setLines] = useState(LINES);
  const cart = lines.filter((line) => !line.later);
  const shelf = lines.filter((line) => line.later);
  const total = cart.reduce((sum, l) => sum + l.price * l.quantity, 0);

  const patch = (id: string, change: Partial<Line>) =>
    setLines((all) => {
      const line = all.find((l) => l.id === id);
      if (!line) {
        return all;
      }
      // A thing that changes place goes to the end of its new one.
      const next = { ...line, ...change };
      return "later" in change
        ? [...all.filter((l) => l.id !== id), next]
        : all.map((l) => (l.id === id ? next : l));
    });

  return (
    <MotionConfig reducedMotion="user" transition={MOVE}>
      <LayoutGroup>
        <motion.section
          aria-label="Shopping cart"
          className={cn("w-full max-w-[400px] overflow-hidden", CARD)}
          layout
          style={{ borderRadius: 28 }}
        >
          <motion.div
            className="flex items-baseline justify-between px-5 pt-5"
            layout="position"
          >
            <h3 className="font-semibold text-[17px] tracking-tight">
              Your cart
            </h3>
            <Rolling
              className="font-semibold text-[17px] tracking-tight"
              value={total}
            />
          </motion.div>

          <ul className="px-5 pt-2">
            <AnimatePresence initial={false} mode="popLayout">
              {cart.map((line) => (
                <motion.li
                  className="flex items-center gap-3.5 py-2.5"
                  key={line.id}
                  layout="position"
                >
                  <motion.span
                    className="relative size-[68px] shrink-0 overflow-hidden bg-zinc-200"
                    layoutId={`photo-${line.id}`}
                    style={{ borderRadius: 16, zIndex: 1 }}
                  >
                    <Image
                      alt=""
                      className="object-cover"
                      fill
                      src={photo(line.photo, 240, 240)}
                      unoptimized
                    />
                  </motion.span>
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="flex min-w-0 flex-1 flex-col gap-1.5"
                    exit={{ opacity: 0, transition: { duration: 0.08 } }}
                    initial={{ opacity: 0 }}
                    transition={{ duration: 0.2, delay: 0.08 }}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-medium text-[14px]">
                        {line.name}
                      </span>
                      <Rolling
                        className="font-medium text-[14px]"
                        value={line.price * line.quantity}
                      />
                    </span>
                    <span className="flex items-center justify-between gap-3">
                      <span className={cn("truncate text-[13px]", MUTED)}>
                        {line.detail}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <button
                          aria-label={`Save ${line.name} for later`}
                          className={cn(
                            "relative h-7 rounded-full px-2.5 font-medium text-[13px] text-zinc-600 transition-colors after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white",
                            FOCUS
                          )}
                          onClick={() => patch(line.id, { later: true })}
                          type="button"
                        >
                          Later
                        </button>
                        <Stepper
                          name={line.name}
                          onChange={(quantity) =>
                            quantity === 0
                              ? patch(line.id, { later: true })
                              : patch(line.id, { quantity })
                          }
                          value={line.quantity}
                        />
                      </span>
                    </span>
                  </motion.div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {cart.length === 0 && (
            <motion.p
              animate={{ opacity: 1 }}
              className={cn("px-5 py-7 text-center text-[14px]", MUTED)}
              initial={{ opacity: 0 }}
              transition={{ duration: 0.25, delay: 0.1 }}
            >
              Everything is on the shelf. Tap a photo to bring it back.
            </motion.p>
          )}

          <motion.div className="px-5 pt-2.5 pb-5" layout="position">
            <button
              className={cn(
                "h-12 w-full rounded-[14px] font-medium text-[15px] transition-colors disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500 dark:disabled:bg-white/5 dark:disabled:text-zinc-400",
                INK,
                FOCUS
              )}
              disabled={cart.length === 0}
              type="button"
            >
              Check out
            </button>
          </motion.div>

          <motion.div
            className="border-zinc-200 border-t bg-zinc-50 px-5 pt-4 dark:border-white/10 dark:bg-white/[0.03]"
            layout="position"
          >
            <p className={cn("text-[13px]", MUTED)}>
              {shelf.length === 0
                ? "Nothing saved for later"
                : "Saved for later"}
            </p>
            {/* The photos stand on the shelf's edge. */}
            <ul className="mt-3 flex h-16 items-end gap-3">
              <AnimatePresence initial={false} mode="popLayout">
                {shelf.map((line) => (
                  <motion.li key={line.id} layout="position">
                    <button
                      aria-label={`Move ${line.name} back to the cart, $${line.price}`}
                      className={cn(
                        "group relative block rounded-t-[12px]",
                        FOCUS
                      )}
                      onClick={() => patch(line.id, { later: false })}
                      type="button"
                    >
                      <motion.span
                        className="relative block size-16 overflow-hidden bg-zinc-200"
                        layoutId={`photo-${line.id}`}
                        style={{
                          borderTopLeftRadius: 12,
                          borderTopRightRadius: 12,
                          borderBottomLeftRadius: 0,
                          borderBottomRightRadius: 0,
                          zIndex: 1,
                        }}
                      >
                        <Image
                          alt=""
                          className="object-cover"
                          fill
                          src={photo(line.photo, 240, 240)}
                          unoptimized
                        />
                      </motion.span>
                      <motion.span
                        animate={{ opacity: 1 }}
                        className="absolute top-1.5 right-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-white text-zinc-900 transition-colors group-hover:bg-zinc-900 group-hover:text-white"
                        initial={{ opacity: 0 }}
                        transition={{
                          duration: 0.2,
                          ease: EASE_OUT,
                          delay: 0.2,
                        }}
                      >
                        <Plus
                          aria-hidden="true"
                          className="size-3"
                          strokeWidth={2.5}
                        />
                      </motion.span>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <div className="-mx-5 h-3 border-zinc-300 border-t-2 bg-zinc-100 dark:border-white/20 dark:bg-white/5" />
          </motion.div>
        </motion.section>
      </LayoutGroup>
    </MotionConfig>
  );
}

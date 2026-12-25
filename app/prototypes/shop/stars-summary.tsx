"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type KeyboardEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE_OUT, FOCUS, MUTED, Rolling, Swap } from "./shared";

const STAR =
  "M12 2.6c.5 0 1 .3 1.2.8l2.2 4.5c.1.2.3.4.6.4l4.9.7c1.1.2 1.5 1.5.7 2.3l-3.5 3.5c-.2.2-.3.5-.2.7l.8 4.9c.2 1.1-1 2-1.9 1.4l-4.4-2.3a.8.8 0 0 0-.8 0l-4.4 2.3c-1 .5-2.1-.3-1.9-1.4l.8-4.9c0-.2 0-.5-.2-.7l-3.5-3.5c-.8-.8-.4-2.1.7-2.3l4.9-.7c.3 0 .5-.2.6-.4l2.2-4.5c.2-.5.7-.8 1.2-.8Z";
/** Votes for 1 to 5 stars, before yours. */
const VOTES = [2, 1, 4, 11, 24];

/**
 * The rating and the way to add yours, in one card. Your star flies to its
 * row, the bar takes it in and the average moves by exactly your vote.
 */
export function StarsSummary() {
  const [mine, setMine] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [flight, setFlight] = useState<{
    key: number;
    x: number;
    y: number;
    toX: number;
    toY: number;
  } | null>(null);
  const root = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const ends = useRef<(HTMLSpanElement | null)[]>([]);
  const flights = useRef(0);

  const votes = VOTES.map((n, i) => n + (mine === i + 1 ? 1 : 0));
  const count = votes.reduce((sum, n) => sum + n, 0);
  const average = votes.reduce((sum, n, i) => sum + n * (i + 1), 0) / count;
  const most = Math.max(...votes) + 4;
  const lit = hover ?? mine ?? 0;

  const vote = (star: number) => {
    if (star === mine) {
      setMine(null);
      return;
    }
    const box = root.current?.getBoundingClientRect();
    const from = buttons.current[star - 1]?.getBoundingClientRect();
    const to = ends.current[star - 1]?.getBoundingClientRect();
    if (box && from && to) {
      flights.current += 1;
      setFlight({
        key: flights.current,
        x: from.left + from.width / 2 - box.left - 12,
        y: from.top + from.height / 2 - box.top - 12,
        toX: to.right - box.left - 12,
        toY: to.top + to.height / 2 - box.top - 12,
      });
    }
    setMine(star);
  };

  const onKeyDown = (event: KeyboardEvent, star: number) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      event.key
    ];
    if (step) {
      event.preventDefault();
      buttons.current[Math.min(4, Math.max(0, star - 1 + step))]?.focus();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Reviews"
        className={cn("relative w-full max-w-[380px] rounded-[28px] p-5", CARD)}
        ref={root}
      >
        <div className="flex items-end gap-3">
          <Rolling
            className="font-semibold text-[52px] leading-none tracking-[-0.04em]"
            format={(n) => n.toFixed(2)}
            value={average}
          />
          <p className={cn("pb-1 text-[14px] leading-snug", MUTED)}>
            out of 5
            <br />
            <Rolling format={(n) => `${n} reviews`} value={count} />
          </p>
        </div>

        <ul className="mt-5 space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const n = votes[star - 1];
            const isMine = mine === star;
            return (
              <li
                className="flex h-6 items-center gap-3 text-[13px]"
                key={star}
              >
                <span className="w-2 font-medium tabular-nums">{star}</span>
                <span className="relative h-2.5 flex-1 rounded-full bg-zinc-100 dark:bg-white/10">
                  <motion.span
                    animate={{ width: `${Math.max(4, (n / most) * 100)}%` }}
                    className="absolute inset-y-0 left-0 flex justify-end rounded-full bg-zinc-900 dark:bg-white"
                    initial={false}
                    ref={(el) => {
                      ends.current[star - 1] = el;
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 26,
                      delay: isMine ? 0.42 : 0,
                    }}
                  >
                    <AnimatePresence>
                      {isMine && (
                        <motion.span
                          animate={{ opacity: 1 }}
                          className="mr-0.5 size-1.5 self-center rounded-full bg-orange-500"
                          exit={{ opacity: 0 }}
                          initial={{ opacity: 0 }}
                          transition={{ duration: 0.15, delay: 0.45 }}
                        />
                      )}
                    </AnimatePresence>
                  </motion.span>
                </span>
                <Rolling
                  className={cn("w-6 justify-end", MUTED)}
                  format={String}
                  value={n}
                />
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex h-14 items-center justify-between rounded-[18px] bg-zinc-100 pr-2 pl-4 dark:bg-white/[0.06]">
          <span className="font-medium text-[14px]">
            <Swap id={String(mine)}>
              {mine ? `You gave it ${mine}` : "Your rating"}
            </Swap>
          </span>
          <div
            aria-label="Your rating"
            className="flex"
            onPointerLeave={() => setHover(null)}
            role="radiogroup"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              // biome-ignore lint/a11y/useSemanticElements: star buttons acting as a radio group, with arrow keys handled here
              <button
                aria-checked={mine === star}
                aria-label={star === 1 ? "1 star" : `${star} stars`}
                className={cn(
                  "flex h-10 w-9 items-center justify-center rounded-xl",
                  FOCUS
                )}
                key={star}
                onClick={() => vote(star)}
                onKeyDown={(event) => onKeyDown(event, star)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    setHover(star);
                  }
                }}
                ref={(el) => {
                  buttons.current[star - 1] = el;
                }}
                role="radio"
                tabIndex={star === (mine ?? 1) ? 0 : -1}
                type="button"
              >
                <svg
                  aria-hidden="true"
                  className={cn(
                    "size-6 transition-colors duration-150",
                    star <= lit
                      ? "fill-orange-500"
                      : "fill-zinc-300 dark:fill-white/20"
                  )}
                  viewBox="0 0 24 24"
                >
                  <path d={STAR} />
                </svg>
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {flight && (
            <motion.svg
              animate={{
                x: flight.toX,
                y: flight.toY,
                scale: 0.3,
                rotate: -140,
              }}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 size-6 fill-orange-500"
              initial={{ x: flight.x, y: flight.y, scale: 1, rotate: 0 }}
              key={flight.key}
              onAnimationComplete={() => setFlight(null)}
              transition={{
                duration: 0.45,
                ease: EASE_OUT,
                x: { duration: 0.45, ease: [0.4, 0, 0.6, 1] },
                scale: { duration: 0.45, ease: [0.6, 0, 1, 0.6] },
              }}
              viewBox="0 0 24 24"
            >
              <path d={STAR} />
            </motion.svg>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}

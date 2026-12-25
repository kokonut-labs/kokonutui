"use client";

import { motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, FOCUS, MUTED, Swap } from "./shared";

const WORDS = [
  "Tap a star",
  "Not for me",
  "It was fine",
  "I liked it",
  "Really good",
  "One of the best",
];

/** The ten corners of a five-pointed star on a 100 grid, tip first. */
const CORNERS = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 ? 27 : 47;
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  return [
    Number((50 + radius * Math.cos(angle)).toFixed(2)),
    Number((53 + radius * Math.sin(angle)).toFixed(2)),
  ];
});

/**
 * Each star is ten folds of paper. Light falls from the upper left, so a
 * fold's tone comes from the way it faces.
 */
const FOLDS = CORNERS.map((corner, i) => {
  const next = CORNERS[(i + 1) % 10];
  const midX = (corner[0] + next[0]) / 2 - 50;
  const midY = (corner[1] + next[1]) / 2 - 53;
  // Even folds lean one way off the ridge, odd folds the other.
  const lean = i % 2 ? 1 : -1;
  const facing = Math.atan2(midY, midX) + lean * 1.25;
  const light = (Math.cos(facing + (3 * Math.PI) / 4) + 1) / 2;
  return {
    d: `M50 53L${corner[0]} ${corner[1]}L${next[0]} ${next[1]}Z`,
    light: Math.round(light * 100) / 100,
  };
});

/**
 * Folded paper stars. Picking a rating turns them over one after the other,
 * pale side to coloured side.
 */
export function StarsPaper() {
  const [value, setValue] = useState(3);
  const [hover, setHover] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = useReducedMotion();
  const last = useRef(value);
  const from = last.current;

  const pick = (star: number) => {
    last.current = value;
    setValue(star === value ? 0 : star);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      event.key
    ];
    if (step) {
      event.preventDefault();
      const next = Math.min(5, Math.max(1, value + step));
      last.current = value;
      setValue(next);
      buttons.current[next - 1]?.focus();
    }
  };

  return (
    <div
      className={cn(
        "flex w-full max-w-[400px] flex-col items-center rounded-[28px] px-5 pt-7 pb-6",
        CARD
      )}
    >
      <h3 className="text-balance text-center font-semibold text-[19px] tracking-tight">
        How was Kafka on the Shore?
      </h3>
      <div
        aria-label="Your rating"
        className="mt-5 flex [perspective:700px]"
        onPointerLeave={() => setHover(null)}
        role="radiogroup"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const on = star <= value;
          // Stars turn in order from where the rating was.
          const order = on ? star - from - 1 : from - star;
          return (
            // biome-ignore lint/a11y/useSemanticElements: star buttons acting as a radio group, with arrow keys handled here
            <button
              aria-checked={star === value}
              aria-label={`${star} of 5, ${WORDS[star]}`}
              className={cn(
                "relative flex size-16 items-center justify-center rounded-2xl [transform-style:preserve-3d]",
                FOCUS
              )}
              key={star}
              onClick={() => pick(star)}
              onKeyDown={onKeyDown}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setHover(star);
                }
              }}
              ref={(el) => {
                buttons.current[star - 1] = el;
              }}
              role="radio"
              tabIndex={star === (value || 1) ? 0 : -1}
              type="button"
            >
              <motion.span
                animate={{
                  rotateY: on ? 180 : 0,
                  y: hover !== null && star <= hover ? -4 : 0,
                }}
                className="relative size-14 [transform-style:preserve-3d]"
                initial={false}
                transition={{
                  rotateY: reduceMotion
                    ? { duration: 0 }
                    : {
                        type: "spring",
                        stiffness: 170,
                        damping: 17,
                        delay: Math.max(0, order) * 0.07,
                      },
                  y: { type: "spring", stiffness: 500, damping: 30 },
                }}
              >
                <PaperStar side="pale" />
                <PaperStar side="colour" />
              </motion.span>
            </button>
          );
        })}
      </div>
      <p className={cn("mt-3 flex h-6 justify-center text-[15px]", MUTED)}>
        <Swap id={WORDS[hover ?? value]}>{WORDS[hover ?? value]}</Swap>
      </p>
    </div>
  );
}

function PaperStar({ side }: { side: "pale" | "colour" }) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "absolute inset-0 size-full [backface-visibility:hidden]",
        side === "colour" && "[transform:rotateY(180deg)]"
      )}
      viewBox="0 0 100 100"
    >
      {FOLDS.map((fold) => (
        <path
          className={
            side === "colour"
              ? "fill-[color-mix(in_oklab,#ff7eb0_var(--l),#b81e63)]"
              : "fill-[color-mix(in_oklab,#f4f4f5_var(--l),#d1d1d6)] dark:fill-[color-mix(in_oklab,#55555c_var(--l),#303035)]"
          }
          d={fold.d}
          key={fold.d}
          strokeLinejoin="round"
          style={{ "--l": `${fold.light * 100}%` } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}

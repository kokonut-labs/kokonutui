"use client";

import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, MUTED, PHOTOS, photo, Rolling, Swap } from "./shared";

const COUNT = 5;
const WORDS = ["", "Awful", "Poor", "Okay", "Good", "Loved it"];
/** A star with rounded points, on a 24 grid. */
const STAR =
  "M12 2.6c.5 0 1 .3 1.2.8l2.2 4.5c.1.2.3.4.6.4l4.9.7c1.1.2 1.5 1.5.7 2.3l-3.5 3.5c-.2.2-.3.5-.2.7l.8 4.9c.2 1.1-1 2-1.9 1.4l-4.4-2.3a.8.8 0 0 0-.8 0l-4.4 2.3c-1 .5-2.1-.3-1.9-1.4l.8-4.9c0-.2 0-.5-.2-.7l-3.5-3.5c-.8-.8-.4-2.1.7-2.3l4.9-.7c.3 0 .5-.2.6-.4l2.2-4.5c.2-.5.7-.8 1.2-.8Z";

const word = (value: number) =>
  value === 0 ? "Slide or tap to rate" : WORDS[Math.ceil(value)];

/**
 * Half steps, by feel. The row swells under the pointer like a wave, so you
 * can land on 4.5 without aiming.
 */
export function StarsWave() {
  const [value, setValue] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const pointer = useMotionValue(-10);
  const presence = useSpring(0, { stiffness: 300, damping: 30 });
  const shown = preview ?? value;

  const read = (event: PointerEvent) => {
    const box = row.current?.getBoundingClientRect();
    if (!box) {
      return 0;
    }
    const at = ((event.clientX - box.left) / box.width) * COUNT;
    pointer.set(at - 0.5);
    return Math.min(COUNT, Math.max(0.5, Math.ceil(at * 2) / 2));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: value + 0.5,
      ArrowUp: value + 0.5,
      ArrowLeft: value - 0.5,
      ArrowDown: value - 0.5,
      Home: 0,
      End: COUNT,
    };
    if (event.key in moves) {
      event.preventDefault();
      setValue(Math.min(COUNT, Math.max(0, moves[event.key])));
    }
  };

  return (
    <div className={cn("w-full max-w-[360px] rounded-[28px] p-5", CARD)}>
      <div className="flex items-center gap-3">
        <span className="relative size-12 shrink-0 overflow-hidden rounded-[12px] bg-zinc-200">
          <Image
            alt=""
            className="object-cover"
            fill
            src={photo(PHOTOS.cups, 200, 200)}
            unoptimized
          />
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-medium text-[15px]">Speckled cups</h3>
          <p className={cn("text-[13px]", MUTED)}>Delivered on Tuesday</p>
        </div>
      </div>

      <div
        aria-label="Your rating"
        aria-valuemax={COUNT}
        aria-valuemin={0}
        aria-valuenow={value}
        aria-valuetext={value ? `${value} stars, ${word(value)}` : "Not rated"}
        className="mx-auto mt-6 flex w-fit cursor-pointer touch-pan-y select-none rounded-2xl px-1 outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50"
        onKeyDown={onKeyDown}
        role="slider"
        tabIndex={0}
      >
        <div
          className="flex"
          onPointerCancel={() => {
            presence.set(0);
            setPreview(null);
          }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            presence.set(reduceMotion ? 0 : 1);
            setPreview(read(event));
          }}
          onPointerLeave={() => {
            presence.set(0);
            setPreview(null);
          }}
          onPointerMove={(event) => {
            if (event.pointerType === "mouse" || preview !== null) {
              presence.set(reduceMotion ? 0 : 1);
              setPreview(read(event));
            }
          }}
          onPointerUp={(event) => {
            const next = read(event);
            setValue(next === value ? 0 : next);
            if (event.pointerType !== "mouse") {
              presence.set(0);
              setPreview(null);
            }
          }}
          ref={row}
        >
          {Array.from({ length: COUNT }, (_, i) => i).map((i) => (
            <WaveStar
              fill={Math.min(1, Math.max(0, shown - i))}
              index={i}
              key={i}
              pointer={pointer}
              presence={presence}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 flex h-7 items-center justify-center gap-2 text-[15px]">
        {shown > 0 && (
          <Rolling
            className="font-semibold"
            format={(n) => n.toFixed(1)}
            value={shown}
          />
        )}
        <Swap className={shown ? "" : MUTED} id={word(shown)}>
          {word(shown)}
        </Swap>
      </p>
    </div>
  );
}

function WaveStar({
  index,
  fill,
  pointer,
  presence,
}: {
  index: number;
  fill: number;
  pointer: MotionValue<number>;
  presence: MotionValue<number>;
}) {
  // A bell around the pointer: the closest star rises most.
  const swell = useTransform(() => {
    const distance = pointer.get() - index;
    return Math.exp(-(distance * distance) / 1.1) * presence.get();
  });
  const smooth = useSpring(swell, { stiffness: 500, damping: 32 });
  const scale = useTransform(smooth, [0, 1], [1, 1.32]);
  const y = useTransform(smooth, [0, 1], [0, -7]);
  return (
    <span className="flex h-14 w-[52px] items-center justify-center">
      <motion.svg
        aria-hidden="true"
        className="size-10 overflow-visible"
        style={{ scale, y }}
        viewBox="0 0 24 24"
      >
        <path className="fill-zinc-200 dark:fill-white/15" d={STAR} />
        <motion.g
          animate={{ clipPath: `inset(-10% ${100 - fill * 100}% -10% 0%)` }}
          initial={false}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <path className="fill-zinc-900 dark:fill-white" d={STAR} />
        </motion.g>
      </motion.svg>
    </span>
  );
}

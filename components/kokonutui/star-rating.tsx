"use client";

/**
 * @author: @dorianbaffier
 * @description: Star Rating
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Image from "next/image";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** A star with rounded points, on a 24 grid. */
const STAR =
  "M12 2.6c.5 0 1 .3 1.2.8l2.2 4.5c.1.2.3.4.6.4l4.9.7c1.1.2 1.5 1.5.7 2.3l-3.5 3.5c-.2.2-.3.5-.2.7l.8 4.9c.2 1.1-1 2-1.9 1.4l-4.4-2.3a.8.8 0 0 0-.8 0l-4.4 2.3c-1 .5-2.1-.3-1.9-1.4l.8-4.9c0-.2 0-.5-.2-.7l-3.5-3.5c-.8-.8-.4-2.1.7-2.3l4.9-.7c.3 0 .5-.2.6-.4l2.2-4.5c.2-.5.7-.8 1.2-.8Z";

const LABELS = ["Awful", "Poor", "Okay", "Good", "Loved it"];

interface RatingProps {
  /** Controlled rating. Leave out to let the stars keep their own. */
  value?: number;
  defaultValue?: number;
  /** How many stars. */
  max?: number;
  /** Smallest step: 0.5 for half stars, 1 for whole ones. */
  step?: number;
  /** Shows any rating, such as 4.3, and takes no input. */
  readOnly?: boolean;
  onValueChange?: (value: number) => void;
}

export interface StarsProps
  extends RatingProps,
    Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** What each star means, lowest first. Read out with the rating. */
  labels?: string[];
  /** Size of one star, in px. */
  size?: number;
  /** Follows the pointer: the rating under it, or null when it leaves. */
  onPreview?: (value: number | null) => void;
  className?: string;
}

export interface StarRatingProps
  extends RatingProps,
    Omit<ComponentProps<"div">, "children" | "defaultValue" | "title"> {
  title?: string;
  detail?: string;
  image?: string;
  /** What each star means, lowest first. */
  labels?: string[];
  /** Shown until there is a rating. */
  placeholder?: string;
  className?: string;
}

const labelFor = (value: number, labels: string[]) =>
  value > 0 ? labels[Math.ceil(value) - 1] : undefined;

/** One star, filled from the left, rising as the pointer comes near. */
function Star({
  index,
  fill,
  size,
  pointer,
  presence,
}: {
  index: number;
  fill: number;
  size: number;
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
  const y = useTransform(smooth, [0, 1], [0, size * -0.17]);
  return (
    <span
      className="flex min-w-0 items-center justify-center"
      style={{ height: size * 1.4, width: size * 1.3 }}
    >
      <motion.svg
        aria-hidden="true"
        className="shrink-0 overflow-visible"
        height={size}
        style={{ scale, y }}
        viewBox="0 0 24 24"
        width={size}
      >
        <path className="fill-zinc-200 dark:fill-white/15" d={STAR} />
        <motion.g
          animate={{ clipPath: `inset(-10% ${100 - fill * 100}% -10% 0%)` }}
          initial={false}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <path className="fill-current" d={STAR} />
        </motion.g>
      </motion.svg>
    </span>
  );
}

/**
 * The row of stars on its own. It swells under the pointer like a wave, so
 * you can land on 4.5 without aiming. The stars take the text color.
 */
export function Stars({
  value,
  defaultValue = 0,
  max = 5,
  step = 0.5,
  readOnly = false,
  labels = LABELS,
  size = 40,
  onValueChange,
  onPreview,
  className,
  ...props
}: StarsProps) {
  const [own, setOwn] = useState(defaultValue);
  const [preview, setPreview] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const pointer = useMotionValue(-10);
  const presence = useSpring(0, { stiffness: 300, damping: 30 });
  const rating = value ?? own;
  const shown = preview ?? rating;

  const commit = (next: number) => {
    const clamped = Math.min(max, Math.max(0, next));
    if (clamped !== rating) {
      setOwn(clamped);
      onValueChange?.(clamped);
    }
  };

  const show = (next: number | null) => {
    presence.set(next === null || reduceMotion ? 0 : 1);
    setPreview(next);
    onPreview?.(next);
  };

  const read = (event: PointerEvent) => {
    const box = row.current?.getBoundingClientRect();
    if (!box?.width) {
      return rating;
    }
    const at = ((event.clientX - box.left) / box.width) * max;
    pointer.set(at - 0.5);
    return Math.min(max, Math.max(step, Math.ceil(at / step) * step));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: rating + step,
      ArrowUp: rating + step,
      ArrowLeft: rating - step,
      ArrowDown: rating - step,
      Home: 0,
      End: max,
    };
    if (event.key in moves) {
      event.preventDefault();
      commit(moves[event.key]);
    }
  };

  const stars = Array.from({ length: max }, (_, i) => i + 1).map((star) => (
    <Star
      fill={Math.min(1, Math.max(0, shown - star + 1))}
      index={star - 1}
      key={star}
      pointer={pointer}
      presence={presence}
      size={size}
    />
  ));
  const label = labelFor(rating, labels);
  const box = "flex w-fit max-w-full rounded-2xl";

  if (readOnly) {
    return (
      <div
        aria-label={`${rating} out of ${max} stars`}
        role="img"
        {...props}
        className={cn(box, className)}
      >
        {stars}
      </div>
    );
  }

  return (
    <div
      aria-label="Your rating"
      aria-valuemax={max}
      aria-valuemin={0}
      aria-valuenow={rating}
      aria-valuetext={
        rating
          ? [`${rating} of ${max} stars`, label].filter(Boolean).join(", ")
          : "Not rated"
      }
      onKeyDown={onKeyDown}
      role="slider"
      tabIndex={0}
      {...props}
      className={cn(
        box,
        "cursor-pointer touch-pan-y select-none outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50",
        className
      )}
    >
      <div
        className="flex min-w-0"
        onPointerCancel={() => show(null)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          show(read(event));
        }}
        onPointerLeave={() => show(null)}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || preview !== null) {
            show(read(event));
          }
        }}
        onPointerUp={(event) => {
          const next = read(event);
          // The same rating again takes it back.
          commit(next === rating ? 0 : next);
          show(event.pointerType === "mouse" && next !== rating ? next : null);
        }}
        ref={row}
      >
        {stars}
      </div>
    </div>
  );
}

/** The number, with only its changed digits rolling. */
function Score({ value }: { value: number }) {
  const chars = [...(value % 1 ? String(value) : value.toFixed(1))];
  return (
    <span className="inline-flex font-semibold tabular-nums">
      {chars.map((char, i) => {
        const column = chars.length - i;
        return (
          <span className="relative inline-block overflow-hidden" key={column}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ y: "0%", opacity: 1 }}
                className="inline-block"
                exit={{ y: "-60%", opacity: 0 }}
                initial={{ y: "60%", opacity: 0 }}
                key={char}
                transition={{ duration: 0.2, ease: EASE_OUT }}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Rate something you bought, in half stars, by feel. Slide across and the
 * stars rise under your finger; the word under them says what you're giving.
 */
export default function StarRating({
  title = "Speckled cups",
  detail = "Delivered on Tuesday",
  image = "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=200&h=200&fit=crop&crop=focalpoint&fp-x=0.42&fp-y=0.62&fp-z=1.3&fm=jpg&q=75",
  labels = LABELS,
  placeholder = "Slide or tap to rate",
  value,
  defaultValue = 0,
  max = 5,
  step = 0.5,
  readOnly,
  onValueChange,
  className,
  ...props
}: StarRatingProps) {
  const [own, setOwn] = useState(defaultValue);
  const [preview, setPreview] = useState<number | null>(null);
  const rating = value ?? own;
  const shown = preview ?? rating;
  const label = labelFor(shown, labels) ?? (shown ? "" : placeholder);

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[360px] rounded-[28px] bg-white p-5 text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {image && (
          <span className="relative size-12 shrink-0 overflow-hidden rounded-[12px] bg-zinc-200 dark:bg-zinc-800">
            <Image
              alt=""
              className="object-cover"
              fill
              sizes="48px"
              src={image}
              unoptimized
            />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate font-medium text-[15px]">{title}</h3>
          {detail && (
            <p className="truncate text-[13px] text-zinc-500 dark:text-zinc-400">
              {detail}
            </p>
          )}
        </div>
      </div>

      <Stars
        aria-label={readOnly ? undefined : `Rate ${title}`}
        className="mx-auto mt-6"
        labels={labels}
        max={max}
        onPreview={setPreview}
        onValueChange={(next) => {
          setOwn(next);
          onValueChange?.(next);
        }}
        readOnly={readOnly}
        step={step}
        value={rating}
      />

      <p
        aria-hidden="true"
        className="mt-3 flex h-7 items-center justify-center gap-2 text-[15px]"
      >
        {shown > 0 && <Score value={shown} />}
        <span className="relative inline-flex">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "whitespace-nowrap",
                shown === 0 && "text-zinc-500 dark:text-zinc-400"
              )}
              exit={{ opacity: 0, y: -5 }}
              initial={{ opacity: 0, y: 5 }}
              key={label}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              {label}
            </motion.span>
          </AnimatePresence>
        </span>
      </p>
    </div>
  );
}

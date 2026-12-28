"use client";

/**
 * @author: @dorianbaffier
 * @description: Photo Filters
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type AnimationPlaybackControls,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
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

export interface PhotoFilter {
  name: string;
  /** A CSS filter for the photo itself. */
  filter?: string;
  /** Colors laid over it, each with its own blend mode. */
  tints?: {
    color: string;
    blend: "soft-light" | "multiply" | "screen" | "color";
  }[];
  /** Fills the strength bar. */
  accent?: string;
}

export interface PhotoFiltersProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  src?: string;
  alt?: string;
  /** The first one should leave the photo as it is. */
  filters?: PhotoFilter[];
  defaultFilter?: string;
  /** 0 to 100, for a filter that hasn't been adjusted yet. */
  defaultStrength?: number;
  onFilterChange?: (name: string, strength: number) => void;
}

const PHOTO =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&h=900&fit=crop&auto=format&q=80";

const DEMO_FILTERS: PhotoFilter[] = [
  { name: "Original" },
  {
    name: "Dune",
    filter: "contrast(0.94) saturate(0.85) brightness(1.06) sepia(0.18)",
    tints: [{ color: "#e8a05c", blend: "soft-light" }],
    accent: "#e39a55",
  },
  {
    name: "Coast",
    filter: "contrast(1.06) saturate(1.2) brightness(1.04)",
    tints: [{ color: "#2f9fd8", blend: "soft-light" }],
    accent: "#4aa9dc",
  },
  {
    name: "Ember",
    filter: "contrast(1.12) saturate(1.15) hue-rotate(-14deg)",
    tints: [
      { color: "#c9583a", blend: "soft-light" },
      { color: "#2a0f1f", blend: "screen" },
    ],
    accent: "#e0684f",
  },
  {
    name: "Moss",
    filter: "contrast(0.98) saturate(0.7) brightness(0.98)",
    tints: [
      { color: "#4f7a3a", blend: "soft-light" },
      { color: "#141c10", blend: "screen" },
    ],
    accent: "#7ea065",
  },
  {
    name: "Dusk",
    filter: "contrast(1.05) saturate(0.9) brightness(0.92)",
    tints: [
      { color: "#7a4fd0", blend: "soft-light" },
      { color: "#241a4a", blend: "screen" },
    ],
    accent: "#9478dc",
  },
  {
    name: "Noir",
    filter: "grayscale(1) contrast(1.3) brightness(1.02)",
    accent: "#a1a1aa",
  },
];

/** How long a still press takes to show the photo untouched, in ms. */
const HOLD = 160;
const SLIDE = { type: "spring", duration: 0.55, bounce: 0 } as const;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** The photo with one filter on it. Strength is how much shows through. */
function Developed({
  src,
  look,
  strength,
}: {
  src: string;
  look: PhotoFilter;
  strength: number;
}) {
  const photo = "absolute inset-0 size-full object-cover";
  return (
    <>
      {/* biome-ignore lint/performance/noImgElement: works with any image host, with no config */}
      <img
        alt=""
        className={photo}
        draggable={false}
        height={900}
        src={src}
        width={1200}
      />
      {(look.filter || look.tints) && (
        <span
          className="absolute inset-0 isolate"
          style={{ opacity: strength / 100 }}
        >
          {/* biome-ignore lint/performance/noImgElement: works with any image host, with no config */}
          <img
            alt=""
            className={photo}
            draggable={false}
            height={900}
            src={src}
            style={{ filter: look.filter }}
            width={1200}
          />
          {look.tints?.map((tint) => (
            <span
              className="absolute inset-0"
              key={`${tint.color}${tint.blend}`}
              style={{
                backgroundColor: tint.color,
                mixBlendMode: tint.blend,
              }}
            />
          ))}
        </span>
      )}
    </>
  );
}

/** A bar you drag to set how strong the filter is, with its name inside. */
function Strength({
  look,
  value,
  disabled,
  onValue,
}: {
  look: PhotoFilter;
  value: number;
  disabled: boolean;
  onValue: (value: number) => void;
}) {
  return (
    <div className="relative h-11 overflow-hidden rounded-2xl bg-zinc-100 has-focus-visible:ring-2 has-focus-visible:ring-zinc-900 dark:bg-white/[0.07] dark:has-focus-visible:ring-zinc-100">
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 opacity-35 transition-[background-color] duration-300 dark:opacity-45"
        style={{
          width: `${disabled ? 0 : value}%`,
          backgroundColor: look.accent,
        }}
      />
      {!disabled && (
        <span
          aria-hidden
          className="absolute inset-y-2.5 w-[3px] rounded-full bg-zinc-900 dark:bg-white"
          style={{
            left: `clamp(6px, calc(${value}% - 9px), calc(100% - 9px))`,
          }}
        />
      )}
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-between px-4 text-[14px]"
      >
        <span className="font-medium">{look.name}</span>
        <span
          className={cn(
            "tabular-nums",
            disabled && "text-zinc-500 dark:text-zinc-400"
          )}
        >
          {disabled ? "Swipe the photo" : value}
        </span>
      </span>
      <input
        aria-label={`${look.name} strength`}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none opacity-0 disabled:cursor-default"
        disabled={disabled}
        max={100}
        min={0}
        onChange={(event) => onValue(Number(event.target.value))}
        type="range"
        value={value}
      />
    </div>
  );
}

/**
 * Filters shown on your own photo. Swipe across it and the next one wipes in
 * under your finger; hold still to see the original.
 */
export default function PhotoFilters({
  src = PHOTO,
  alt = "A rowing boat on a green lake below cliffs",
  filters = DEMO_FILTERS,
  defaultFilter = "Dune",
  defaultStrength = 80,
  onFilterChange,
  className,
  ...props
}: PhotoFiltersProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [current, setCurrent] = useState(() =>
    Math.max(
      0,
      filters.findIndex((look) => look.name === defaultFilter)
    )
  );
  /** The filter being wiped in, from the right (1) or the left (-1). */
  const [incoming, setIncoming] = useState<{ at: number; from: 1 | -1 }>();
  const [picked, setPicked] = useState(current);
  const [strengths, setStrengths] = useState<Record<string, number>>({});
  const [held, setHeld] = useState(false);
  const wipe = useMotionValue(0);
  const running = useRef<AnimationPlaybackControls | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    width: number;
    from: 1 | -1 | 0;
    last: { x: number; t: number };
    speed: number;
  } | null>(null);

  const from = incoming?.from ?? 1;
  const clip = useTransform(wipe, (w) => {
    const cut = `${((1 - w) * 100).toFixed(2)}%`;
    return from === 1 ? `inset(0 0 0 ${cut})` : `inset(0 ${cut} 0 0)`;
  });
  const edge = useTransform(wipe, (w) =>
    from === 1 ? `${(1 - w) * 100}%` : `${w * 100}%`
  );

  const strengthOf = (i: number) =>
    strengths[filters[i].name] ?? defaultStrength;
  const wrap = (i: number) => (i + filters.length) % filters.length;

  useEffect(() => () => clearTimeout(hold.current), []);

  /** Keeps the chosen thumbnail in view without moving the page. */
  const reveal = (i: number) => {
    const box = strip.current;
    const thumb = box?.children[i];
    if (box && thumb instanceof HTMLElement) {
      box.scrollTo({
        left: thumb.offsetLeft - (box.clientWidth - thumb.clientWidth) / 2,
        behavior: reduce ? "auto" : "smooth",
      });
    }
  };

  const finish = (at: number) => {
    setCurrent(at);
    setIncoming(undefined);
    wipe.jump(0);
  };

  /** Runs the wipe to its end, or back. */
  const settle = (at: number, done: boolean) => {
    if (done) {
      setPicked(at);
      reveal(at);
      onFilterChange?.(filters[at].name, strengthOf(at));
    }
    running.current = animate(wipe, done ? 1 : 0, {
      ...(reduce ? { duration: 0 } : SLIDE),
      onComplete: () => {
        if (done) {
          finish(at);
        } else {
          setIncoming(undefined);
        }
      },
    });
  };

  /** Lands a wipe that is still on its way, so another can start. */
  const land = () => {
    running.current?.stop();
    if (incoming) {
      finish(picked);
    }
  };

  const choose = (at: number) => {
    if (at === picked) {
      return;
    }
    land();
    setIncoming({ at, from: at > picked ? 1 : -1 });
    settle(at, true);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }
    land();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      width: event.currentTarget.clientWidth,
      from: 0,
      last: { x: event.clientX, t: event.timeStamp },
      speed: 0,
    };
    hold.current = setTimeout(() => setHeld(true), HOLD);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d?.id !== event.pointerId) {
      return;
    }
    const dx = event.clientX - d.x;
    if (d.from === 0 && Math.abs(dx) < 6) {
      return;
    }
    clearTimeout(hold.current);
    setHeld(false);
    const side = dx < 0 ? 1 : -1;
    if (d.from !== side) {
      d.from = side;
      setIncoming({ at: wrap(picked + side), from: side });
    }
    wipe.set(clamp(Math.abs(dx) / d.width, 0, 1));
    const dt = event.timeStamp - d.last.t;
    if (dt > 0) {
      d.speed = (event.clientX - d.last.x) / dt;
      d.last = { x: event.clientX, t: event.timeStamp };
    }
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d?.id !== event.pointerId) {
      return;
    }
    drag.current = null;
    clearTimeout(hold.current);
    setHeld(false);
    if (d.from === 0) {
      return;
    }
    // A flick counts even when it was short.
    const flicked = -d.speed * d.from > 0.35;
    const cancelled = event.type === "pointercancel";
    settle(wrap(picked + d.from), !cancelled && (flicked || wipe.get() > 0.4));
  };

  const look = filters[picked];
  const plain = !(look.filter || look.tints);

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[460px] select-none rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
    >
      <div
        aria-label={`${alt}, ${look.name}`}
        className="relative aspect-[4/3] cursor-grab touch-pan-y overflow-hidden rounded-2xl bg-zinc-200 active:cursor-grabbing dark:bg-zinc-800"
        onLostPointerCapture={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        role="img"
      >
        <Developed
          look={filters[current]}
          src={src}
          strength={held ? 0 : strengthOf(current)}
        />
        {incoming && (
          <>
            <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
              <Developed
                look={filters[incoming.at]}
                src={src}
                strength={strengthOf(incoming.at)}
              />
            </motion.div>
            <motion.span
              className="absolute inset-y-0 -ml-px w-0.5 bg-white shadow-[0_0_12px_rgb(0_0_0/0.35)]"
              style={{ left: edge }}
            />
          </>
        )}
        <span
          className={cn(
            "pointer-events-none absolute bottom-3 left-3 rounded-full bg-white px-3 py-1.5 font-medium text-[13px] text-zinc-900 leading-none transition-opacity duration-150",
            held && !plain ? "opacity-100" : "opacity-0"
          )}
        >
          Original
        </span>
      </div>

      <div className="mt-2">
        <Strength
          disabled={plain}
          look={look}
          onValue={(value) => {
            setStrengths((all) => ({ ...all, [look.name]: value }));
            onFilterChange?.(look.name, value);
          }}
          value={strengthOf(picked)}
        />
      </div>

      <div
        aria-label="Filter"
        className="relative mt-1 flex w-0 min-w-full gap-1 overflow-x-auto px-0.5 pt-1.5 pb-1 [scrollbar-width:none]"
        ref={strip}
        role="radiogroup"
      >
        {filters.map((option, i) => (
          <label
            className="group min-w-[56px] flex-1 cursor-pointer text-center"
            key={option.name}
          >
            <input
              checked={picked === i}
              className="peer sr-only"
              name={`${id}-filter`}
              onChange={() => choose(i)}
              type="radio"
            />
            <span className="relative mx-auto block aspect-square w-full rounded-[18px] p-[3px] ring-2 ring-transparent ring-inset transition-shadow duration-200 peer-checked:ring-zinc-900 peer-focus-visible:outline-2 peer-focus-visible:outline-sky-500 peer-focus-visible:outline-solid dark:peer-checked:ring-white">
              <span className="relative block size-full overflow-hidden rounded-[13px] bg-zinc-200 dark:bg-zinc-800">
                <Developed look={option} src={src} strength={100} />
              </span>
            </span>
            <span className="mt-1 block text-[12px] text-zinc-500 leading-4 transition-colors duration-200 group-hover:text-zinc-900 peer-checked:font-medium peer-checked:text-zinc-900 dark:text-zinc-400 dark:peer-checked:text-zinc-100 dark:group-hover:text-zinc-100">
              {option.name}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

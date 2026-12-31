"use client";

/**
 * @author: @dorianbaffier
 * @description: Rotating Text
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { animate, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/utils";

/** Degrees between two words on the drum. */
const STEP = 24;
/** How far to scroll for the next word, in px. */
const TRAVEL = 110;
const LINE_HEIGHT = 1.12;
const RADIUS = LINE_HEIGHT / 2 / Math.tan((STEP / 2) * (Math.PI / 180));
/** Enough faces that the drum can go round without a visible seam. */
const MIN_FACES = 7;
const SIZE = "min(1em, 7.4cqi)";

const COLORS = [
  "#f0531c",
  "#1f8a4c",
  "#2563eb",
  "#d6336c",
  "#7c3aed",
  "#0e8fa3",
];

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** Rests on each word and turns between them. */
function linger(position: number) {
  const word = Math.floor(position);
  const t = clamp((position - word - 0.25) / 0.5);
  return word + t * t * (3 - 2 * t);
}

/** How a face looks when it stands `offset` words away from the front. */
function faceStyle(offset: number) {
  const far = Math.abs(offset);
  return {
    transform: `rotateX(${-offset * STEP}deg) translateZ(${RADIUS}em)`,
    opacity: String(clamp(1.05 - far * 0.34)),
    // The word in front is in color; the others go grey as they turn away.
    "--on": `${clamp(1 - far * 1.6) * 100}%`,
  };
}

function turn(drum: HTMLElement, position: number, loop: boolean) {
  const faces = Array.from(drum.children) as HTMLElement[];
  const n = faces.length;
  faces.forEach((face, i) => {
    let offset = i - position;
    if (loop) {
      offset -= Math.round(offset / n) * n;
    }
    const style = faceStyle(offset);
    face.style.transform = style.transform;
    face.style.opacity = style.opacity;
    face.style.setProperty("--on", style["--on"]);
  });
}

interface DrumProps {
  words: string[];
  colors: string[];
  loop: boolean;
  drumRef: RefObject<HTMLSpanElement | null>;
}

function Drum({ words, colors, loop, drumRef }: DrumProps) {
  const copies = loop ? Math.ceil(MIN_FACES / Math.max(1, words.length)) : 1;
  const faces = Array.from({ length: copies }, () => words).flat();

  return (
    <span className="relative inline-grid" style={{ perspective: "26em" }}>
      {/* Every word in one cell, so the drum is as wide as the longest. */}
      {words.map((word) => (
        <span className="invisible col-start-1 row-start-1" key={word}>
          {word}
        </span>
      ))}
      <span
        className="absolute inset-0 block"
        ref={drumRef}
        style={{
          transformStyle: "preserve-3d",
          transform: `translateZ(${-RADIUS}em)`,
        }}
      >
        {faces.map((word, i) => (
          <span
            className="absolute inset-0 text-zinc-400 [backface-visibility:hidden] dark:text-zinc-500"
            // biome-ignore lint/suspicious/noArrayIndexKey: a word can stand on the drum more than once
            key={i}
            style={faceStyle(i) as CSSProperties}
          >
            <span
              style={{
                color: `color-mix(in oklab, ${colors[(i % words.length) % colors.length]} var(--on), currentColor)`,
              }}
            >
              {word}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

export interface RotatingTextProps
  extends Omit<ComponentProps<"div">, "children" | "prefix"> {
  /** The words on the drum. */
  words?: string[];
  /** Text that stays still in front of the words. */
  prefix?: ReactNode;
  /** Text that stays still behind the words. */
  suffix?: ReactNode;
  /** One color per word, starting over when they run out. */
  colors?: string[];
  /**
   * What turns the drum. `scroll` is a box with its own scroll, `page` pins
   * the line to the screen while the page scrolls, and `auto` turns by itself.
   */
  mode?: "scroll" | "page" | "auto";
  /** Milliseconds each word stays in front, in `auto` mode. */
  interval?: number;
  /** Height of the box in px, in `scroll` mode. */
  height?: number;
}

/**
 * A line of text whose last words stand on a drum. Scrolling rolls the drum:
 * the word in front takes its color, and the others turn away above and below.
 */
export default function RotatingText({
  words = [
    "side project",
    "landing page",
    "weekend idea",
    "first invoice",
    "second draft",
    "next big thing",
  ],
  prefix = "Start your",
  suffix,
  colors = COLORS,
  mode = "scroll",
  interval = 2200,
  height = 540,
  className,
  ref,
  ...props
}: RotatingTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const drum = useRef<HTMLSpanElement>(null);
  const position = useRef(0);
  const paused = useRef(false);
  const inView = useInView(root);
  const reduced = useReducedMotion();
  const last = words.length - 1;
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  const paint = useCallback(
    (to: number) => {
      position.current = to;
      if (drum.current) {
        turn(drum.current, to, mode === "auto");
      }
    },
    [mode]
  );

  // The pinned line slides down its track by exactly what was scrolled, so
  // this works the same in a box, on the page, or in any other scroller.
  useEffect(() => {
    if (mode === "auto") {
      return;
    }
    let frame = 0;
    const read = () => {
      frame = 0;
      if (!(track.current && pinned.current)) {
        return;
      }
      const scrolled =
        pinned.current.getBoundingClientRect().top -
        track.current.getBoundingClientRect().top;
      const at = clamp(scrolled / TRAVEL, 0, last);
      if (reduced) {
        paint(Math.round(at));
      } else {
        paint(mode === "page" ? linger(at) : at);
      }
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
    };
  }, [mode, last, reduced, paint]);

  useEffect(() => {
    if (mode !== "auto" || !inView || last < 1) {
      return;
    }
    let run: { stop: () => void } | undefined;
    const timer = setInterval(() => {
      if (paused.current || document.hidden) {
        return;
      }
      const to = Math.round(position.current) + 1;
      if (reduced) {
        paint(to);
        return;
      }
      run = animate(position.current, to, {
        type: "spring",
        visualDuration: 0.6,
        bounce: 0.15,
        onUpdate: paint,
      });
    }, interval);
    return () => {
      clearInterval(timer);
      run?.stop();
    };
  }, [mode, inView, last, interval, reduced, paint]);

  const line = (
    <p
      className="flex items-baseline justify-center gap-[0.24em] whitespace-nowrap"
      style={{ fontSize: SIZE, lineHeight: LINE_HEIGHT }}
    >
      <span className="sr-only">
        {prefix} {words.join(", ")} {suffix}
      </span>
      {prefix ? <span aria-hidden="true">{prefix}</span> : null}
      <span aria-hidden="true">
        <Drum
          colors={colors}
          drumRef={drum}
          loop={mode === "auto"}
          words={words}
        />
      </span>
      {suffix ? <span aria-hidden="true">{suffix}</span> : null}
    </p>
  );
  const boxHeight = mode === "page" ? "100svh" : `${height}px`;
  const pin = (
    <div
      className="relative"
      ref={track}
      style={{ height: `calc(${boxHeight} + ${last * TRAVEL}px)` }}
    >
      <div
        className="sticky top-0 flex items-center justify-center overflow-hidden px-4"
        ref={pinned}
        style={{ height: boxHeight }}
      >
        {line}
      </div>
      {mode === "scroll"
        ? words.map((word, i) => (
            <span
              aria-hidden="true"
              className="absolute left-0 h-px w-px snap-start"
              key={word}
              style={{ top: i * TRAVEL }}
            />
          ))
        : null}
    </div>
  );

  return (
    <div
      {...props}
      className={cn(
        "w-full font-semibold text-[clamp(1.5rem,7vw,3.9rem)] text-zinc-900 tracking-[-0.04em] dark:text-white",
        mode !== "auto" && "@container",
        className
      )}
      onPointerEnter={(event) => {
        paused.current = event.pointerType === "mouse";
        props.onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        paused.current = false;
        props.onPointerLeave?.(event);
      }}
      ref={root}
    >
      {mode === "auto" ? line : null}
      {mode === "page" ? pin : null}
      {mode === "scroll" ? (
        <section
          aria-label="Scroll to turn the words"
          className="snap-y snap-mandatory overflow-y-auto rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset"
          style={{ height }}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs keyboard focus
          tabIndex={0}
        >
          {pin}
        </section>
      ) : null}
    </div>
  );
}

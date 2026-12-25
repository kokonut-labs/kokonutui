"use client";

/**
 * @author: @dorianbaffier
 * @description: Text Marquee
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { type ComponentProps, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

export interface TextMarqueeProps
  extends Omit<ComponentProps<"div">, "children" | "color"> {
  phrases?: string[];
  /** Units per second along the ribbon. Negative runs the other way. */
  speed?: number;
  /** The ribbon in the light. */
  color?: string;
  /** The ribbon at the top of the loop, where it turns away. */
  shade?: string;
  textColor?: string;
}

const PHRASES = [
  "The winter drop is live",
  "Free returns until January 31",
  "Made in small batches",
];

// The loop is cut at its top: the first half passes under, the second over.
const UNDER = "M-120 330 C 180 352 640 372 742 226 C 806 134 742 44 636 44";
const OVER = "M636 44 C 516 44 452 146 508 236 C 588 364 900 330 1320 178";
// The two halves overlap a little, so no light shows through the cut.
const LAP = " L630 44";
const WIDTH = 84;
const VIEW = 1200;
// Longer than both halves of the ribbon together.
const FILL = 3600;
const MAX_THROW = 1400;
const TYPE = "font-semibold text-[38px] tracking-[-0.02em]";

/**
 * Your announcement runs along a satin ribbon that loops over itself. Drag
 * to pull the ribbon through by hand.
 */
export default function TextMarquee({
  phrases = PHRASES,
  speed = 70,
  color = "#ff4d23",
  shade = "#c92e0b",
  textColor = "#fff",
  className,
  ...props
}: TextMarqueeProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const root = useRef<HTMLDivElement>(null);
  const measure = useRef<SVGTextElement>(null);
  const under = useRef<SVGPathElement>(null);
  const near = useRef<SVGTextPathElement>(null);
  const far = useRef<SVGTextPathElement>(null);
  const motion = useRef({
    x: 0,
    v: speed,
    drag: false,
    hover: false,
    px: 0,
    t: 0,
  });
  const line = phrases.map((phrase) => `${phrase}\u2003\u2726\u2003`).join("");
  // About 15 units a letter at this size, so short lines repeat more often.
  const repeats = Math.ceil(FILL / Math.max(1, line.length * 15)) + 1;
  const text = line.repeat(repeats);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new line of text has a new length
  useEffect(() => {
    const node = root.current;
    if (!(node && under.current)) {
      return;
    }
    const m = motion.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lead = under.current.getTotalLength();
    let loop = 1;
    const size = () => {
      loop = measure.current?.getComputedTextLength() || 1;
    };
    size();
    document.fonts?.ready.then(size);

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!m.drag) {
        const cruise = m.hover ? speed * 0.3 : speed;
        m.v += ((still ? 0 : cruise) - m.v) * (1 - Math.exp(-dt * 2));
        m.x += m.v * dt;
      }
      const at = (((m.x % loop) + loop) % loop) - loop;
      far.current?.setAttribute("startOffset", at.toFixed(2));
      // The same line of text, picked up where the first half ran out.
      near.current?.setAttribute("startOffset", (at - lead).toFixed(2));
      raf = requestAnimationFrame(tick);
    };
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (entry.isIntersecting) {
        raf = requestAnimationFrame(tick);
      }
    });
    visible.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      visible.disconnect();
    };
  }, [speed, line]);

  return (
    <div {...props} className={cn("w-full", className)}>
      <p className="sr-only">{phrases.join(". ")}</p>
      <div
        aria-hidden="true"
        className="relative flex w-full cursor-grab touch-pan-y select-none justify-center overflow-hidden active:cursor-grabbing"
        onPointerCancel={() => {
          motion.current.drag = false;
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          Object.assign(motion.current, {
            drag: true,
            v: 0,
            px: event.clientX,
            t: event.timeStamp,
          });
        }}
        onPointerEnter={(event) => {
          motion.current.hover = event.pointerType === "mouse";
        }}
        onPointerLeave={() => {
          motion.current.hover = false;
        }}
        onPointerMove={(event) => {
          const m = motion.current;
          if (!m.drag) {
            return;
          }
          const wide =
            event.currentTarget.firstElementChild?.clientWidth || VIEW;
          const dx = ((event.clientX - m.px) * VIEW) / wide;
          const dt = Math.max(1, event.timeStamp - m.t) / 1000;
          m.x += dx;
          m.v = m.v * 0.6 + (dx / dt) * 0.4;
          m.px = event.clientX;
          m.t = event.timeStamp;
        }}
        onPointerUp={(event) => {
          const m = motion.current;
          m.drag = false;
          const held = event.timeStamp - m.t > 80;
          m.v = held ? 0 : Math.max(-MAX_THROW, Math.min(MAX_THROW, m.v));
        }}
        ref={root}
      >
        <svg
          aria-hidden="true"
          className="block h-auto w-full min-w-[820px] shrink-0"
          viewBox={`0 0 ${VIEW} 420`}
        >
          <defs>
            <path d={UNDER} id={`${id}under`} ref={under} />
            <path d={OVER} id={`${id}over`} />
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={`${id}satin`}
              x1="0"
              x2="0"
              y1="40"
              y2="270"
            >
              <stop offset="0" stopColor={shade} />
              <stop offset="1" stopColor={color} />
            </linearGradient>
            <filter
              height="200%"
              id={`${id}blur`}
              width="200%"
              x="-50%"
              y="-50%"
            >
              <feGaussianBlur stdDeviation="13" />
            </filter>
            <mask
              height="540"
              id={`${id}below`}
              maskUnits="userSpaceOnUse"
              width="1440"
              x="-120"
              y="-60"
            >
              <path d={UNDER} fill="none" stroke="#fff" strokeWidth={WIDTH} />
            </mask>
          </defs>

          <text
            className={cn(TYPE, "invisible")}
            ref={measure}
            style={{ whiteSpace: "pre" }}
          >
            {line}
          </text>

          <Band d={`${UNDER}${LAP}`} fill={`url(#${id}satin)`} />
          <text
            className={TYPE}
            dy="13"
            fill={textColor}
            style={{ whiteSpace: "pre" }}
          >
            <textPath href={`#${id}under`} ref={far}>
              {text}
            </textPath>
          </text>

          {/* The top strand drops its shadow only where there is ribbon below. */}
          <g mask={`url(#${id}below)`}>
            <path
              d="M560 292 C 700 360 900 330 1320 178"
              fill="none"
              filter={`url(#${id}blur)`}
              opacity="0.45"
              stroke="#000"
              strokeWidth={WIDTH + 6}
              transform="translate(0 7)"
            />
          </g>
          <Band d={OVER} fill={`url(#${id}satin)`} />
          <text
            className={TYPE}
            dy="13"
            fill={textColor}
            style={{ whiteSpace: "pre" }}
          >
            <textPath href={`#${id}over`} ref={near}>
              {text}
            </textPath>
          </text>
        </svg>
      </div>
    </div>
  );
}

/** A strip of satin: the colour, then two stitched edges. */
function Band({ d, fill }: { d: string; fill: string }) {
  return (
    <g fill="none">
      <path d={d} stroke={fill} strokeWidth={WIDTH} />
      <path d={d} stroke="#fff" strokeOpacity="0.32" strokeWidth={WIDTH - 9} />
      <path d={d} stroke={fill} strokeWidth={WIDTH - 11.5} />
    </g>
  );
}

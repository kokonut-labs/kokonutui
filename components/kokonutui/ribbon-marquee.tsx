"use client";

/**
 * @author: @dorianbaffier
 * @description: Ribbon Marquee
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { useAnimationFrame, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const WIDTH = 1000;
const HEIGHT = 420;
const BAND = 64;
const FONT_SIZE = 31;
/** In from the left, once around, and out to the right over its own way in. */
const PATH =
  "M-80 236C120 330 330 350 500 262C640 190 640 62 520 58C400 54 372 180 500 262C670 366 900 300 1080 150";
const CROSSING = { x: 500, y: 262 };
/** Fastest the band can be thrown, in units a second. */
const TOP_SPEED = 2400;

/** The stretch of the ribbon that passes on top, cut out at three lengths. */
interface Bridge {
  band: string;
  shade: string;
  text: string;
  /** Where the text piece begins, measured along the whole ribbon. */
  textStart: number;
}

const NO_BRIDGE: Bridge = { band: "", shade: "", text: "", textStart: 0 };

function buildBridge(path: SVGPathElement, length: number): Bridge {
  // The way out crosses the way in, so look in the second half only.
  let center = 0;
  let near = Number.POSITIVE_INFINITY;
  for (let at = length * 0.5; at < length; at += 4) {
    const point = path.getPointAtLength(at);
    const gap = Math.hypot(point.x - CROSSING.x, point.y - CROSSING.y);
    if (gap < near) {
      near = gap;
      center = at;
    }
  }
  const cut = (reach: number) => {
    let d = "";
    for (let at = center - reach; at <= center + reach; at += 4) {
      const point = path.getPointAtLength(at);
      d += `${d ? "L" : "M"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    }
    return d;
  };
  return {
    band: cut(76),
    shade: cut(30),
    text: cut(160),
    textStart: center - 160,
  };
}

interface TapeProps {
  href: string;
  text: string;
  color: string;
  start: number;
  textRef: RefObject<SVGTextPathElement | null>;
}

const TEXT_STYLE = {
  fontSize: FONT_SIZE,
  fontWeight: 600,
  letterSpacing: "-0.02em",
  whiteSpace: "pre",
} as const;

function Tape({ href, text, color, start, textRef }: TapeProps) {
  return (
    <text dy="0.35em" fill={color} style={TEXT_STYLE}>
      <textPath href={href} ref={textRef} startOffset={start}>
        {text}
      </textPath>
    </text>
  );
}

export interface RibbonMarqueeProps
  extends Omit<ComponentProps<"div">, "children" | "color"> {
  /** What the ribbon says. Several texts follow one another. */
  text?: string | string[];
  /** The mark between two texts. */
  separator?: string;
  /** Color of the ribbon. */
  color?: string;
  /** Color of the text on it. */
  textColor?: string;
  /** Units a second, where the drawing is 1000 wide. Negative runs left. */
  speed?: number;
  /** Slow to a stop while the pointer is over the ribbon. */
  pauseOnHover?: boolean;
}

/**
 * A band of moving text that loops over itself. Pull it to move it along, or
 * throw it: it keeps its speed for a while, then falls back to its own pace.
 */
export default function RibbonMarquee({
  text = "New season out now",
  separator = "✳",
  color = "#1f4fff",
  textColor = "#ffffff",
  speed = 70,
  pauseOnHover = false,
  className,
  ref,
  ...props
}: RibbonMarqueeProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const probe = useRef<SVGTextElement>(null);
  const under = useRef<SVGTextPathElement>(null);
  const over = useRef<SVGTextPathElement>(null);
  const [size, setSize] = useState({ ribbon: 1900, unit: 380 });
  const [bridge, setBridge] = useState(NO_BRIDGE);
  const tape = useRef({ at: 0, speed, held: false, hovered: false });
  const pointer = useRef({ x: 0, time: 0 });
  const inView = useInView(root);
  const reduced = useReducedMotion();
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  const texts = Array.isArray(text) ? text : [text];
  const unit = texts.map((words) => `${words}  ${separator}  `).join("");

  useEffect(() => {
    if (path.current) {
      setBridge(buildBridge(path.current, path.current.getTotalLength()));
    }
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has a new length
  useEffect(() => {
    const measure = () => {
      const ribbon = path.current?.getTotalLength();
      const one = probe.current?.getComputedTextLength();
      if (ribbon && one) {
        setSize({ ribbon, unit: one });
      }
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [unit]);

  useAnimationFrame((_, ms) => {
    if (!inView) {
      return;
    }
    const now = tape.current;
    const dt = Math.min(ms, 50) / 1000;
    if (!now.held) {
      const rest = reduced || (pauseOnHover && now.hovered) ? 0 : speed;
      now.speed += (rest - now.speed) * (1 - Math.exp(-dt * 2.2));
      now.at += now.speed * dt;
    }
    const offset = (((now.at % size.unit) + size.unit) % size.unit) - size.unit;
    under.current?.setAttribute("startOffset", offset.toFixed(2));
    // The top piece reads the same tape from where its own path begins.
    over.current?.setAttribute(
      "startOffset",
      (offset - bridge.textStart).toFixed(2)
    );
  });

  const grab = (event: ReactPointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    tape.current.held = true;
    tape.current.speed = 0;
    pointer.current = { x: event.clientX, time: event.timeStamp };
  };
  const pull = (event: ReactPointerEvent<SVGSVGElement>) => {
    const now = tape.current;
    if (!now.held) {
      return;
    }
    const scale = WIDTH / event.currentTarget.clientWidth;
    const moved = (event.clientX - pointer.current.x) * scale;
    const dt = Math.max(1, event.timeStamp - pointer.current.time) / 1000;
    now.at += moved;
    now.speed = Math.max(
      -TOP_SPEED,
      Math.min(TOP_SPEED, now.speed * 0.6 + (moved / dt) * 0.4)
    );
    pointer.current = { x: event.clientX, time: event.timeStamp };
  };
  const release = (event: ReactPointerEvent<SVGSVGElement>) => {
    tape.current.held = false;
    // Held still before letting go, so there is nothing to throw.
    if (event.timeStamp - pointer.current.time > 80) {
      tape.current.speed = 0;
    }
  };

  const long = unit.repeat(Math.ceil(size.ribbon / size.unit) + 2);

  return (
    <div
      {...props}
      className={cn("w-full overflow-hidden", className)}
      ref={root}
    >
      <span className="sr-only">{texts.join(", ")}</span>
      {/* Wider than the box on phones, so the text stays readable. */}
      <svg
        aria-hidden="true"
        className="-mx-[30%] block w-[160%] max-w-none cursor-grab touch-pan-y select-none active:cursor-grabbing sm:mx-0 sm:w-full"
        onLostPointerCapture={release}
        onPointerDown={grab}
        onPointerEnter={() => {
          tape.current.hovered = true;
        }}
        onPointerLeave={() => {
          tape.current.hovered = false;
        }}
        onPointerMove={pull}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        <defs>
          <path d={PATH} id={id} ref={path} />
          <path d={bridge.text} id={`${id}-text`} />
          <mask
            height={HEIGHT}
            id={`${id}-under`}
            maskUnits="userSpaceOnUse"
            width={WIDTH}
          >
            <path d={PATH} fill="none" stroke="#fff" strokeWidth={BAND} />
          </mask>
          <mask
            height={HEIGHT}
            id={`${id}-over`}
            maskUnits="userSpaceOnUse"
            width={WIDTH}
          >
            <path
              d={bridge.band}
              fill="none"
              stroke="#fff"
              strokeWidth={BAND}
            />
          </mask>
        </defs>
        <text className="invisible" ref={probe} style={TEXT_STYLE}>
          {unit}
        </text>
        <path d={PATH} fill="none" stroke={color} strokeWidth={BAND} />
        <Tape
          color={textColor}
          href={`#${id}`}
          start={-size.unit}
          text={long}
          textRef={under}
        />
        {/* The shadow the top pass drops on the one below. */}
        <g mask={`url(#${id}-under)`}>
          <path
            d={bridge.shade}
            fill="none"
            strokeWidth={BAND + 26}
            style={{
              filter: "blur(7px)",
              stroke: `color-mix(in oklab, ${color} 45%, #000)`,
              strokeOpacity: 0.45,
            }}
          />
        </g>
        <g mask={`url(#${id}-over)`}>
          <path d={bridge.band} fill="none" stroke={color} strokeWidth={BAND} />
          <Tape
            color={textColor}
            href={`#${id}-text`}
            start={-size.unit - bridge.textStart}
            text={long}
            textRef={over}
          />
        </g>
      </svg>
    </div>
  );
}

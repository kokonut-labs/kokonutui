"use client";

/**
 * @author: @dorianbaffier
 * @description: Before After Slider
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface BeforeAfterSliderProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "defaultValue" | "onChange"
  > {
  /** Anything you can render: an image, a video, a live component. */
  before?: ReactNode;
  after?: ReactNode;
  /** Names the two sides. */
  labels?: [before: string, after: string];
  /** Where the edge sits, from 0 to 100. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

const LEAN = 9;
const MAX_LEAN = 27;
// Room past the right side, so the leaning cut never clips the corner.
const SPILL = 400;

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

/**
 * Two versions of one thing and an edge you drag between them. The edge
 * leans the way you pull it, and each side's name rides along.
 */
export default function BeforeAfterSlider({
  before = <House drawn />,
  after = <House />,
  labels = ["Before", "After"],
  value,
  defaultValue = 52,
  onValueChange,
  className,
  ...props
}: BeforeAfterSliderProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const at = clamp(value ?? own, 0, 100);
  const start = useRef(at);
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLSpanElement>(null);
  const drag = useRef(false);
  const moveTo = useRef<(to: number) => void>(undefined);

  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let to = start.current / 100;
    let x = to;
    let lean = LEAN;
    let leanV = 0;
    let raf = 0;
    let last = 0;

    const paint = () => {
      const w = node.clientWidth;
      const h = node.clientHeight;
      const run = Math.tan((lean * Math.PI) / 180) * (h / 2);
      const px = x * w;
      if (top.current) {
        top.current.style.clipPath = `polygon(${px + run}px 0, ${w + SPILL}px 0, ${w + SPILL}px 100%, ${px - run}px 100%)`;
      }
      if (edge.current) {
        edge.current.style.transform = `translate3d(${px}px,0,0) rotate(${lean}deg)`;
      }
    };

    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.004, 0.032);
      last = now;
      const was = x;
      x +=
        (to - x) * (still ? 1 : 1 - Math.exp(-dt * (drag.current ? 40 : 12)));
      const pull = ((x - was) / dt) * 15;
      const goal = still ? LEAN : clamp(LEAN + pull, -MAX_LEAN, MAX_LEAN);
      leanV += ((goal - lean) * 170 - leanV * 17) * dt;
      lean += leanV * dt;
      const settled =
        Math.abs(to - x) < 0.0002 &&
        Math.abs(leanV) < 0.05 &&
        Math.abs(lean - LEAN) < 0.03;
      paint();
      raf = settled ? 0 : requestAnimationFrame(tick);
    };

    moveTo.current = (next) => {
      to = next / 100;
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const resize = new ResizeObserver(paint);
    resize.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
    };
  }, []);

  useEffect(() => {
    moveTo.current?.(at);
  }, [at]);

  const set = (next: number) => {
    const rounded = Math.round(clamp(next, 0, 100) * 10) / 10;
    setOwn(rounded);
    onValueChange?.(rounded);
  };
  const setFrom = (node: HTMLElement, clientX: number) => {
    const box = node.getBoundingClientRect();
    set(((clientX - box.left) / box.width) * 100);
  };

  return (
    <div
      {...props}
      className={cn(
        "group relative aspect-[8/5] w-full max-w-3xl overflow-hidden rounded-[28px]",
        className
      )}
    >
      <div
        className="absolute inset-0 cursor-ew-resize touch-pan-y select-none [&_img]:pointer-events-none"
        onPointerCancel={() => {
          drag.current = false;
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setFrom(event.currentTarget, event.clientX);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            drag.current = true;
            setFrom(event.currentTarget, event.clientX);
          }
        }}
        onPointerUp={() => {
          drag.current = false;
        }}
        ref={root}
      >
        <div className="absolute inset-0">{before}</div>
        <div
          className="absolute inset-0"
          ref={top}
          style={{ clipPath: `inset(0 0 0 ${start.current}%)` }}
        >
          {after}
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-full w-0"
          ref={edge}
        >
          <span className="absolute -inset-y-1/4 -left-[1.5px] w-[3px] bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_0_18px_rgb(0_0_0/0.35)]" />
          <span className="absolute top-[13%] right-3 whitespace-nowrap rounded-full bg-white px-3 py-1.5 font-medium text-[13px] text-neutral-900 leading-4">
            {labels[0]}
          </span>
          <span className="absolute top-[13%] left-3 whitespace-nowrap rounded-full bg-neutral-900 px-3 py-1.5 font-medium text-[13px] text-white leading-4">
            {labels[1]}
          </span>
          <span className="absolute top-1/2 -left-[5px] h-14 w-2.5 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_4px_14px_rgb(0_0_0/0.35)] group-has-[input:focus-visible]:ring-[3px] group-has-[input:focus-visible]:ring-neutral-900" />
        </span>
      </div>
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" />
      <label className="sr-only" htmlFor={id}>
        {`Compare ${labels[0]} with ${labels[1]}`}
      </label>
      <input
        aria-valuetext={`${Math.round(at)}% ${labels[0]}`}
        className="pointer-events-none absolute inset-0 size-full opacity-0"
        id={id}
        max={100}
        min={0}
        onChange={(event) => set(Number(event.target.value))}
        // The arrow keys move in steps you can see; dragging stays fine.
        onKeyDown={(event) => {
          const by = {
            ArrowLeft: -4,
            ArrowDown: -4,
            ArrowRight: 4,
            ArrowUp: 4,
          }[event.key];
          if (by) {
            event.preventDefault();
            set(at + by);
          }
        }}
        step={0.1}
        type="range"
        value={at}
      />
    </div>
  );
}

/** One house, two ways: drawn in white line, or standing at dusk. */
function House({ drawn = false }: { drawn?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const f = (fill: string) => (drawn ? "none" : fill);
  const line = drawn
    ? {
        stroke: "#fff",
        strokeWidth: 1.6,
        vectorEffect: "non-scaling-stroke" as const,
      }
    : {};
  const thin = drawn
    ? {
        stroke: "#fff",
        strokeWidth: 1,
        strokeOpacity: 0.65,
        vectorEffect: "non-scaling-stroke" as const,
      }
    : {};
  return (
    <svg
      aria-hidden="true"
      className="block size-full"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 960 600"
    >
      <defs>
        <linearGradient id={`${id}sky`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2b2350" />
          <stop offset="0.38" stopColor="#6b3f78" />
          <stop offset="0.66" stopColor="#e07a5f" />
          <stop offset="0.8" stopColor="#f6b26b" />
        </linearGradient>
        <linearGradient id={`${id}win`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffd58a" />
          <stop offset="1" stopColor="#ffb04f" />
        </linearGradient>
        <linearGradient id={`${id}pool`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f0a06a" />
          <stop offset="0.5" stopColor="#8a5a8c" />
          <stop offset="1" stopColor="#3a3266" />
        </linearGradient>
        <linearGradient id={`${id}wall`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#f3dfd0" />
          <stop offset="1" stopColor="#c99f9b" />
        </linearGradient>
        <pattern
          height="24"
          id={`${id}grid`}
          patternUnits="userSpaceOnUse"
          width="24"
        >
          <path d="M24 0H0V24" fill="none" stroke="#fff" strokeOpacity="0.1" />
        </pattern>
        <pattern
          height="120"
          id={`${id}grid2`}
          patternUnits="userSpaceOnUse"
          width="120"
        >
          <path
            d="M120 0H0V120"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.16"
          />
        </pattern>
        <pattern
          height="10"
          id={`${id}wood`}
          patternUnits="userSpaceOnUse"
          width="12"
        >
          <path
            d="M0 0V10"
            stroke="#5b2f2c"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>

      {drawn ? (
        <>
          <rect fill="#1b46c2" height="600" width="960" />
          <rect fill={`url(#${id}grid)`} height="600" width="960" />
          <rect fill={`url(#${id}grid2)`} height="600" width="960" />
        </>
      ) : (
        <>
          <rect fill={`url(#${id}sky)`} height="600" width="960" />
          {[
            [120, 70],
            [210, 130],
            [330, 48],
            [520, 92],
            [640, 40],
            [806, 110],
            [890, 54],
            [440, 150],
            [60, 170],
          ].map(([x, y]) => (
            <circle cx={x} cy={y} fill="#fff" key={x} opacity="0.7" r="1.4" />
          ))}
        </>
      )}
      <circle
        cx="800"
        cy="330"
        fill={f("#ffe3ad")}
        r="46"
        {...thin}
        strokeDasharray="5 5"
      />
      <path
        d="M0 420C90 350 170 352 260 392S420 330 520 360s170-30 260 10 120 10 180-8V480H0Z"
        fill={f("#7d4468")}
        {...thin}
      />
      <path
        d="M0 448c120-40 220-30 330-10s280-38 420-14 150 4 210-6v70H0Z"
        fill={f("#4d2f58")}
        {...thin}
      />

      {/* Trees */}
      {[
        [132, 388, 58],
        [204, 420, 36],
        [868, 392, 62],
      ].map(([x, y, r]) => (
        <g key={x}>
          <path
            d={`M${x} ${y - r * 0.2}V476`}
            fill="none"
            stroke={drawn ? "#fff" : "#1f1431"}
            strokeWidth={drawn ? 1.4 : 7}
          />
          <circle cx={x} cy={y} fill={f("#2b1c40")} r={r} {...line} />
          {drawn ? (
            <path
              d={`M${x - r} ${y}H${x + r}M${x - r * 0.7} ${y - r * 0.7}L${x + r * 0.7} ${y + r * 0.7}M${x + r * 0.7} ${y - r * 0.7}L${x - r * 0.7} ${y + r * 0.7}`}
              fill="none"
              stroke="#fff"
              strokeOpacity="0.4"
            />
          ) : (
            <circle
              cx={x + r * 0.25}
              cy={y - r * 0.2}
              fill="#43294f"
              r={r * 0.62}
            />
          )}
        </g>
      ))}

      {/* Ground, terrace, pool */}
      <rect fill={f("#2a1d3d")} height="124" width="960" y="476" />
      <path d="M226 470H812V484H226Z" fill={f("#d9b7a6")} {...line} />
      <path
        d="M300 508H846L894 572H252Z"
        fill={f(`url(#${id}pool)`)}
        {...line}
      />
      {drawn ? null : (
        <g fill="#ffcf87">
          <rect height="3" opacity="0.8" rx="1.5" width="150" x="410" y="520" />
          <rect
            height="3"
            opacity="0.55"
            rx="1.5"
            width="210"
            x="440"
            y="532"
          />
          <rect height="3" opacity="0.4" rx="1.5" width="120" x="396" y="545" />
          <rect
            height="3"
            opacity="0.28"
            rx="1.5"
            width="170"
            x="520"
            y="557"
          />
        </g>
      )}

      {/* Ground floor */}
      <path d="M262 330H700V470H262Z" fill={f(`url(#${id}wall)`)} {...line} />
      {drawn ? null : (
        <path d="M262 330H700V350H262Z" fill="#3b1f3c" opacity="0.35" />
      )}
      <path d="M262 330H352V470H262Z" fill={f("#8f4f43")} {...line} />
      {drawn ? null : (
        <path d="M262 330H352V470H262Z" fill={`url(#${id}wood)`} />
      )}
      <path d="M288 372H330V470H288Z" fill={f("#3a2036")} {...line} />
      <circle cx="322" cy="424" fill={f("#ffcf87")} r="2.5" {...line} />
      <path d="M380 352H676V470H380Z" fill={f(`url(#${id}win)`)} {...line} />
      {drawn ? null : (
        <>
          <path d="M404 470v-26q0-8 8-8h78q8 0 8 8v26Z" fill="#a4553c" />
          <path d="M412 436v-14q0-6 6-6h66q6 0 6 6v14Z" fill="#8c4632" />
          <path d="M524 470V398M512 470h24" stroke="#7b3e2e" strokeWidth="3" />
          <path d="M508 400l8-22h16l8 22Z" fill="#fff3d6" />
          <path
            d="M596 470v-34h64v34M590 436h76"
            fill="none"
            stroke="#7b3e2e"
            strokeWidth="4"
          />
          <path d="M628 352v34" stroke="#7b3e2e" strokeWidth="2" />
          <circle cx="628" cy="392" fill="#fff3d6" r="9" />
        </>
      )}
      <path
        d="M454 352V470M528 352V470M602 352V470"
        fill="none"
        stroke={drawn ? "#fff" : "#4a2a3e"}
        strokeOpacity={drawn ? 0.8 : 1}
        strokeWidth={drawn ? 1.2 : 4}
      />

      {/* Upper floor, hanging over the terrace */}
      <path d="M352 204H784V330H352Z" fill={f("#f7e8da")} {...line} />
      {drawn ? null : <path d="M700 204H784V330H700Z" fill="#dcb9ad" />}
      <path d="M338 190H798V206H338Z" fill={f("#3a2036")} {...line} />
      <path d="M384 230H552V306H384Z" fill={f(`url(#${id}win)`)} {...line} />
      {drawn ? null : (
        <>
          <path
            d="M384 230h34c4 30-6 50-14 76h-20Z"
            fill="#fff0d2"
            opacity="0.85"
          />
          <path d="M440 306v-16q0-6 6-6h76q6 0 6 6v16Z" fill="#a4553c" />
          <circle cx="470" cy="270" fill="#5b2f3a" r="9" />
          <path d="M456 306c0-18 6-24 14-24s14 6 14 24Z" fill="#5b2f3a" />
        </>
      )}
      <path
        d="M468 230V306"
        fill="none"
        stroke={drawn ? "#fff" : "#4a2a3e"}
        strokeWidth={drawn ? 1.2 : 4}
      />
      <path d="M586 230H676V306H586Z" fill={f("#7d5a86")} {...line} />
      {drawn ? null : (
        <path d="M586 306L640 230H664L610 306Z" fill="#fff" opacity="0.16" />
      )}
      <path
        d="M766 330V470"
        fill="none"
        stroke={drawn ? "#fff" : "#3a2036"}
        strokeWidth={drawn ? 1.6 : 7}
      />
      <path d="M700 330H784V340H700Z" fill={f("#a5776f")} {...line} />
      {/* Chimney */}
      <path d="M690 158H722V190H690Z" fill={f("#8f4f43")} {...line} />
      {/* Plants on the terrace */}
      <path d="M716 470v-22h26v22Z" fill={f("#f3dfd0")} {...line} />
      <path
        d="M729 448c-20-6-18-26-12-32 6 8 10 16 12 24 0-14 4-26 12-30 6 12 4 32-12 38Z"
        fill={f("#355a4a")}
        {...line}
      />

      {drawn ? <Dimensions /> : null}
    </svg>
  );
}

function Dimensions() {
  return (
    <g fill="none" stroke="#fff" strokeOpacity="0.85">
      <g strokeDasharray="8 4 2 4" strokeOpacity="0.55">
        <path d="M568 120V500" />
        <path d="M200 330H840" />
      </g>
      <path d="M352 180V128M784 180V128M352 138H784" />
      <path d="M346 144l12-12M778 144l12-12" strokeWidth="2" />
      <path d="M828 190H862M828 470H862M850 190V470" />
      <path d="M844 196l12-12M844 476l12-12" strokeWidth="2" />
      <path d="M262 484V506M352 484V506M262 496H352" />
      <path d="M256 502l12-12M346 502l12-12" strokeWidth="2" />
      <g
        fill="#fff"
        fontFamily="ui-monospace, monospace"
        fontSize="14"
        stroke="none"
      >
        <text textAnchor="middle" x="470" y="130">
          14.40 m
        </text>
        <text textAnchor="middle" transform="translate(844 300) rotate(-90)">
          9.30 m
        </text>
        <text textAnchor="end" x="250" y="501">
          3.00 m
        </text>
        <text x="40" y="560">
          South elevation
        </text>
        <text fillOpacity="0.75" x="40" y="578">
          Scale 1:100
        </text>
      </g>
    </g>
  );
}

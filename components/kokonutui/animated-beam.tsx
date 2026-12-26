"use client";

/**
 * @author: @dorianbaffier
 * @description: Animated Beam
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface BeamApp {
  name: string;
  /** Any image or SVG that fills its box. */
  logo: ReactNode;
}

export interface BeamFlow {
  from: BeamApp;
  to: BeamApp;
  /** What happened in the first app. */
  event: string;
  /** What that caused in the second. */
  result: string;
  /** Colour of the light on the way in and on the way out. */
  colors: [arrive: string, leave: string];
}

export interface AnimatedBeamProps
  extends Omit<ComponentProps<"div">, "children"> {
  flows?: BeamFlow[];
  /** Your product's mark, on the tile in the middle. */
  hub?: ReactNode;
}

// Seconds: app to hub, round the hub, and the rest before the next flow.
const LEG = 0.95;
const ROUND = 0.6;
const HOLD = 1.5;
const TRIP = LEG + ROUND + LEG;
const TAIL = 110;
const WIDTH = 3;
const HUB_CORNER = 27;
// Px between sampled points along a line.
const SAMPLE = 3;
const LINES_PER_FLOW = 4;

/** A line measured once, so light can run along it without asking the DOM. */
interface Rail {
  points: Float32Array;
  length: number;
}

function measureRail(path: SVGPathElement): Rail {
  const length = path.getTotalLength();
  const count = Math.max(2, Math.ceil(length / SAMPLE) + 1);
  const points = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const p = path.getPointAtLength((i / (count - 1)) * length);
    points[i * 2] = p.x;
    points[i * 2 + 1] = p.y;
  }
  return { points, length };
}

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Light with its head at `t` along the rail, 0 to 1, and a fading tail. */
function drawLight(
  g: CanvasRenderingContext2D,
  { points, length }: Rail,
  t: number,
  color: string,
  dark: boolean
) {
  // Past 1 the head has landed and the tail runs in after it.
  const head = ease(Math.min(1, t)) * length + Math.max(0, t - 1) * TAIL * 3;
  const last = points.length / 2 - 1;
  const unit = length / last;
  const from = Math.floor(Math.max(0, head - TAIL) / unit);
  const to = Math.ceil(Math.min(length, head) / unit);
  g.strokeStyle = color;
  for (let i = from; i < to; i++) {
    const near = Math.max(0, Math.min(1, 1 - (head - (i + 0.5) * unit) / TAIL));
    g.globalAlpha = near * near;
    g.lineWidth = WIDTH * (0.45 + 0.55 * near);
    g.beginPath();
    g.moveTo(points[i * 2], points[i * 2 + 1]);
    g.lineTo(points[i * 2 + 2], points[i * 2 + 3]);
    g.stroke();
  }
  if (head <= length) {
    const i = Math.min(last, Math.round(head / unit));
    const x = points[i * 2];
    const y = points[i * 2 + 1];
    if (dark) {
      const reach = WIDTH * 6;
      const halo = g.createRadialGradient(x, y, 0, x, y, reach);
      halo.addColorStop(0, color);
      halo.addColorStop(1, "transparent");
      g.globalAlpha = 0.45;
      g.fillStyle = halo;
      g.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    g.globalAlpha = 1;
    for (const [fill, radius] of [
      [color, WIDTH * 0.95],
      ["#fff", WIDTH * 0.45],
    ] as const) {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}

/** In, out, and both ways round the hub, for one flow. */
function flowLines(
  from: DOMRect,
  to: DOMRect,
  hub: DOMRect,
  origin: DOMRect,
  offset: number
) {
  const ax = from.right - origin.left;
  const ay = from.top - origin.top + from.height / 2;
  const bx = to.left - origin.left;
  const by = to.top - origin.top + to.height / 2;
  const x0 = hub.left - origin.left;
  const x1 = hub.right - origin.left;
  const top = hub.top - origin.top;
  const bottom = top + hub.height;
  const y = top + hub.height / 2 + offset;
  const bendIn = (x0 - ax) * 0.55;
  const bendOut = (bx - x1) * 0.55;
  const r = HUB_CORNER;
  return [
    `M${ax} ${ay}C${ax + bendIn} ${ay} ${x0 - bendIn} ${y} ${x0} ${y}`,
    `M${x1} ${y}C${x1 + bendOut} ${y} ${bx - bendOut} ${by} ${bx} ${by}`,
    `M${x0} ${y}V${top + r}Q${x0} ${top} ${x0 + r} ${top}H${x1 - r}Q${x1} ${top} ${x1} ${top + r}V${y}`,
    `M${x0} ${y}V${bottom - r}Q${x0} ${bottom} ${x0 + r} ${bottom}H${x1 - r}Q${x1} ${bottom} ${x1} ${bottom - r}V${y}`,
  ];
}

const TILE =
  "relative grid size-[60px] shrink-0 place-items-center rounded-[20px] bg-white text-neutral-900 shadow-[shadow:var(--tile)] transition-shadow duration-300 dark:bg-neutral-900 dark:text-white";

/**
 * Light leaves one app, runs round your product and lands in another, and
 * both ends say what happened. Click an app on the left to send its event.
 */
export default function AnimatedBeam({
  flows = FLOWS,
  hub = <Petals />,
  className,
  ...props
}: AnimatedBeamProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const middle = useRef<HTMLDivElement>(null);
  const senders = useRef<(HTMLElement | null)[]>([]);
  const receivers = useRef<(HTMLElement | null)[]>([]);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const send = useRef<(flow: number) => void>(undefined);
  const [paths, setPaths] = useState<string[]>([]);
  // Which flow is running, and whether its light has landed.
  const [now, setNow] = useState({ flow: 0, sent: false, landed: false });

  // Lines are drawn between wherever the tiles ended up.
  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const measure = () => {
      const origin = node.getBoundingClientRect();
      const box = middle.current?.getBoundingClientRect();
      setPaths(
        flows.flatMap((_, i) => {
          const from = senders.current[i]?.getBoundingClientRect();
          const to = receivers.current[i]?.getBoundingClientRect();
          return from && to && box
            ? flowLines(
                from,
                to,
                box,
                origin,
                (i - (flows.length - 1) / 2) * 13
              )
            : [];
        })
      );
    };
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, [flows]);

  useEffect(() => {
    const node = root.current;
    const g = canvas.current?.getContext("2d");
    if (!(node && g && paths.length === flows.length * LINES_PER_FLOW)) {
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      send.current = (flow) => setNow({ flow, sent: true, landed: true });
      send.current(0);
      return;
    }
    const rails = lines.current
      .slice(0, paths.length)
      .flatMap((line) => (line ? [measureRail(line)] : []));
    let flow = 0;
    let t = 0;
    let landed = false;
    const start = (next: number) => {
      flow = next;
      t = 0;
      landed = false;
      setNow({ flow, sent: true, landed });
    };
    send.current = start;

    const draw = () => {
      const ratio = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(node.clientWidth * ratio);
      const h = Math.round(node.clientHeight * ratio);
      if (g.canvas.width !== w || g.canvas.height !== h) {
        g.canvas.width = w;
        g.canvas.height = h;
      }
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, node.clientWidth, node.clientHeight);
      const dark = node.closest(".dark") !== null;
      const [arrive, leave] = flows[flow].colors;
      const at = flow * LINES_PER_FLOW;
      const round = (t - LEG) / ROUND;
      for (const [rail, progress, color] of [
        [rails[at], t / LEG, arrive],
        [rails[at + 2], round, arrive],
        [rails[at + 3], round, leave],
        [rails[at + 1], (t - LEG - ROUND) / LEG, leave],
      ] as const) {
        if (rail && progress > 0 && progress < 1.35) {
          drawLight(g, rail, progress, color, dark);
        }
      }
    };

    let raf = 0;
    let last = 0;
    const tick = (time: number) => {
      t += Math.min(0.05, (time - last) / 1000);
      last = time;
      if (t > TRIP + HOLD) {
        start((flow + 1) % flows.length);
      } else if (t > TRIP && !landed) {
        landed = true;
        setNow({ flow, sent: true, landed });
      }
      draw();
      raf = requestAnimationFrame(tick);
    };
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (entry.isIntersecting) {
        setNow({ flow, sent: true, landed });
        raf = requestAnimationFrame(tick);
      }
    });
    visible.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      visible.disconnect();
    };
  }, [paths, flows]);

  const current = flows[now.flow] ?? flows[0];

  return (
    <div {...props} className={cn("@container w-full max-w-4xl", className)}>
      <div
        className="relative flex items-center justify-between py-6"
        ref={root}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
          fill="none"
        >
          {paths.map((d, i) => (
            <path
              className={
                i % LINES_PER_FLOW < 2
                  ? "stroke-neutral-300 dark:stroke-neutral-700"
                  : "stroke-transparent"
              }
              d={d}
              // biome-ignore lint/suspicious/noArrayIndexKey: four fixed lines per flow
              key={i}
              ref={(node) => {
                lines.current[i] = node;
              }}
              strokeWidth="1.5"
            />
          ))}
        </svg>

        <div className="flex flex-col gap-9">
          {flows.map(({ from, event, colors }, i) => {
            const on = now.sent && now.flow === i;
            return (
              <div
                className="flex items-center gap-4"
                key={`${from.name}-${event}`}
              >
                <Caption align="right" name={from.name} on={on} text={event} />
                <button
                  aria-label={`${from.name}: ${event}. Send it`}
                  className={cn(
                    TILE,
                    "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950"
                  )}
                  onClick={() => send.current?.(i)}
                  ref={(node) => {
                    senders.current[i] = node;
                  }}
                  style={tileShadow(on, colors[0])}
                  type="button"
                >
                  <span className="grid size-7 place-items-center">
                    {from.logo}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div
          className="relative z-10 grid size-24 shrink-0 place-items-center rounded-[28px] bg-neutral-900 text-white shadow-[0_16px_40px_-12px_rgb(0_0_0/0.45)] dark:bg-neutral-800"
          ref={middle}
        >
          <span className="grid size-11 place-items-center">{hub}</span>
        </div>

        <div className="flex flex-col gap-9">
          {flows.map(({ to, result, colors }, i) => {
            const on = now.landed && now.flow === i;
            return (
              <div
                className="flex items-center gap-4"
                key={`${to.name}-${result}`}
              >
                <span
                  className={TILE}
                  ref={(node) => {
                    receivers.current[i] = node;
                  }}
                  style={tileShadow(on, colors[1])}
                >
                  <span className="grid size-7 place-items-center">
                    {to.logo}
                  </span>
                </span>
                <Caption align="left" name={to.name} on={on} text={result} />
              </div>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
        >
          <canvas className="size-full" ref={canvas} />
        </div>
      </div>

      {/* Phones have no room beside the tiles, so the words go below. */}
      <p className="mt-4 @2xl:hidden text-center text-[15px] text-neutral-500 leading-6 dark:text-neutral-400">
        <span className="block font-medium text-neutral-900 dark:text-white">
          {current?.event}
        </span>
        {current
          ? `${current.from.name} to ${current.to.name}: ${current.result}`
          : null}
      </p>
    </div>
  );
}

const tileShadow = (on: boolean, color: string) =>
  ({
    "--tile": on
      ? `0 0 0 2px ${color}, 0 8px 24px -8px ${color}`
      : "0 0 0 1px rgb(128 128 128 / 0.2), 0 1px 2px rgb(0 0 0 / 0.05)",
  }) as CSSProperties;

function Caption({
  align,
  name,
  text,
  on,
}: {
  align: "left" | "right";
  name: string;
  text: string;
  on: boolean;
}) {
  return (
    <span
      className={cn(
        "@2xl:block hidden w-44",
        align === "left" ? "text-left" : "text-right"
      )}
    >
      <span className="block font-medium text-[15px] text-neutral-900 leading-5 dark:text-white">
        {name}
      </span>
      <span
        className={cn(
          "block text-[14px] leading-5 transition-colors duration-300",
          on
            ? "text-neutral-900 dark:text-white"
            : "text-neutral-500 dark:text-neutral-400"
        )}
      >
        {text}
      </span>
    </span>
  );
}

function Petals() {
  return (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="currentColor"
      viewBox="0 0 44 44"
    >
      <path d="M22 22C10 22 4 16 4 4c12 0 18 6 18 18Zm0 0c0-12 6-18 18-18 0 12-6 18-18 18Zm0 0c12 0 18 6 18 18-12 0-18-6-18-18Zm0 0c0 12-6 18-18 18 0-12 6-18 18-18Z" />
    </svg>
  );
}

/** Marks from svgl.app, in each brand's own colours. */
const LOGOS = {
  Stripe: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="100 100 312 312"
    >
      <path
        clipRule="evenodd"
        d="m120 392 272-57.683V120l-272 58.357z"
        fill="#533afd"
        fillRule="evenodd"
      />
    </svg>
  ),
  Slack: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 2447.6 2452.5"
    >
      <g clipRule="evenodd" fillRule="evenodd">
        <path
          d="m897.4 0c-135.3.1-244.8 109.9-244.7 245.2-.1 135.3 109.5 245.1 244.8 245.2h244.8v-245.1c.1-135.3-109.5-245.1-244.9-245.3.1 0 .1 0 0 0m0 654h-652.6c-135.3.1-244.9 109.9-244.8 245.2-.2 135.3 109.4 245.1 244.7 245.3h652.7c135.3-.1 244.9-109.9 244.8-245.2.1-135.4-109.5-245.2-244.8-245.3z"
          fill="#36c5f0"
        />
        <path
          d="m2447.6 899.2c.1-135.3-109.5-245.1-244.8-245.2-135.3.1-244.9 109.9-244.8 245.2v245.3h244.8c135.3-.1 244.9-109.9 244.8-245.3zm-652.7 0v-654c.1-135.2-109.4-245-244.7-245.2-135.3.1-244.9 109.9-244.8 245.2v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.3z"
          fill="#2eb67d"
        />
        <path
          d="m1550.1 2452.5c135.3-.1 244.9-109.9 244.8-245.2.1-135.3-109.5-245.1-244.8-245.2h-244.8v245.2c-.1 135.2 109.5 245 244.8 245.2zm0-654.1h652.7c135.3-.1 244.9-109.9 244.8-245.2.2-135.3-109.4-245.1-244.7-245.3h-652.7c-135.3.1-244.9 109.9-244.8 245.2-.1 135.4 109.4 245.2 244.7 245.3z"
          fill="#ecb22e"
        />
        <path
          d="m0 1553.2c-.1 135.3 109.5 245.1 244.8 245.2 135.3-.1 244.9-109.9 244.8-245.2v-245.2h-244.8c-135.3.1-244.9 109.9-244.8 245.2zm652.7 0v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.2v-653.9c.2-135.3-109.4-245.1-244.7-245.3-135.4 0-244.9 109.8-244.8 245.1 0 0 0 .1 0 0"
          fill="#e01e5a"
        />
      </g>
    </svg>
  ),
  GitHub: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 1024 1024"
    >
      <path
        clipRule="evenodd"
        d="M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z"
        fill="currentColor"
        fillRule="evenodd"
        transform="scale(64)"
      />
    </svg>
  ),
  Linear: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 100 100"
    >
      <path
        d="M1.225 61.523c-.222-.949.908-1.546 1.597-.857l36.512 36.512c.69.69.092 1.82-.857 1.597-18.425-4.323-32.93-18.827-37.252-37.252ZM.002 46.889a.99.99 0 0 0 .29.76L52.35 99.71c.201.2.478.307.76.29 2.37-.149 4.695-.46 6.963-.927.765-.157 1.03-1.096.478-1.648L2.576 39.448c-.552-.551-1.491-.286-1.648.479a50.067 50.067 0 0 0-.926 6.962ZM4.21 29.705a.988.988 0 0 0 .208 1.1l64.776 64.776c.289.29.726.375 1.1.208a49.908 49.908 0 0 0 5.185-2.684.981.981 0 0 0 .183-1.54L8.436 24.336a.981.981 0 0 0-1.541.183 49.896 49.896 0 0 0-2.684 5.185Zm8.448-11.631a.986.986 0 0 1-.045-1.354C21.78 6.46 35.111 0 49.952 0 77.592 0 100 22.407 100 50.048c0 14.84-6.46 28.172-16.72 37.338a.986.986 0 0 1-1.354-.045L12.659 18.074Z"
        fill="#5E6AD2"
      />
    </svg>
  ),
  Shopify: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 256 292"
    >
      <path
        d="M223.774 57.34c-.201-1.46-1.48-2.268-2.537-2.357-1.055-.088-23.383-1.743-23.383-1.743s-15.507-15.395-17.209-17.099c-1.703-1.703-5.029-1.185-6.32-.805-.19.056-3.388 1.043-8.678 2.68-5.18-14.906-14.322-28.604-30.405-28.604-.444 0-.901.018-1.358.044C129.31 3.407 123.644.779 118.75.779c-37.465 0-55.364 46.835-60.976 70.635-14.558 4.511-24.9 7.718-26.221 8.133-8.126 2.549-8.383 2.805-9.45 10.462C21.3 95.806.038 260.235.038 260.235l165.678 31.042 89.77-19.42S223.973 58.8 223.775 57.34zM156.49 40.848l-14.019 4.339c.005-.988.01-1.96.01-3.023 0-9.264-1.286-16.723-3.349-22.636 8.287 1.04 13.806 10.469 17.358 21.32zm-27.638-19.483c2.304 5.773 3.802 14.058 3.802 25.238 0 .572-.005 1.095-.01 1.624-9.117 2.824-19.024 5.89-28.953 8.966 5.575-21.516 16.025-31.908 25.161-35.828zm-11.131-10.537c1.617 0 3.246.549 4.805 1.622-12.007 5.65-24.877 19.88-30.312 48.297l-22.886 7.088C75.694 46.16 90.81 10.828 117.72 10.828z"
        fill="#95BF46"
      />
      <path
        d="M221.237 54.983c-1.055-.088-23.383-1.743-23.383-1.743s-15.507-15.395-17.209-17.099c-.637-.634-1.496-.959-2.394-1.099l-12.527 256.233 89.762-19.418S223.972 58.8 223.774 57.34c-.201-1.46-1.48-2.268-2.537-2.357"
        fill="#5E8E3E"
      />
      <path
        d="M135.242 104.585l-11.069 32.926s-9.698-5.176-21.586-5.176c-17.428 0-18.305 10.937-18.305 13.693 0 15.038 39.2 20.8 39.2 56.024 0 27.713-17.577 45.558-41.277 45.558-28.44 0-42.984-17.7-42.984-17.7l7.615-25.16s14.95 12.835 27.565 12.835c8.243 0 11.596-6.49 11.596-11.232 0-19.616-32.16-20.491-32.16-52.724 0-27.129 19.472-53.382 58.778-53.382 15.145 0 22.627 4.338 22.627 4.338"
        fill="#FFF"
      />
    </svg>
  ),
  Notion: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 256 268"
    >
      <path
        d="M16.092 11.538 164.09.608c18.179-1.56 22.85-.508 34.28 7.801l47.243 33.282C253.406 47.414 256 48.975 256 55.207v182.527c0 11.439-4.155 18.205-18.696 19.24L65.44 267.378c-10.913.517-16.11-1.043-21.825-8.327L8.826 213.814C2.586 205.487 0 199.254 0 191.97V29.726c0-9.352 4.155-17.153 16.092-18.188Z"
        fill="#FFF"
      />
      <path
        d="M164.09.608 16.092 11.538C4.155 12.573 0 20.374 0 29.726v162.245c0 7.284 2.585 13.516 8.826 21.843l34.789 45.237c5.715 7.284 10.912 8.844 21.825 8.327l171.864-10.404c14.532-1.035 18.696-7.801 18.696-19.24V55.207c0-5.911-2.336-7.614-9.21-12.66l-1.185-.856L198.37 8.409C186.94.1 182.27-.952 164.09.608ZM69.327 52.22c-14.033.945-17.216 1.159-25.186-5.323L23.876 30.778c-2.06-2.086-1.026-4.69 4.163-5.207l142.274-10.395c11.947-1.043 18.17 3.12 22.842 6.758l24.401 17.68c1.043.525 3.638 3.637.517 3.637L71.146 52.095l-1.819.125Zm-16.36 183.954V81.222c0-6.767 2.077-9.887 8.3-10.413L230.02 60.93c5.724-.517 8.31 3.12 8.31 9.879v153.917c0 6.767-1.044 12.49-10.387 13.008l-161.487 9.361c-9.343.517-13.489-2.594-13.489-10.921ZM212.377 89.53c1.034 4.681 0 9.362-4.681 9.897l-7.783 1.542v114.404c-6.758 3.637-12.981 5.715-18.18 5.715-8.308 0-10.386-2.604-16.609-10.396l-50.898-80.079v77.476l16.1 3.646s0 9.362-12.989 9.362l-35.814 2.077c-1.043-2.086 0-7.284 3.63-8.318l9.351-2.595V109.823l-12.98-1.052c-1.044-4.68 1.55-11.439 8.826-11.965l38.426-2.585 52.958 81.113v-71.76l-13.498-1.552c-1.043-5.733 3.111-9.896 8.3-10.404l35.84-2.087Z"
        fill="#000"
      />
    </svg>
  ),
};

const FLOWS: BeamFlow[] = [
  {
    from: { name: "Stripe", logo: LOGOS.Stripe },
    to: { name: "Slack", logo: LOGOS.Slack },
    event: "Payment of $240",
    result: "Posted in #sales",
    colors: ["#635bff", "#e01e5a"],
  },
  {
    from: { name: "GitHub", logo: LOGOS.GitHub },
    to: { name: "Linear", logo: LOGOS.Linear },
    event: "Pull request merged",
    result: "Issue closed",
    colors: ["#2da44e", "#5e6ad2"],
  },
  {
    from: { name: "Shopify", logo: LOGOS.Shopify },
    to: { name: "Notion", logo: LOGOS.Notion },
    event: "Order from Lyon",
    result: "Row added",
    colors: ["#7ab93c", "#ef5a3c"],
  },
];

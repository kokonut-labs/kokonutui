/**
 * @author: @dorianbaffier
 * @description: Loader
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import type { ComponentProps, CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type LoaderVariant =
  | "ripple"
  | "wave"
  | "orbit"
  | "spiral"
  | "rain"
  | "snake";

export interface LoaderProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** How the light moves through the grid. */
  variant?: LoaderVariant;
  /** Set it to `done` or `error` and the grid draws a check or a cross. */
  status?: "loading" | "done" | "error";
  /** Pass an empty string to show the grid alone. */
  title?: string;
  subtitle?: string;
  doneTitle?: string;
  doneSubtitle?: string;
  errorTitle?: string;
  errorSubtitle?: string;
  size?: "sm" | "md" | "lg";
}

const N = 7;
const MIDDLE = (N - 1) / 2;
const CELLS = Array.from({ length: N * N }, (_, i) => ({
  id: `${i % N}-${Math.floor(i / N)}`,
  x: i % N,
  y: Math.floor(i / N),
}));

/** Where each cell comes on a walk from the corner to the middle. */
const SPIRAL = (() => {
  const order = new Map<string, number>();
  let [x, y, dx, dy] = [0, 0, 1, 0];
  for (let i = 0; i < N * N; i++) {
    order.set(`${x}-${y}`, i);
    const [nx, ny] = [x + dx, y + dy];
    if (nx < 0 || ny < 0 || nx >= N || ny >= N || order.has(`${nx}-${ny}`)) {
      [dx, dy] = [-dy, dx];
    }
    x += dx;
    y += dy;
  }
  return order;
})();

/** Each column of rain falls on its own beat. */
const DROPS = [0.1, 0.55, 0.3, 0.85, 0.45, 0, 0.65];

/**
 * A variant is one rule: when in the loop, from 0 to 1, does this cell light
 * up? Cells that answer null stay dark.
 */
const VARIANTS: Record<
  LoaderVariant,
  { seconds: number; at: (x: number, y: number) => number | null }
> = {
  ripple: {
    seconds: 1.5,
    at: (x, y) => Math.hypot(x - MIDDLE, y - MIDDLE) / 5.4,
  },
  wave: { seconds: 1.4, at: (x, y) => (x + y) / 14 },
  orbit: {
    seconds: 1.1,
    at: (x, y) => {
      const far = Math.hypot(x - MIDDLE, y - MIDDLE);
      return far < 2.2 || far > 3.7
        ? null
        : (Math.atan2(y - MIDDLE, x - MIDDLE) / (Math.PI * 2) + 1.25) % 1;
    },
  },
  spiral: {
    seconds: 2.2,
    at: (x, y) => (SPIRAL.get(`${x}-${y}`) ?? 0) / (N * N),
  },
  rain: { seconds: 1.3, at: (x, y) => (DROPS[x] + y / 9) % 1 },
  snake: {
    seconds: 2.4,
    at: (x, y) => (y * N + (y % 2 ? N - 1 - x : x)) / (N * N),
  },
};

const MARKS = {
  done: [
    ".......",
    "......#",
    ".....##",
    "#...##.",
    "##.##..",
    ".###...",
    "..#....",
  ],
  error: [
    "#.....#",
    "##...##",
    ".##.##.",
    "..###..",
    ".##.##.",
    "##...##",
    "#.....#",
  ],
} as const;

const SIZES = {
  sm: { cell: 3, gap: 1, title: "text-[13px] leading-[18px]", space: "gap-3" },
  md: { cell: 6, gap: 2, title: "text-[16px] leading-[22px]", space: "gap-6" },
  lg: { cell: 9, gap: 3, title: "text-[19px] leading-[26px]", space: "gap-8" },
} as const;

const KEYFRAMES = `
@keyframes kokonut-loader {
  0%, 62%, 100% { opacity: 0; scale: 0.5; }
  14% { opacity: 1; scale: 1; }
}
@media (prefers-reduced-motion: reduce) {
  @keyframes kokonut-loader {
    0%, 100% { opacity: 0.1; }
    50% { opacity: 0.6; }
  }
}`;

/**
 * Forty-nine square pixels and one light passing through them. When the work
 * is over, the same pixels draw the check, along the stroke of a pen.
 *
 * It renders on the server and moves with CSS alone, so it keeps running
 * while the page is busy loading. Colour it with any `text-*` class.
 */
export default function Loader({
  variant = "ripple",
  status = "loading",
  title = "Setting up your workspace",
  subtitle = "This takes a few seconds",
  doneTitle = "You’re all set",
  doneSubtitle = "Opening it now",
  errorTitle = "That didn’t work",
  errorSubtitle = "Nothing was saved. Try again",
  size = "md",
  className,
  ...props
}: LoaderProps) {
  const { cell, gap, title: titleClass, space } = SIZES[size];
  const { seconds, at } = VARIANTS[variant];
  const loading = status === "loading";
  const texts = [
    { key: "loading", title, subtitle },
    { key: "done", title: doneTitle, subtitle: doneSubtitle },
    { key: "error", title: errorTitle, subtitle: errorSubtitle },
  ];
  const now = texts.find((text) => text.key === status) ?? texts[0];
  const grid: CSSProperties = {
    gridTemplateColumns: `repeat(${N}, ${cell}px)`,
    gap,
  };

  return (
    <div
      {...props}
      className={cn(
        "inline-flex flex-col items-center text-zinc-900 dark:text-zinc-50",
        space,
        className
      )}
      data-status={status}
    >
      <style href="kokonut-loader" precedence="default">
        {KEYFRAMES}
      </style>
      <span aria-hidden="true" className="relative block">
        <span className="grid" style={grid}>
          {CELLS.map(({ id }) => (
            <span
              className="bg-current opacity-[0.09] dark:opacity-[0.14]"
              key={id}
              style={{ height: cell }}
            />
          ))}
        </span>
        <span
          className={cn(
            "absolute inset-0 grid transition-opacity duration-300 ease-out",
            !loading && "opacity-0"
          )}
          style={grid}
        >
          {CELLS.map(({ id, x, y }) => {
            const start = at(x, y);
            return (
              <span
                className="bg-current opacity-0"
                key={id}
                style={
                  start === null
                    ? undefined
                    : {
                        // A negative delay, so it starts mid-run.
                        animation: `kokonut-loader ${seconds}s ${((start - 1) * seconds).toFixed(3)}s linear infinite`,
                      }
                }
              />
            );
          })}
        </span>
        {(["done", "error"] as const).map((mark) => (
          <span
            className={cn(
              "absolute inset-0 grid",
              mark === "done"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            )}
            key={mark}
            style={grid}
          >
            {CELLS.map(({ id, x, y }) => (
              <span
                className={cn(
                  "transition-[opacity,scale] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:scale-100",
                  MARKS[mark][y][x] === "#" && "bg-current",
                  status === mark
                    ? "scale-100 opacity-100 duration-300"
                    : "scale-0 opacity-0 duration-150"
                )}
                key={id}
                style={{
                  transitionDelay:
                    status === mark ? `${120 + x * 45}ms` : undefined,
                }}
              />
            ))}
          </span>
        ))}
      </span>

      {title ? (
        <span aria-hidden="true" className="grid text-center">
          {texts.map((text) => (
            <span
              className={cn(
                "col-start-1 row-start-1 transition-[opacity,translate,filter] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:translate-y-0 motion-reduce:blur-none",
                text === now
                  ? "opacity-100 delay-100"
                  : "pointer-events-none opacity-0 blur-[3px]",
                text !== now && (loading ? "translate-y-2" : "-translate-y-2")
              )}
              key={text.key}
            >
              <span
                className={cn(
                  "block font-semibold tracking-[-0.015em]",
                  titleClass
                )}
              >
                {text.title}
              </span>
              {text.subtitle ? (
                <span className="mt-1 block text-[14px] text-zinc-500 leading-5 dark:text-zinc-400">
                  {text.subtitle}
                </span>
              ) : null}
            </span>
          ))}
        </span>
      ) : null}
      <output className="sr-only">{now.title || "Loading"}</output>
    </div>
  );
}

"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { cn } from "@/lib/utils";
import { demoCandles } from "./candles";
import {
  CARD,
  clamp,
  comma,
  f,
  MUTED,
  spread,
  useSprings,
  useWidth,
} from "./kit";

const H = 320;
const TOP = 12;
const BOTTOM = 12;
const DATA = demoCandles(46, "2026-12-24", 118, 62, 0.0012);
const LAST = DATA.at(-1)?.close ?? 0;
const ACCOUNT = 24_000;
const RISK = 0.01;
const LO = Math.min(...DATA.map((c) => c.low)) * 0.985;
const HI = Math.max(...DATA.map((c) => c.high)) * 1.04;
const NAMES = ["Target", "Entry", "Stop"] as const;

/** Entry, stop and target as lines you drag; the trade sizes itself. */
export default function CandleTrade() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [levels, setLevels] = useState([LAST * 1.068, LAST, LAST * 0.973]);
  const [held, setHeld] = useState<number | null>(null);

  const [target, entry, stop] = levels;
  const plot = H - TOP - BOTTOM;
  const yOf = (v: number) => TOP + (1 - (v - LO) / (HI - LO)) * plot;
  const shown = useSprings(levels, { rate: held === null ? 22 : 70 });
  const [ty, ey, sy] = shown.map(yOf);
  const labels = spread([ty, ey, sy], 30, 15, H - 15);

  const long = stop < entry;
  const riskEach = Math.abs(entry - stop);
  const gainEach = Math.abs(target - entry);
  const size = Math.max(1, Math.floor((ACCOUNT * RISK) / riskEach));
  const ratio = gainEach / riskEach;
  const zone = width * (width < 420 ? 0.5 : 0.56);
  const slot = zone / DATA.length;

  /** Stop and target stay on their own sides of the entry. */
  const place = (i: number, raw: number) => {
    const v = clamp(raw, LO + 0.4, HI - 0.4);
    const gap = entry * 0.004;
    setLevels((l) => {
      if (i === 1) {
        // The whole trade moves with its entry.
        const by = clamp(
          v - l[1],
          LO + 0.4 - Math.min(l[0], l[2]),
          HI - 0.4 - Math.max(l[0], l[2])
        );
        return l.map((x) => x + by);
      }
      if (i === 0) {
        return [
          long ? Math.max(v, l[1] + gap) : Math.min(v, l[1] - gap),
          l[1],
          l[2],
        ];
      }
      return [
        l[0],
        l[1],
        long ? Math.min(v, l[1] - gap) : Math.max(v, l[1] + gap),
      ];
    });
  };
  const flip = (next: boolean) => {
    if (next !== long) {
      const mirror = (v: number) => clamp(entry * 2 - v, LO + 0.4, HI - 0.4);
      setLevels([mirror(target), entry, mirror(stop)]);
    }
  };
  const move = (event: PointerEvent<HTMLElement>, i: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (box) {
      place(i, LO + (1 - (event.clientY - box.top - TOP) / plot) * (HI - LO));
    }
  };
  const key = (event: KeyboardEvent<HTMLElement>, i: number) => {
    const by = { ArrowUp: 0.1, ArrowDown: -0.1 }[event.key];
    if (by) {
      event.preventDefault();
      place(i, levels[i] + by * (event.shiftKey ? 5 : 1));
    }
  };

  const tones = ["var(--gain)", "var(--entry)", "var(--loss)"];

  return (
    <div
      className={cn(
        CARD,
        "[--entry:#18181b] [--gain:#0b8a63] [--loss:#d93a3f] dark:[--entry:#fafafa] dark:[--gain:#2bbd8b] dark:[--loss:#f7676b]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm", MUTED)}>
            Risk ${comma(size * riskEach)} to make
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              ${comma(size * gainEach)}
            </p>
            <p className={cn("text-sm tabular-nums", MUTED)}>
              {ratio.toFixed(1)}× the risk
            </p>
          </div>
        </div>
        <fieldset
          aria-label="Direction"
          className="flex rounded-full bg-zinc-100 p-0.5 text-xs dark:bg-zinc-900"
        >
          {[true, false].map((up) => (
            <button
              aria-pressed={long === up}
              className={cn(
                "relative rounded-full px-3 py-1.5 font-medium outline-none transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-zinc-400",
                long === up
                  ? "bg-white shadow-sm dark:bg-zinc-700"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              )}
              key={up ? "long" : "short"}
              onClick={() => flip(up)}
              type="button"
            >
              {up ? "Long" : "Short"}
            </button>
          ))}
        </fieldset>
      </div>

      <div className="relative mt-5" ref={ref} style={{ height: H }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0"
          height={H}
          width={width}
        >
          <defs>
            {/* Colour gathers at the level and thins out towards the entry. */}
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id="ct-gain"
              x1="0"
              x2="0"
              y1={ty}
              y2={ey}
            >
              <stop
                offset="0"
                style={{ stopColor: "var(--gain)", stopOpacity: 0.3 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "var(--gain)", stopOpacity: 0.06 }}
              />
            </linearGradient>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id="ct-loss"
              x1="0"
              x2="0"
              y1={sy}
              y2={ey}
            >
              <stop
                offset="0"
                style={{ stopColor: "var(--loss)", stopOpacity: 0.3 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "var(--loss)", stopOpacity: 0.06 }}
              />
            </linearGradient>
          </defs>
          <rect
            fill="url(#ct-gain)"
            height={Math.abs(ey - ty)}
            rx={6}
            width={width - zone}
            x={zone}
            y={Math.min(ty, ey)}
          />
          <rect
            fill="url(#ct-loss)"
            height={Math.abs(ey - sy)}
            rx={6}
            width={width - zone}
            x={zone}
            y={Math.min(sy, ey)}
          />
          {DATA.map((c, i) => {
            const x = slot * (i + 0.5);
            const rising = c.close >= c.open;
            const w = Math.max(2, slot * 0.62);
            const y0 = yOf(Math.max(c.open, c.close));
            return (
              <g
                className={
                  rising
                    ? "fill-white stroke-zinc-500 dark:fill-zinc-950 dark:stroke-zinc-400"
                    : "fill-zinc-500 stroke-zinc-500 dark:fill-zinc-400 dark:stroke-zinc-400"
                }
                key={c.time}
              >
                <line x1={x} x2={x} y1={yOf(c.high)} y2={yOf(c.low)} />
                <rect
                  height={Math.max(1, yOf(Math.min(c.open, c.close)) - y0)}
                  rx={1}
                  width={w}
                  x={f(x - w / 2)}
                  y={y0}
                />
              </g>
            );
          })}
          {[ty, ey, sy].map((y, i) => (
            <line
              key={NAMES[i]}
              strokeDasharray={i === 1 ? undefined : "4 4"}
              strokeWidth={1.5}
              style={{ stroke: tones[i] }}
              x1={0}
              x2={width}
              y1={y}
              y2={y}
            />
          ))}
        </svg>
        {NAMES.map((name, i) => (
          <div
            aria-label={name}
            aria-orientation="vertical"
            aria-valuemax={Math.round(HI)}
            aria-valuemin={Math.round(LO)}
            aria-valuenow={Number(levels[i].toFixed(2))}
            aria-valuetext={`${name} ${levels[i].toFixed(2)}`}
            className={cn(
              "group absolute inset-x-0 top-0 flex h-[30px] touch-none items-center justify-end pr-2 outline-none",
              held === i ? "cursor-grabbing" : "cursor-grab"
            )}
            key={name}
            onKeyDown={(event) => key(event, i)}
            onLostPointerCapture={() => setHeld(null)}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setHeld(i);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                move(event, i);
              }
            }}
            role="slider"
            style={{
              transform: `translateY(${labels[i] - 15}px)`,
              zIndex: held === i ? 2 : 1,
            }}
            tabIndex={0}
          >
            <span className="flex h-[26px] items-center gap-2 rounded-full bg-white pr-2.5 pl-2 font-medium text-xs tabular-nums shadow-sm ring-1 ring-zinc-200 group-focus-visible:ring-2 group-focus-visible:ring-zinc-400 dark:bg-zinc-900 dark:ring-zinc-700">
              <span
                className="size-2 rounded-full"
                style={{ background: tones[i] }}
              />
              <span className={cn("font-normal", MUTED)}>{name}</span>
              {levels[i].toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 text-sm">
        <p className={cn("tabular-nums", MUTED)}>
          {comma(size)} shares, 1% of ${comma(ACCOUNT)} at risk
        </p>
        <span aria-hidden className="flex h-1.5 w-28 shrink-0 gap-0.5">
          <span
            className="rounded-full"
            style={{ background: "var(--loss)", flexGrow: 1 }}
          />
          <span
            className="rounded-full"
            style={{ background: "var(--gain)", flexGrow: ratio }}
          />
        </span>
      </div>
    </div>
  );
}

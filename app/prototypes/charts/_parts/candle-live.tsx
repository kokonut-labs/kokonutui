"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { type Candle, dayOf, demoCandles } from "./candles";
import {
  CARD,
  clamp,
  FOCUS,
  f,
  MUTED,
  Segmented,
  signed,
  ticks,
  useLatest,
  useSprings,
  useWidth,
} from "./kit";

const H = 320;
const TOP = 10;
const BOTTOM = 24;
const VOLUME = 44;
const GUTTER = 58;
const START = demoCandles(260, "2026-12-24", 91, 118, 0.0016);
const OPENING = START.at(-1) as Candle;
const RANGES = { "1M": 22, "3M": 64, "6M": 128, "1Y": 256 } as const;
type Range = keyof typeof RANGES;
const NAMES = Object.keys(RANGES) as Range[];

/** The full trading chart: it ticks, pans, zooms and reads any day. */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: the whole chart reads top to bottom
export default function CandleLive() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [data, setData] = useState<Candle[]>(START);
  const [range, setRange] = useState<Range | null>("3M");
  const [count, setCount] = useState<number>(RANGES["3M"]);
  // Candles hidden past the right edge.
  const [offset, setOffset] = useState(0);
  const [cross, setCross] = useState<{ x: number; y: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const [tick, setTick] = useState(0);
  const pointers = useRef(new Map<number, number>());
  const grab = useRef({ x: 0, offset: 0, count: 0, gap: 0 });

  // Demo feed. In an app, pass new candles in and the last one moves the same.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) {
        return;
      }
      setData((all) => {
        const last = all.at(-1) ?? OPENING;
        const pull = (OPENING.close - last.close) * 0.05;
        const close = last.close * (1 + (Math.random() - 0.5) * 0.0034) + pull;
        const next = {
          ...last,
          close,
          high: Math.max(last.high, close),
          low: Math.min(last.low, close),
          volume: last.volume + Math.round(Math.random() * 6),
        };
        setTick(close >= last.close ? 1 : -1);
        return [...all.slice(0, -1), next];
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, []);

  const right = width - GUTTER;
  const plot = H - TOP - BOTTOM - VOLUME - 10;
  const total = data.length;
  const [n, off] = useSprings([count, offset], {
    instant: panning,
    rate: 16,
  });
  const slot = right / n;
  const end = total - off;
  const first = Math.max(0, Math.floor(end - n) - 1);
  const until = Math.min(total, Math.ceil(end) + 1);
  const seen = data.slice(first, until);
  const xOf = (i: number) => right - (end - i - 0.5) * slot;

  const settledEnd = total - offset;
  const target = data.slice(
    Math.max(0, Math.floor(settledEnd - count)),
    Math.ceil(settledEnd)
  );
  const [lo, hi] = useSprings(
    [
      Math.min(...target.map((c) => c.low)),
      Math.max(...target.map((c) => c.high)),
    ],
    { rate: 18 }
  );
  const pad = (hi - lo) * 0.06;
  const yOf = (v: number) =>
    TOP + (1 - (v - lo + pad) / (hi - lo + pad * 2)) * plot;
  const valueAt = (y: number) =>
    lo - pad + (1 - (y - TOP) / plot) * (hi - lo + pad * 2);
  const loud = Math.max(...target.map((c) => c.volume));

  const live = data[total - 1];
  const [liveY] = useSprings([live.close], { rate: 20 });
  const index = cross
    ? clamp(Math.floor(end - (right - cross.x) / slot), 0, total - 1)
    : total - 1;
  const read = data[index];
  const prior = data[Math.max(0, index - 1)].close;
  const change = ((read.close - prior) / prior) * 100;
  const upNow = live.close >= live.open;

  const view = (nextCount: number, nextOffset: number) => {
    const c = clamp(nextCount, 12, total);
    setCount(c);
    setOffset(clamp(nextOffset, 0, total - Math.min(c, 12)));
  };

  const spot = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const down = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, event.clientX);
    const xs = [...pointers.current.values()];
    grab.current = {
      x: event.clientX,
      offset,
      count,
      gap: xs.length > 1 ? Math.abs(xs[0] - xs[1]) : 0,
    };
    if (event.pointerType !== "mouse") {
      setCross(spot(event));
    }
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const p = spot(event);
    if (!pointers.current.has(event.pointerId)) {
      setCross(p.x < right && p.y < H - BOTTOM ? p : null);
      return;
    }
    pointers.current.set(event.pointerId, event.clientX);
    const g = grab.current;
    const xs = [...pointers.current.values()];
    if (xs.length > 1 && g.gap) {
      setPanning(true);
      setRange(null);
      setCross(null);
      view((g.count * g.gap) / Math.max(20, Math.abs(xs[0] - xs[1])), g.offset);
    } else if (Math.abs(event.clientX - g.x) > 4 || panning) {
      setPanning(true);
      setCross(null);
      view(count, g.offset + (event.clientX - g.x) / (right / count));
    }
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      setPanning(false);
      if (event.pointerType !== "mouse") {
        setCross(null);
      }
    }
  };
  const wheel = useLatest((event: WheelEvent) => {
    // Only a pinch or a sideways swipe; a normal scroll still moves the page.
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      setRange(null);
      view(count * Math.exp(event.deltaY * 0.01), offset);
    } else if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      view(count, offset - event.deltaX / (right / count));
    }
  });
  useEffect(() => {
    const el = ref.current;
    el?.addEventListener("wheel", wheel, { passive: false });
    return () => el?.removeEventListener("wheel", wheel);
  }, [ref, wheel]);

  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      const to = clamp(index + by * (event.shiftKey ? 5 : 1), 0, total - 1);
      if (to < settledEnd - count) {
        setOffset(total - to - count);
      } else if (to >= settledEnd) {
        setOffset(total - to - 1);
      }
      setCross({ x: xOf(to), y: yOf(data[to].close) });
    } else if (event.key === "+" || event.key === "=") {
      setRange(null);
      view(count * 0.8, offset);
    } else if (event.key === "-") {
      setRange(null);
      view(count * 1.25, offset);
    } else if (event.key === "Escape") {
      setCross(null);
    }
  };

  const months: { i: number; text: string }[] = [];
  let before = -99;
  for (let i = Math.max(1, first); i < until; i++) {
    const month = new Date(data[i].time).getUTCMonth();
    if (month !== new Date(data[i - 1].time).getUTCMonth()) {
      const x = xOf(i);
      if (x - before > 48 && x > 14 && x < right - 14) {
        before = x;
        months.push({
          i,
          text: new Date(data[i].time).toLocaleDateString("en-US", {
            month: "short",
            timeZone: "UTC",
          }),
        });
      }
    }
  }
  if (months.length < 2) {
    months.length = 0;
    for (let i = first; i < until; i++) {
      if ((total - i) % 6 === 3 && xOf(i) > 20 && xOf(i) < right - 20) {
        months.push({ i, text: dayOf(data[i].time) });
      }
    }
  }

  const tagY = clamp(yOf(liveY), TOP, TOP + plot);

  return (
    <div
      className={cn(
        CARD,
        "[--down:#e5484d] [--up:#0f9f6e] dark:[--down:#f2555a] dark:[--up:#26b983]"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <p className={cn("text-sm", MUTED)}>
            NOVA <span aria-hidden>·</span>{" "}
            {cross ? dayOf(read.time, true) : "Nova Robotics"}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {read.close.toFixed(2)}
            </p>
            <p className="flex items-center gap-1.5 text-sm tabular-nums">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{
                  background: change >= 0 ? "var(--up)" : "var(--down)",
                }}
              />
              {signed(change, 2)}
            </p>
          </div>
        </div>
        <Segmented
          label="Range"
          onChange={(next) => {
            setRange(next);
            view(RANGES[next], 0);
          }}
          options={NAMES}
          // No pill sits under a range you zoomed to by hand.
          value={range ?? ("" as Range)}
        />
      </div>
      <dl
        className={cn(
          "mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums",
          MUTED
        )}
      >
        {[
          ["Open", read.open],
          ["High", read.high],
          ["Low", read.low],
        ].map(([name, v]) => (
          <div className="flex gap-1.5" key={name}>
            <dt>{name}</dt>
            <dd className="text-zinc-900 dark:text-zinc-100">
              {(v as number).toFixed(2)}
            </dd>
          </div>
        ))}
        <div className="flex gap-1.5">
          <dt>Volume</dt>
          <dd className="text-zinc-900 dark:text-zinc-100">
            {(read.volume / 1000).toFixed(2)}M
          </dd>
        </div>
      </dl>

      <div
        aria-label="NOVA daily candles. Arrow keys read each day, plus and minus zoom."
        aria-valuemax={total}
        aria-valuemin={1}
        aria-valuenow={index + 1}
        aria-valuetext={`${dayOf(read.time)}: open ${read.open.toFixed(2)}, high ${read.high.toFixed(2)}, low ${read.low.toFixed(2)}, close ${read.close.toFixed(2)}`}
        className={cn(
          "relative mt-3 touch-pan-y rounded-lg",
          panning ? "cursor-grabbing" : "cursor-crosshair",
          FOCUS
        )}
        onBlur={() => setCross(null)}
        onKeyDown={key}
        onLostPointerCapture={up}
        onPointerDown={down}
        onPointerLeave={() => setCross(null)}
        onPointerMove={move}
        ref={ref}
        role="slider"
        style={{ height: H }}
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0"
          height={H}
          width={width}
        >
          <defs>
            <clipPath id="cl-plot">
              <rect height={H} width={right} x={0} y={0} />
            </clipPath>
          </defs>
          {ticks(lo, hi, 5).map((v) => {
            const y = yOf(v);
            const hidden =
              Math.abs(y - tagY) < 16 || (cross && Math.abs(y - cross.y) < 16);
            return (
              <g key={v}>
                <line
                  className="stroke-zinc-100 dark:stroke-zinc-900"
                  x1={0}
                  x2={right}
                  y1={y}
                  y2={y}
                />
                <text
                  className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                  opacity={hidden ? 0 : 1}
                  x={right + 8}
                  y={y + 4}
                >
                  {v.toFixed(v % 1 ? 1 : 0)}
                </text>
              </g>
            );
          })}
          {months.map((m) => (
            <text
              className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
              key={m.i}
              opacity={cross && Math.abs(xOf(m.i) - xOf(index)) < 52 ? 0 : 1}
              textAnchor="middle"
              x={xOf(m.i)}
              y={H - 6}
            >
              {m.text}
            </text>
          ))}
          <g clipPath="url(#cl-plot)">
            {seen.map((c, k) => {
              const i = first + k;
              const x = xOf(i);
              const rising = c.close >= c.open;
              const w = Math.max(1, Math.min(15, slot * 0.66));
              const y0 = yOf(Math.max(c.open, c.close));
              const y1 = yOf(Math.min(c.open, c.close));
              const v = (c.volume / loud) * VOLUME;
              return (
                <g
                  key={c.time}
                  style={{ color: rising ? "var(--up)" : "var(--down)" }}
                >
                  <rect
                    fill="currentColor"
                    height={f(v)}
                    opacity={cross && i === index ? 0.55 : 0.22}
                    rx={Math.min(2, w / 4)}
                    width={f(w)}
                    x={f(x - w / 2)}
                    y={f(H - BOTTOM - v)}
                  />
                  <line
                    stroke="currentColor"
                    strokeWidth={Math.min(1.5, Math.max(0.75, slot * 0.2))}
                    x1={f(x)}
                    x2={f(x)}
                    y1={f(yOf(c.high))}
                    y2={f(yOf(c.low))}
                  />
                  <rect
                    fill="currentColor"
                    height={f(Math.max(1.5, y1 - y0))}
                    rx={Math.min(2, w / 4)}
                    width={f(w)}
                    x={f(x - w / 2)}
                    y={f(y0)}
                  />
                </g>
              );
            })}
          </g>
          {/* Price right now, on the axis. */}
          <line
            // Scrolled out of the prices on show, only the tag stays.
            opacity={tagY === yOf(liveY) ? 1 : 0}
            strokeDasharray="2 4"
            style={{ stroke: upNow ? "var(--up)" : "var(--down)" }}
            x1={0}
            x2={right}
            y1={tagY}
            y2={tagY}
          />
          {cross && (
            <g className="stroke-zinc-400 dark:stroke-zinc-500">
              <line x1={xOf(index)} x2={xOf(index)} y1={0} y2={H - BOTTOM} />
              <line x1={0} x2={right} y1={cross.y} y2={cross.y} />
            </g>
          )}
        </svg>
        <span
          className="pointer-events-none absolute top-0 flex h-[22px] w-[54px] items-center justify-center rounded-md font-medium text-[11px] text-white tabular-nums"
          style={{
            left: right + 2,
            background: upNow ? "#0b7f57" : "#d13438",
            transform: `translateY(${tagY - 11}px)`,
          }}
        >
          {live.close.toFixed(2)}
          <span
            aria-hidden
            className="absolute inset-0 rounded-md bg-white opacity-0 starting:opacity-35 transition-opacity duration-500 ease-out"
            key={`${live.close}${tick}`}
          />
        </span>
        {cross && (
          <>
            {cross.y < TOP + plot && (
              <span
                className="pointer-events-none absolute top-0 flex h-[22px] w-[54px] items-center justify-center rounded-md bg-zinc-900 font-medium text-[11px] text-white tabular-nums dark:bg-zinc-100 dark:text-zinc-900"
                style={{
                  left: right + 2,
                  transform: `translateY(${cross.y - 11}px)`,
                }}
              >
                {valueAt(cross.y).toFixed(2)}
              </span>
            )}
            <span
              className="pointer-events-none absolute bottom-0 left-0 flex h-[22px] w-16 items-center justify-center rounded-md bg-zinc-900 font-medium text-[11px] text-white tabular-nums dark:bg-zinc-100 dark:text-zinc-900"
              style={{
                transform: `translateX(${clamp(xOf(index) - 32, 0, right - 64)}px)`,
              }}
            >
              {dayOf(read.time)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

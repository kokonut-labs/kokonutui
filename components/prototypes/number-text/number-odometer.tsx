"use client";

import { RotateCcw } from "lucide-react";
import { animate, useMotionValue, useMotionValueEvent } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { clamp, Pill, prefersReduced, SOLID } from "./shared";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const STEP = 36;
// Radius of a ten-sided drum whose faces are 1.3em tall.
const RADIUS = 1.3 / 2 / Math.tan((STEP / 2) * (Math.PI / 180));

/**
 * Where each drum sits for a value, finest first. A drum only moves while the
 * one to its right goes from 9 to 0, which is how the real gears carry.
 */
function drums(value: number, count: number) {
  const out: number[] = [];
  let below = 0;
  for (let k = 0; k < count; k++) {
    const place = value / 10 ** k;
    const x =
      k === 0 ? place % 10 : (Math.floor(place) % 10) + clamp(below - 9);
    out.push(x);
    below = x;
  }
  return out;
}

export function Odometer({
  value,
  digits = 5,
  decimals = 1,
  unit,
}: {
  value: number;
  digits?: number;
  decimals?: number;
  unit?: string;
}) {
  const count = digits + decimals;
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const shown = useMotionValue(value * 10 ** decimals);

  const paint = useCallback(
    (v: number) => {
      drums(Math.max(0, v), count).forEach((x, k) => {
        const el = refs.current[k];
        if (el) {
          el.style.transform = `translateZ(${-RADIUS}em) rotateX(${x * STEP}deg)`;
        }
      });
    },
    [count]
  );
  useMotionValueEvent(shown, "change", paint);

  useEffect(() => {
    const to = value * 10 ** decimals;
    const gap = Math.abs(to - shown.get());
    if (prefersReduced()) {
      shown.set(to);
      return;
    }
    const run = animate(shown, to, {
      duration: clamp(0.5 + Math.log10(gap + 1) * 0.75, 0.5, 3.4),
      ease: [0.45, 0, 0.12, 1],
    });
    return () => run.stop();
  }, [value, decimals, shown]);

  const start = drums(value * 10 ** decimals, count);

  return (
    <div className="inline-flex items-end gap-3">
      <div
        aria-label={`${value.toFixed(decimals)} ${unit ?? ""}`}
        className="flex gap-[0.05em] rounded-[0.34em] bg-zinc-950 p-[0.13em] font-medium text-[clamp(2.4rem,11vw,4.75rem)] shadow-[inset_0_1px_3px_rgb(0_0_0/0.9),0_1px_0_rgb(255_255_255/0.9)] ring-1 ring-black/80 dark:shadow-[inset_0_1px_3px_rgb(0_0_0/0.9)] dark:ring-white/15"
        role="img"
      >
        {Array.from({ length: count }, (_, i) => {
          const k = count - 1 - i;
          const fine = k < decimals;
          return (
            <span
              className="relative block h-[1.42em] w-[0.86em] overflow-hidden first:rounded-l-[0.22em] last:rounded-r-[0.22em]"
              key={k}
              style={{
                perspective: "5em",
                background: fine ? "#efece6" : "#1b1b1d",
              }}
            >
              <span
                className="absolute inset-x-0 top-[0.06em] block h-[1.3em]"
                ref={(el) => {
                  refs.current[k] = el;
                }}
                style={{
                  transformStyle: "preserve-3d",
                  transform: `translateZ(${-RADIUS}em) rotateX(${start[k] * STEP}deg)`,
                }}
              >
                {DIGITS.map((n) => (
                  <span
                    className="absolute inset-0 grid place-items-center tabular-nums leading-none"
                    key={n}
                    style={{
                      backfaceVisibility: "hidden",
                      background: fine ? "#efece6" : "#1b1b1d",
                      color: fine ? "#d8371f" : "#f5f3ee",
                      transform: `rotateX(${-n * STEP}deg) translateZ(${RADIUS}em)`,
                    }}
                  >
                    {n}
                  </span>
                ))}
              </span>
              <span
                className="absolute inset-0"
                style={{
                  background: fine
                    ? "linear-gradient(to bottom, rgb(0 0 0 / .62), rgb(0 0 0 / .1) 24%, transparent 42%, transparent 58%, rgb(0 0 0 / .12) 76%, rgb(0 0 0 / .66))"
                    : "linear-gradient(to bottom, rgb(0 0 0 / .88), rgb(0 0 0 / .2) 24%, rgb(255 255 255 / .06) 44%, rgb(255 255 255 / .03) 56%, rgb(0 0 0 / .25) 76%, rgb(0 0 0 / .9))",
                }}
              />
            </span>
          );
        })}
      </div>
      {unit ? (
        <span className="pb-3 font-medium text-lg text-zinc-500 dark:text-zinc-400">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

const RUNS = [
  { label: "Morning run", km: 5.2 },
  { label: "Long ride", km: 84.6 },
  { label: "Road trip", km: 1240.3 },
];

export default function OdometerDemo() {
  const [km, setKm] = useState(1987.4);
  return (
    <div className="flex w-full flex-col items-center gap-8 px-3">
      <Odometer unit="km" value={km} />
      <div className="flex flex-wrap justify-center gap-2">
        {RUNS.map((run) => (
          <Pill
            key={run.label}
            onClick={() => setKm((v) => Math.round((v + run.km) * 10) / 10)}
          >
            {run.label}
            <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
              +{run.km.toLocaleString("en-US")}
            </span>
          </Pill>
        ))}
        <Pill className={SOLID} disabled={km === 0} onClick={() => setKm(0)}>
          <RotateCcw className="size-3.5" />
          Reset trip
        </Pill>
      </div>
    </div>
  );
}

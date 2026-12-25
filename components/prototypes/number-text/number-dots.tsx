"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Pill, prefersReduced, useFrame } from "./shared";

const FONT: Record<string, string[]> = {
  "0": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00010", "00100", "00100", "00100"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ",": ["0", "0", "0", "0", "0", "1", "1"],
};
const ROWS = 7;

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  wait: number;
  /** 1 while travelling, cools to 0 once seated. */
  heat: number;
  size: number;
  gone: boolean;
}

function layout(text: string) {
  const on: [number, number][] = [];
  let x = 0;
  for (const char of text) {
    const glyph = FONT[char] ?? FONT[","];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === "1") {
          on.push([x + c, r]);
        }
      }
    }
    x += glyph[0].length + 1;
  }
  return { on, cols: x - 1 };
}

/** A number drawn in dots. When it changes, the same dots walk to new seats. */
export function DotTicker({
  value,
  cols = 26,
  travel = "#16a34a",
}: {
  value: number;
  /** Width of the board in dots. */
  cols?: number;
  /** Color of a dot on the move. */
  travel?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dots = useRef<Dot[]>([]);
  const dirty = useRef(true);
  const text = value.toLocaleString("en-US");

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: prototype
  useEffect(() => {
    const { on, cols: used } = layout(text);
    const shift = Math.floor((cols - used) / 2);
    const seats = on.map(([x, y]) => [x + shift, y] as [number, number]);
    const list = dots.current.filter((d) => !d.gone);
    const first = list.length === 0;
    const taken = new Set<string>();
    const free: Dot[] = [];
    const key = (x: number, y: number) => `${x},${y}`;
    const wanted = new Set(seats.map(([x, y]) => key(x, y)));
    for (const dot of list) {
      const k = key(dot.tx, dot.ty);
      if (wanted.has(k) && !taken.has(k)) {
        taken.add(k);
      } else {
        free.push(dot);
      }
    }
    const still = prefersReduced();
    for (const [x, y] of seats) {
      if (taken.has(key(x, y))) {
        continue;
      }
      let best = -1;
      let near = Number.POSITIVE_INFINITY;
      free.forEach((dot, i) => {
        const d = (dot.x - x) ** 2 + (dot.y - y) ** 2;
        if (d < near) {
          near = d;
          best = i;
        }
      });
      if (best >= 0) {
        const [dot] = free.splice(best, 1);
        Object.assign(dot, {
          tx: x,
          ty: y,
          heat: 1,
          wait: Math.random() * 0.22,
        });
      } else {
        dots.current.push({
          x: first ? x : x + (Math.random() - 0.5) * 3,
          y: first ? y : ROWS + 2 + Math.random() * 2,
          vx: 0,
          vy: 0,
          tx: x,
          ty: y,
          wait: first ? 0 : Math.random() * 0.15,
          heat: first ? 0 : 1,
          size: first ? 1 : 0,
          gone: false,
        });
      }
    }
    for (const dot of free) {
      Object.assign(dot, { gone: true, heat: 1, ty: ROWS + 4, wait: 0 });
    }
    if (still) {
      dots.current = dots.current.filter((d) => !d.gone);
      for (const d of dots.current) {
        Object.assign(d, { x: d.tx, y: d.ty, heat: 0, size: 1, wait: 0 });
      }
    }
    dirty.current = true;
  }, [text, cols]);

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: prototype
  useFrame(wrap, (dt) => {
    const el = canvas.current;
    const box = wrap.current;
    const ctx = el?.getContext("2d");
    if (!(el && box && ctx)) {
      return;
    }
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = box.clientWidth;
    const pitch = w / cols;
    const pad = pitch * 1.5;
    const h = pitch * ROWS + pad * 2;
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      el.style.height = `${h}px`;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const ink = getComputedStyle(box).color;
    const at = (x: number, y: number): [number, number] => [
      (x + 0.5) * pitch,
      pad + (y + 0.5) * pitch,
    ];
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.1;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < cols; c++) {
        const [px, py] = at(c, r);
        ctx.beginPath();
        ctx.arc(px, py, pitch * 0.17, 0, 7);
        ctx.fill();
      }
    }
    for (const d of dots.current) {
      if (d.wait > 0) {
        d.wait -= dt;
      } else {
        // Two half steps keep the spring stable at low frame rates.
        for (let s = 0; s < 2; s++) {
          const t = dt / 2;
          d.vx += ((d.tx - d.x) * 78 - d.vx * 12.5) * t;
          d.vy += ((d.ty - d.y) * 78 - d.vy * 12.5) * t;
          d.x += d.vx * t;
          d.y += d.vy * t;
        }
      }
      const speed = Math.hypot(d.vx, d.vy);
      const away = Math.hypot(d.tx - d.x, d.ty - d.y);
      if (away < 0.12 && speed < 2) {
        d.heat = Math.max(0, d.heat - dt * 2.2);
      }
      d.size += ((d.gone ? 0 : 1) - d.size) * Math.min(1, dt * 9);
      const [px, py] = at(d.x, d.y);
      const r = pitch * 0.45 * d.size * (1 - Math.min(0.35, speed * 0.02));
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0, r), 0, 7);
      ctx.globalAlpha = d.gone ? d.size : 1;
      ctx.fillStyle = ink;
      ctx.fill();
      if (d.heat > 0) {
        ctx.globalAlpha *= d.heat;
        ctx.fillStyle = travel;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    dots.current = dots.current.filter((d) => !(d.gone && d.size < 0.04));
  });

  return (
    <div className="w-full" ref={wrap}>
      <span className="sr-only">{text}</span>
      <div aria-hidden="true">
        <canvas className="block w-full" ref={canvas} />
      </div>
    </div>
  );
}

export default function DotTickerDemo() {
  const [value, setValue] = useState(1284);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched) {
      return;
    }
    const timer = setInterval(
      () => setValue((v) => v + Math.round((Math.random() - 0.35) * 24)),
      2200
    );
    return () => clearInterval(timer);
  }, [touched]);

  const bump = (n: number) => {
    setTouched(true);
    setValue((v) => Math.max(0, v + n));
  };

  return (
    <div className="w-full max-w-[520px] px-3 text-zinc-900 dark:text-white">
      <DotTicker value={value} />
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-[14px] text-zinc-500 dark:text-zinc-400">
          people reading right now
        </p>
        <div className="flex gap-1.5">
          <Pill
            aria-label="37 leave"
            className="w-9 px-0"
            onClick={() => bump(-37)}
          >
            <Minus className="size-4" />
          </Pill>
          <Pill
            aria-label="112 join"
            className="w-9 px-0"
            onClick={() => bump(112)}
          >
            <Plus className="size-4" />
          </Pill>
        </div>
      </div>
    </div>
  );
}

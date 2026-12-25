"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, comma, MUTED, seeded, sum, useWidth } from "./kit";
import {
  type FlowLink,
  type FlowNode,
  layout,
  type PlacedLink,
  ribbon,
} from "./sankey";

const H = 372;
const BAR = 8;
const NODES: FlowNode[] = [
  { id: "ai", name: "AI assistants", column: 0, color: "var(--s1)" },
  { id: "search", name: "Search", column: 0, color: "var(--s2)" },
  { id: "social", name: "Social", column: 0, color: "var(--s3)" },
  { id: "docs", name: "Docs", column: 1, color: "var(--node)" },
  { id: "pricing", name: "Pricing", column: 1, color: "var(--node)" },
  { id: "home", name: "Home", column: 1, color: "var(--node)" },
  { id: "signup", name: "Signed up", column: 2, color: "var(--node)" },
  { id: "read", name: "Read on", column: 2, color: "var(--node)" },
  { id: "left", name: "Left", column: 2, color: "var(--node)" },
];
const SOURCES = ["ai", "search", "social"];
// Visitors in the last half hour.
const LINKS: FlowLink[] = [
  { from: "ai", to: "docs", value: 168 },
  { from: "ai", to: "pricing", value: 74 },
  { from: "search", to: "docs", value: 82 },
  { from: "search", to: "home", value: 116 },
  { from: "social", to: "home", value: 88 },
  { from: "social", to: "pricing", value: 26 },
  { from: "docs", to: "signup", value: 64 },
  { from: "docs", to: "read", value: 118 },
  { from: "docs", to: "left", value: 68 },
  { from: "home", to: "signup", value: 24 },
  { from: "home", to: "read", value: 74 },
  { from: "home", to: "left", value: 106 },
  { from: "pricing", to: "signup", value: 46 },
  { from: "pricing", to: "left", value: 54 },
];
const TOTAL = sum(LINKS.slice(0, 6).map((l) => l.value));
const DOTS = 760;

interface Dot {
  source: number;
  leg: number;
  link: number;
  t: number;
  speed: number;
  lane: number;
  size: number;
}

/** Every dot is a visitor, moving from where they came to what they did. */
export default function SankeyLive() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [only, setOnly] = useState<number | null>(null);
  const focus = useRef<number | null>(null);
  focus.current = only;
  const small = width < 460;

  const { nodes, links } = useMemo(
    () =>
      layout(NODES, LINKS, {
        left: 0,
        right: width - (small ? 72 : 88),
        top: 26,
        height: H - 34,
        gap: 40,
        bar: BAR,
      }),
    [width, small]
  );

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!(el && ctx)) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = width * dpr;
    el.height = H * dpr;
    const random = seeded(7);
    const pick = (from: string) => {
      const options = links.filter((l) => l.from === from);
      let at = random() * sum(options.map((l) => l.value));
      for (const l of options) {
        at -= l.value;
        if (at <= 0) {
          return links.indexOf(l);
        }
      }
      return links.indexOf(options[0]);
    };
    const share = SOURCES.map((s) =>
      sum(links.filter((l) => l.from === s).map((l) => l.value))
    );
    const spawn = (dot: Partial<Dot> = {}): Dot => {
      let at = random() * TOTAL;
      const source = share.findIndex((v) => {
        at -= v;
        return at <= 0;
      });
      return {
        source,
        leg: 0,
        link: pick(SOURCES[source]),
        t: 0,
        speed: 0.16 + random() * 0.1,
        lane: 0.04 + random() * 0.92,
        size: 1 + random() * 0.7,
        ...dot,
      };
    };
    // Start mid-stream: half the dots are already on their second leg.
    const dots = Array.from({ length: DOTS }, (_, i) => {
      const dot = spawn({ t: random() });
      if (i % 2) {
        dot.leg = 1;
        dot.link = pick(links[dot.link].to);
      }
      return dot;
    });

    let colors: string[] = [];
    const paint = () => {
      const style = getComputedStyle(el);
      colors = ["--s1", "--s2", "--s3"].map((v) =>
        style.getPropertyValue(v).trim()
      );
    };
    const place = (l: PlacedLink, t: number, lane: number) => {
      const u = 1 - t;
      const m = (l.x0 + l.x1) / 2;
      const x =
        u * u * u * l.x0 +
        3 * u * u * t * m +
        3 * u * t * t * m +
        t * t * t * l.x1;
      const y =
        (u * u * u + 3 * u * u * t) * l.y0 + (3 * u * t * t + t * t * t) * l.y1;
      return [x, y + lane * l.h];
    };
    let frame = 0;
    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (frame % 30 === 0) {
        paint();
      }
      frame += 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, H);
      dots.forEach((dot, i) => {
        dot.t += dot.speed * dt;
        if (dot.t >= 1) {
          if (dot.leg === 0) {
            dot.link = pick(links[dot.link].to);
            dot.leg = 1;
            dot.t = 0;
          } else {
            dots[i] = spawn();
          }
        }
        const d = dots[i];
        const [x, y] = place(links[d.link], d.t, d.lane);
        const f = focus.current;
        ctx.globalAlpha = f === null || f === d.source ? 0.95 : 0.1;
        ctx.fillStyle = colors[d.source];
        ctx.beginPath();
        ctx.arc(x, y, d.size, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!still) {
        raf = requestAnimationFrame(draw);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (entry.isIntersecting) {
        raf = requestAnimationFrame(draw);
      }
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [links, width]);

  // What the picked source did, split the way its pages split.
  const flow = useMemo(() => {
    const reach = new Map<string, number>();
    for (const l of LINKS) {
      const first = SOURCES.includes(l.from);
      if (first && (only === null || l.from === SOURCES[only])) {
        reach.set(l.to, (reach.get(l.to) ?? 0) + l.value);
        reach.set(l.from, (reach.get(l.from) ?? 0) + l.value);
      }
    }
    for (const page of ["docs", "home", "pricing"]) {
      const all = sum(LINKS.filter((l) => l.from === page).map((l) => l.value));
      for (const l of LINKS.filter((k) => k.from === page)) {
        reach.set(
          l.to,
          (reach.get(l.to) ?? 0) + ((reach.get(page) ?? 0) * l.value) / all
        );
      }
    }
    return reach;
  }, [only]);
  const visitors = sum(SOURCES.map((s) => flow.get(s) ?? 0));
  const rate = ((flow.get("signup") ?? 0) / visitors) * 100;

  return (
    <div
      className={cn(
        CARD,
        "[--node:#27272a] [--s1:#f0592a] [--s2:#2f6fed] [--s3:#c43fb0] dark:[--node:#d4d4d8] dark:[--s1:#ff7a4a] dark:[--s2:#6b9dff] dark:[--s3:#ec74da]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm", MUTED)}>
            {only === null ? "Visitors" : `From ${NODES[only].name}`}, last 30
            min
          </p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {comma(visitors)}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("text-sm", MUTED)}>Sign up</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {rate.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="relative mt-4" ref={ref} style={{ height: H }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0"
          height={H}
          width={width}
        >
          {links.map((l) => (
            <path
              className="fill-zinc-500/[0.09] dark:fill-zinc-400/[0.11]"
              d={ribbon(l.x0, l.y0, l.x1, l.y1, l.h)}
              key={`${l.from}${l.to}`}
            />
          ))}
        </svg>
        <div aria-hidden className="absolute inset-0">
          <canvas
            className="absolute inset-0"
            ref={canvas}
            style={{ width, height: H }}
          />
        </div>
        {nodes.map((n, i) => {
          const end = n.column === 2;
          const count = flow.get(n.id) ?? 0;
          return (
            <div key={n.id}>
              <span
                aria-hidden
                className="absolute rounded-full transition-opacity duration-200"
                style={{
                  left: n.x,
                  top: n.y,
                  width: BAR,
                  height: n.h,
                  background: n.color,
                  opacity:
                    n.column === 0 && only !== null && only !== i ? 0.25 : 1,
                }}
              />
              {n.column === 0 ? (
                <button
                  aria-pressed={only === i}
                  className={cn(
                    "absolute whitespace-nowrap rounded-md text-left text-xs leading-5 outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-zinc-400",
                    only !== null && only !== i && "opacity-40"
                  )}
                  onClick={() => setOnly((o) => (o === i ? null : i))}
                  style={{
                    left: n.x,
                    top: n.y - 24,
                    height: n.h + 26,
                    minWidth: 80,
                  }}
                  type="button"
                >
                  <span className="absolute top-0.5 left-0">
                    {n.name}
                    {!small && (
                      <span className="ml-1.5 font-medium tabular-nums">
                        {comma(n.value)}
                      </span>
                    )}
                  </span>
                </button>
              ) : (
                <p
                  className={cn(
                    "pointer-events-none absolute whitespace-nowrap text-xs",
                    end ? "-translate-y-1/2" : "leading-5"
                  )}
                  style={
                    end
                      ? { top: n.y + n.h / 2, left: n.x + BAR + 9 }
                      : { top: n.y - 22, left: n.x }
                  }
                >
                  {end && (
                    <span className="block font-medium text-[13px] tabular-nums leading-4">
                      {comma(count)}
                    </span>
                  )}
                  <span className={MUTED}>{n.name}</span>
                  {!end && (
                    <span className="ml-1.5 font-medium tabular-nums">
                      {comma(count)}
                    </span>
                  )}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

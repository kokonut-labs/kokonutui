"use client";

/**
 * @author: @dorianbaffier
 * @description: Shadow Text
 * @version: 1.1.0
 * @date: 2026-10-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type ElementType,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/utils";

export interface ShadowTextProps extends Omit<ComponentProps<"p">, "children"> {
  children: string;
  as?: ElementType;
  /**
   * Light the letters like a sundial: the sun rises on the left at 6am,
   * stands high at noon and sets on the right at 8pm, by the reader's clock.
   * Off by default: the sun goes down once and stays low, for long shadows.
   */
  clock?: boolean;
  /** Let the pointer take over as the light while it's near the text. */
  interactive?: boolean;
  /** The longest a shadow gets, in em. */
  reach?: number;
  className?: string;
}

// How close the pointer has to come (px around the text) to take the light.
const NEAR = 160;
// Each frame the shadows close this much of the gap to where they should be.
const EASE = 0.14;
// The first sunset: how long it takes, in ms.
const SUNSET_MS = 1800;
const MAX_STEPS = 56;

interface Sun {
  /** Across the sky, 0 is far left and 1 far right. */
  x: number;
  /** 0 on the horizon, 1 straight overhead. */
  height: number;
  /** How strong the light is: full sun, or a little moonlight. */
  strength: number;
}

/** Low on the right, a little before it sets. */
const EVENING: Sun = { x: 0.92, height: 0.14, strength: 1 };
const NOON: Sun = { x: 0.5, height: 1, strength: 1 };

function sunAt(date: Date): Sun {
  const hours = date.getHours() + date.getMinutes() / 60;
  const t = (hours - 6) / 14;
  if (t < 0 || t > 1) {
    // Night: a faint, high moon.
    return { x: 0.5, height: 0.7, strength: 0.35 };
  }
  return { x: t, height: Math.sin(Math.PI * t), strength: 1 };
}

/** The sun on its way down: 0 is noon, 1 is evening. */
function setting(t: number): Sun {
  const k = 1 - (1 - t) ** 3;
  return {
    x: NOON.x + (EVENING.x - NOON.x) * k,
    height: NOON.height + (EVENING.height - NOON.height) * k,
    strength: 1,
  };
}

/** A long, soft shadow as one stack of text shadows. */
function cast(dx: number, dy: number, strength: number) {
  const length = Math.hypot(dx, dy);
  if (length < 0.5 || strength < 0.01) {
    return "none";
  }
  // Enough copies that they blur into one shadow instead of a comb.
  const steps = Math.round(Math.min(MAX_STEPS, Math.max(6, length / 2.5)));
  const spacing = length / steps;
  const parts: string[] = [];
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    // Sharp where the letter meets its shadow, softer the farther it falls.
    const blur = Math.max(spacing * 1.15, 0.3 + f * length * 0.08);
    const alpha = strength * (2.9 / steps) * (1 - f) ** 1.1;
    parts.push(
      `${(dx * f).toFixed(1)}px ${(dy * f).toFixed(1)}px ${blur.toFixed(1)}px rgb(var(--shadow) / calc(var(--shadow-strength) * ${alpha.toFixed(3)}))`
    );
  }
  return parts.join(",");
}

export function ShadowText({
  children,
  as: Tag = "p",
  clock = false,
  interactive = true,
  reach = 1.5,
  className,
  ref,
  ...props
}: ShadowTextProps) {
  const rootRef = useRef<HTMLParagraphElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLParagraphElement, []);
  const words = children.split(" ");

  // biome-ignore lint/correctness/useExhaustiveDependencies: children renders the letter spans the effect reads
  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const letters = [
      ...(root.children[1]?.querySelectorAll<HTMLElement>("[data-letter]") ??
        []),
    ];
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    // Where each letter stands, and the shadow it casts now and should cast.
    let centers: { x: number; y: number }[] = [];
    let size = 16;
    const now = letters.map(() => ({ x: 0, y: 0, s: 0 }));
    const goal = letters.map(() => ({ x: 0, y: 0, s: 0 }));
    let pointer: { x: number; y: number } | null = null;
    let raf = 0;
    // The sunset plays once, when the text is first seen.
    let sunset = clock || reduceMotion ? 1 : 0;
    let seen = false;
    let last = 0;

    const measure = () => {
      const box = root.getBoundingClientRect();
      size = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
      centers = letters.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: r.left - box.left + r.width / 2,
          y: r.top - box.top + r.height * 0.6,
        };
      });
    };

    const aim = () => {
      const box = root.getBoundingClientRect();
      const longest = reach * size;
      const sun = clock ? sunAt(new Date()) : setting(sunset);
      for (let i = 0; i < letters.length; i++) {
        const c = centers[i];
        if (!c) {
          continue;
        }
        if (pointer) {
          // A lamp in your hand: the farther away, the longer the shadow.
          const dx = c.x - pointer.x;
          const dy = c.y - pointer.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const len = Math.min(longest, d * 0.22);
          goal[i] = { x: (dx / d) * len, y: (dy / d) * len, s: 1 };
        } else {
          // The sun is far away, so the shadows run almost side by side; a
          // low sun throws long ones, across more than down.
          const lean = (c.x / Math.max(box.width, 1) - 0.5) * 0.3;
          const dx = (0.5 - sun.x) * 2.2 + lean;
          const dy = 0.35 + sun.height * 0.75;
          const d = Math.hypot(dx, dy);
          const len = longest * (0.16 + (1 - sun.height) * 0.84);
          goal[i] = { x: (dx / d) * len, y: (dy / d) * len, s: sun.strength };
        }
      }
    };

    const paint = () => {
      for (let i = 0; i < letters.length; i++) {
        letters[i].style.textShadow = cast(now[i].x, now[i].y, now[i].s);
      }
    };

    const frame = (time: number) => {
      raf = 0;
      let moving = false;
      if (sunset < 1) {
        const dt = last ? Math.min(time - last, 50) : 16;
        last = time;
        sunset = Math.min(1, sunset + dt / SUNSET_MS);
        aim();
        moving = true;
      }
      for (let i = 0; i < letters.length; i++) {
        const a = now[i];
        const b = goal[i];
        a.x += (b.x - a.x) * EASE;
        a.y += (b.y - a.y) * EASE;
        a.s += (b.s - a.s) * EASE;
        if (
          Math.abs(b.x - a.x) > 0.05 ||
          Math.abs(b.y - a.y) > 0.05 ||
          Math.abs(b.s - a.s) > 0.002
        ) {
          moving = true;
        }
      }
      paint();
      if (moving) {
        raf = requestAnimationFrame(frame);
      }
    };

    const update = () => {
      aim();
      if (reduceMotion) {
        for (let i = 0; i < letters.length; i++) {
          now[i] = { ...goal[i] };
        }
        paint();
      } else if (seen && !raf) {
        raf = requestAnimationFrame(frame);
      }
    };

    measure();
    update();

    const resizeObserver = new ResizeObserver(() => {
      measure();
      update();
    });
    resizeObserver.observe(root);
    document.fonts?.ready.then(() => {
      measure();
      update();
    });
    const intersection = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          seen = true;
          intersection.disconnect();
          update();
        }
      },
      { threshold: 0.6 }
    );
    intersection.observe(root);
    // The sun moves on with the clock.
    const tick = window.setInterval(update, 30_000);

    const onMove = (event: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const near =
        x > -NEAR && y > -NEAR && x < box.width + NEAR && y < box.height + NEAR;
      if (near) {
        pointer = { x, y };
        update();
      } else if (pointer) {
        pointer = null;
        update();
      }
    };
    const onLeave = () => {
      if (pointer) {
        pointer = null;
        update();
      }
    };
    if (interactive) {
      window.addEventListener("pointermove", onMove);
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(tick);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [children, clock, interactive, reach]);

  return (
    <Tag
      {...props}
      className={cn(
        "relative [--shadow-strength:1] [--shadow:24_24_27] dark:[--shadow-strength:1.7] dark:[--shadow:0_0_0]",
        className
      )}
      ref={rootRef}
    >
      <span className="sr-only">{children}</span>
      {/* The shadows lie on a layer of their own, so a letter's shadow can't
          fall on the face of the letter before it. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none text-transparent"
      >
        <Letters words={words} />
      </span>
      <span aria-hidden="true" className="relative">
        <Letters words={words} />
      </span>
    </Tag>
  );
}

function Letters({ words }: { words: string[] }) {
  return words.map((word, w) => (
    <span key={`${word}-${w.toString()}`}>
      <span className="inline-block whitespace-nowrap">
        {splitGraphemes(word).map((char, c) => (
          <span
            className="inline-block"
            data-letter=""
            key={`${char}-${c.toString()}`}
          >
            {char}
          </span>
        ))}
      </span>
      {w < words.length - 1 ? " " : null}
    </span>
  ));
}

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** Splits into user-perceived characters, so emoji and accents stay whole. */
function splitGraphemes(value: string): string[] {
  return segmenter
    ? Array.from(segmenter.segment(value), (s) => s.segment)
    : Array.from(value);
}

export default function ShadowTextDemo({
  className,
  ...props
}: Omit<ComponentProps<"div">, "children">) {
  return (
    <div
      {...props}
      className={cn(
        "relative flex min-h-[460px] w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-2xl bg-[#ffd9b8] px-6 py-16 text-center [--evening:122_52_38] dark:bg-[#4b2a4f] dark:[--evening:24_8_32]",
        className
      )}
    >
      <ShadowText
        as="h2"
        className="max-w-3xl text-balance font-semibold text-5xl text-[#3b130b] tracking-[-0.04em] [--shadow:var(--evening)] sm:text-7xl dark:text-[#ffe3cf] dark:[--shadow:var(--evening)]"
      >
        Golden hour, every day.
      </ShadowText>
      <p className="max-w-md text-balance text-[#6b3324] text-base leading-relaxed dark:text-[#e9c9d3]">
        Lumen tells you when the light is best for photos near you, down to the
        minute, and where to stand when it comes.
      </p>
      <a
        className="inline-flex h-10 items-center rounded-full bg-[#3b130b] px-5 font-medium text-sm text-white transition-colors duration-150 hover:bg-[#5a2114] dark:bg-[#ffe3cf] dark:text-[#3b1a35] dark:hover:bg-white"
        href="#get"
      >
        Get Lumen
      </a>
    </div>
  );
}

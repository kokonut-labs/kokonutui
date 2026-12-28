"use client";

/**
 * @author: @dorianbaffier
 * @description: Gradient Button
 * @version: 3.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * One deep colour with a light behind it. The light leans towards the pointer
 * from a distance and runs along the edge when it gets close.
 */

import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/utils";

export type GradientButtonVariant = "emerald" | "purple" | "orange";

export interface GradientButtonProps
  extends Omit<ComponentProps<"button">, "children"> {
  /** Button content. Takes precedence over `label`. */
  children?: ReactNode;
  /** Fallback text when no `children` are passed. */
  label?: string;
  /** Optional icon rendered before the text (e.g. a lucide-react icon). */
  icon?: ReactNode;
  /** Color theme. */
  variant?: GradientButtonVariant;
}

/** The deep colour, the light inside it, and the light on its edge. */
const COLORS: Record<
  GradientButtonVariant,
  { top: string; bottom: string; light: string; rim: string; ring: string }
> = {
  emerald: {
    top: "#0a6b4a",
    bottom: "#054230",
    light: "#1c9c6d",
    rim: "#8ff0c4",
    ring: "focus-visible:ring-emerald-600 dark:focus-visible:ring-emerald-400",
  },
  purple: {
    top: "#5b2bb5",
    bottom: "#371478",
    light: "#8a52ea",
    rim: "#d9c2ff",
    ring: "focus-visible:ring-purple-600 dark:focus-visible:ring-purple-400",
  },
  orange: {
    top: "#b23a0b",
    bottom: "#7c2206",
    light: "#d9560f",
    rim: "#ffc9a3",
    ring: "focus-visible:ring-orange-600 dark:focus-visible:ring-orange-400",
  },
};

/** How far from the button, in px, the light starts to notice the pointer. */
const REACH = 160;
/** Share of the remaining distance the light covers per 60 Hz frame. */
const FOLLOW = 0.16;
/** Where the light rests: just above the middle of the top edge. */
const REST = { x: 0.5, y: -0.1, near: 0 };

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Moves the light by writing CSS variables, so nothing re-renders. */
function usePointerLight(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const at = { ...REST };
    const to = { ...REST };
    let frame = 0;
    let last = 0;

    const draw = () => {
      el.style.setProperty("--light-x", `${(at.x * 100).toFixed(2)}%`);
      el.style.setProperty("--light-y", `${(at.y * 100).toFixed(2)}%`);
      el.style.setProperty("--light-near", at.near.toFixed(3));
    };
    const tick = (now: number) => {
      const step = 1 - (1 - FOLLOW) ** (Math.min(now - last, 50) / 16.7);
      last = now;
      at.x += (to.x - at.x) * step;
      at.y += (to.y - at.y) * step;
      at.near += (to.near - at.near) * step;
      const done =
        Math.abs(to.x - at.x) +
          Math.abs(to.y - at.y) +
          Math.abs(to.near - at.near) <
        0.002;
      if (done) {
        Object.assign(at, to);
      }
      draw();
      frame = done ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const rest = () => {
      Object.assign(to, REST);
      wake();
    };
    const onMove = (event: PointerEvent) => {
      if (still.matches) {
        return;
      }
      const box = el.getBoundingClientRect();
      const dx = Math.max(box.left - event.clientX, event.clientX - box.right);
      const dy = Math.max(box.top - event.clientY, event.clientY - box.bottom);
      const away = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
      if (away > REACH) {
        if (to.near !== 0) {
          rest();
        }
        return;
      }
      to.x = clamp((event.clientX - box.left) / box.width, -0.05, 1.05);
      to.y = clamp((event.clientY - box.top) / box.height, -0.2, 1.2);
      to.near = 1 - away / REACH;
      wake();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", rest);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", rest);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

const LAYER = "pointer-events-none absolute rounded-[inherit]";

export default function GradientButton({
  children,
  label = "Get started",
  icon,
  className,
  variant = "emerald",
  style,
  ref,
  ...props
}: GradientButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => buttonRef.current as HTMLButtonElement, []);
  usePointerLight(buttonRef);
  const { top, bottom, light, rim, ring } = COLORS[variant];

  return (
    <button
      type="button"
      {...props}
      className={cn(
        "relative isolate inline-flex h-12 select-none items-center justify-center rounded-2xl px-6 font-semibold text-[15px] text-white outline-none",
        "shadow-[0_1px_2px_rgb(0_0_0/0.2),0_8px_20px_-10px_rgb(0_0_0/0.45)]",
        "transition-[filter] duration-150 ease-out active:brightness-90 disabled:pointer-events-none disabled:opacity-50",
        "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950",
        ring,
        className
      )}
      ref={buttonRef}
      style={
        {
          "--light-x": `${REST.x * 100}%`,
          "--light-y": `${REST.y * 100}%`,
          "--light-near": REST.near,
          backgroundImage: `linear-gradient(${top}, ${bottom})`,
          ...style,
        } as CSSProperties
      }
    >
      <span
        aria-hidden="true"
        className={cn(LAYER, "inset-0 -z-10")}
        style={{
          backgroundImage: `radial-gradient(110px 70px at var(--light-x) var(--light-y), ${light}, transparent)`,
          opacity: "calc(0.55 + var(--light-near) * 0.45)",
        }}
      />
      {/* The edge: a faint line all round, bright where the light is. */}
      <span
        aria-hidden="true"
        className={cn(LAYER, "inset-0 p-px")}
        style={{
          backgroundImage: `radial-gradient(90px 60px at var(--light-x) var(--light-y), ${rim}, transparent), linear-gradient(rgb(255 255 255 / 0.22), rgb(255 255 255 / 0.06))`,
          mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
          opacity: "calc(0.7 + var(--light-near) * 0.3)",
        }}
      />
      <span className="inline-flex items-center gap-2">
        {icon ? (
          <span aria-hidden="true" className="flex shrink-0 items-center">
            {icon}
          </span>
        ) : null}
        {children ?? label}
      </span>
    </button>
  );
}

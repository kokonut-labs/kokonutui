"use client";

/**
 * @author: @dorianbaffier
 * @description: Particle Button
 * @version: 3.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * A status button for async actions. Return a promise from `onClick`: coloured
 * dots are drawn into the button while it works, and all come back out when it
 * succeeds. An error shakes it instead. The width follows every label.
 */

import type { VariantProps } from "class-variance-authority";
import { AlertCircle } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationControls,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ParticleButtonStatus = "idle" | "pending" | "success" | "error";

export interface ParticleButtonProps
  extends Omit<
      ComponentProps<"button">,
      // Motion owns the drag and animation handlers on a motion.button.
      | "onClick"
      | "children"
      | "onDrag"
      | "onDragStart"
      | "onDragEnd"
      | "onAnimationStart"
    >,
    VariantProps<typeof buttonVariants> {
  children?: ReactNode;
  /**
   * Return a promise to show the pending state until it settles. A rejected
   * promise shows the error state. A plain click goes straight to success.
   */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
  /** Called when the action succeeds, alongside the burst. */
  onSuccess?: () => void;
  /** Called with the rejection reason when the action fails. */
  onError?: (error: unknown) => void;
  /** Controlled status. Without it the button tracks `onClick` itself. */
  status?: ParticleButtonStatus;
  /** How long (ms) the success state shows before going back to idle. */
  successDuration?: number;
  /** How long (ms) the error state shows. Longer than success, so it can be read. */
  errorDuration?: number;
  pendingLabel?: ReactNode;
  successLabel?: ReactNode;
  errorLabel?: ReactNode;
  /** Icon rendered after the idle label. */
  icon?: ReactNode;
  /** Dots gather while pending and burst out on success. */
  particles?: boolean;
  /** Colours of the particles. */
  particleColors?: readonly string[];
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LABEL_TRANSITION = { duration: 0.2, ease: EASE_OUT };
const WIDTH_TRANSITION = { type: "spring", duration: 0.35, bounce: 0 } as const;
const SHAKE = { x: [0, -5, 5, -3, 3, 0] };
// --- Particles -------------------------------------------------------------

const COLORS = ["#f4511e", "#e11d74", "#7c3aed", "#0284c7", "#059669"];
/** Room around the button the canvas can draw into, in px. */
const BLEED = 150;

/** While pending: dots spiral in and are swallowed by the button. */
const GATHER_EVERY = 38; // ms
const GATHER_TIME = 720; // ms
/** On success: everything it swallowed comes back out. */
const BURST_COUNT = 64;
const BURST_TIME = 1300; // ms
const GRAVITY = 0.001_15; // px per ms²
const DRAG = 0.0034; // share of the speed lost per ms

type Shape = "dot" | "bar" | "ring";
const SHAPES: Shape[] = ["dot", "bar", "dot", "ring", "bar"];

interface Particle {
  color: string;
  shape: Shape;
  size: number;
  born: number;
  // Gathering: where it starts, and where on the edge it goes in.
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  bend: number;
  // Bursting.
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
}

const pick = <T,>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)] as T;

/** The point of the button's edge that faces away from its centre at `angle`. */
function edgePoint(angle: number, w: number, h: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = Math.min(
    w / 2 / Math.max(Math.abs(c), 0.001),
    h / 2 / Math.max(Math.abs(s), 0.001)
  );
  return { x: w / 2 + c * k, y: h / 2 + s * k };
}

function gatherParticle(
  now: number,
  w: number,
  h: number,
  colors: readonly string[]
): Particle {
  const angle = Math.random() * Math.PI * 2;
  const reach = 46 + Math.random() * 40;
  const edge = edgePoint(angle, w, h);
  return {
    color: pick(colors),
    shape: "dot",
    size: 4 + Math.random() * 4,
    born: now,
    fromX: edge.x + Math.cos(angle) * reach,
    fromY: edge.y + Math.sin(angle) * reach,
    toX: edge.x - Math.cos(angle) * 8,
    toY: edge.y - Math.sin(angle) * 8,
    bend: (Math.random() - 0.5) * 46,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
  };
}

function burstParticle(
  i: number,
  now: number,
  w: number,
  h: number,
  colors: readonly string[]
): Particle {
  // Evenly round the button, so it opens like a flower, a little stronger up.
  const angle = ((i + Math.random()) / BURST_COUNT) * Math.PI * 2;
  const edge = edgePoint(angle, w, h);
  const speed = 0.16 + Math.random() * 0.34;
  return {
    color: colors[i % colors.length] ?? "currentColor",
    shape: SHAPES[i % SHAPES.length] ?? "dot",
    size: 5 + Math.random() * 6,
    born: now,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    bend: 0,
    x: edge.x,
    y: edge.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 0.12,
    angle: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.016,
  };
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  { shape, color }: Particle,
  size: number
) {
  if (shape === "bar") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-size * 0.8, -size * 0.28, size * 1.6, size * 0.56, size);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  if (shape === "ring") {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.24);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** Draws one dot on its way in; false once the button has swallowed it. */
function drawGathering(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  now: number
) {
  const t = (now - p.born) / GATHER_TIME;
  if (t >= 1) {
    return false;
  }
  const pull = t * t * t;
  const curve = Math.sin(t * Math.PI) * p.bend;
  const dx = p.toX - p.fromX;
  const dy = p.toY - p.fromY;
  const length = Math.hypot(dx, dy) || 1;
  ctx.save();
  ctx.translate(
    p.fromX + dx * pull - (dy / length) * curve,
    p.fromY + dy * pull + (dx / length) * curve
  );
  ctx.globalAlpha = Math.min(1, t * 4);
  drawShape(ctx, p, p.size * Math.min(1, t * 4));
  ctx.restore();
  return true;
}

/** Moves and draws one piece of the burst; false once it has gone. */
function drawBursting(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  now: number,
  dt: number
) {
  const t = (now - p.born) / BURST_TIME;
  if (t >= 1) {
    return false;
  }
  p.vx *= 1 - DRAG * dt;
  p.vy = p.vy * (1 - DRAG * dt) + GRAVITY * dt * 0.6;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.angle += p.spin * dt;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Pops out at full size and shrinks at the end instead of fading to grey.
  drawShape(ctx, p, p.size * Math.min(1, (1 - t) * 2.4));
  ctx.restore();
  return true;
}

/** One canvas behind the button: dots go in while pending, burst on success. */
function Particles({
  gathering,
  burst,
  colors,
}: {
  gathering: boolean;
  /** Changes for every burst; 0 before the first. */
  burst: number;
  colors: readonly string[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    gather: [] as Particle[],
    burst: [] as Particle[],
    on: false,
    nextDot: 0,
    frame: 0,
    last: 0,
  });
  const colorsRef = useRef(colors);
  colorsRef.current = colors;

  const wake = useCallback(() => {
    const s = state.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const box = canvas?.parentElement;
    if (!(canvas && ctx && box) || s.frame) {
      return;
    }
    const tick = (now: number) => {
      const dt = Math.min(now - s.last, 32);
      s.last = now;
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      const dpr = window.devicePixelRatio || 1;
      // Never past the sides of the page, where it would add a scrollbar. The
      // button changes width with its label, and the canvas with it.
      const at = box.getBoundingClientRect();
      const pageWidth = document.documentElement.clientWidth;
      const left = Math.max(0, Math.min(BLEED, at.left));
      const right = Math.max(0, Math.min(BLEED, pageWidth - at.right));
      const cssW = Math.floor(left + w + right);
      const cssH = h + BLEED * 2;
      if (canvas.width !== Math.round(cssW * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
      }
      canvas.style.left = `${-left}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.translate(left, BLEED);
      if (s.on && now >= s.nextDot) {
        s.gather.push(gatherParticle(now, w, h, colorsRef.current));
        s.nextDot = now + GATHER_EVERY;
      }
      s.gather = s.gather.filter((p) => drawGathering(ctx, p, now));
      s.burst = s.burst.filter((p) => drawBursting(ctx, p, now, dt));
      const alive = s.on || s.gather.length > 0 || s.burst.length > 0;
      s.frame = alive ? requestAnimationFrame(tick) : 0;
      canvas.style.display = alive ? "block" : "none";
    };
    s.last = performance.now();
    s.frame = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    state.current.on = gathering;
    if (gathering) {
      wake();
    }
  }, [gathering, wake]);

  useEffect(() => {
    const box = canvasRef.current?.parentElement;
    if (!(burst && box)) {
      return;
    }
    const s = state.current;
    const now = performance.now();
    s.gather = [];
    s.burst.push(
      ...Array.from({ length: BURST_COUNT }, (_, i) =>
        burstParticle(
          i,
          now,
          box.offsetWidth,
          box.offsetHeight,
          colorsRef.current
        )
      )
    );
    wake();
  }, [burst, wake]);

  useEffect(() => {
    const s = state.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      <canvas
        className="absolute hidden max-w-none"
        ref={canvasRef}
        style={{ top: -BLEED }}
      />
    </span>
  );
}

// --- Icons -----------------------------------------------------------------

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      className="animate-spin [animation-duration:700ms]"
      fill="none"
      viewBox="0 0 16 16"
    >
      <circle
        cx="8"
        cy="8"
        opacity="0.25"
        r="6"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function Check() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 16 16">
      <motion.path
        animate={{ pathLength: 1 }}
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        initial={{ pathLength: 0 }}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        transition={{ duration: 0.3, delay: 0.08, ease: EASE_OUT }}
      />
    </svg>
  );
}

// --- Button ----------------------------------------------------------------

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as PromiseLike<unknown>).then === "function"
  );
}

export default function ParticleButton({
  children = "Save changes",
  onClick,
  onSuccess,
  onError,
  status: controlledStatus,
  successDuration = 1600,
  errorDuration = 3200,
  pendingLabel = "Saving",
  successLabel = "Saved",
  errorLabel = "Try again",
  icon,
  particles = true,
  particleColors = COLORS,
  variant,
  size,
  className,
  disabled,
  ref,
  ...props
}: ParticleButtonProps) {
  const [internalStatus, setInternalStatus] =
    useState<ParticleButtonStatus>("idle");
  const status = controlledStatus ?? internalStatus;
  const [burst, setBurst] = useState(0);
  const [width, setWidth] = useState<number | undefined>();

  const buttonRef = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => buttonRef.current as HTMLButtonElement, []);
  const contentRef = useRef<HTMLSpanElement>(null);
  const resetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runRef = useRef(0);
  const previousStatusRef = useRef(status);
  const shake = useAnimationControls();
  const shouldReduceMotion = useReducedMotion();

  useEffect(
    () => () => {
      if (resetRef.current) {
        clearTimeout(resetRef.current);
      }
    },
    []
  );

  // The button's width follows its content. The entering label is measured
  // on every change and the outer width springs to it, so it never jumps.
  // The leaving label is skipped: it floats out on top, out of the flow.
  useLayoutEffect(() => {
    const button = buttonRef.current;
    const content = contentRef.current;
    if (!(button && content)) {
      return;
    }
    const measure = () => {
      const labels = content.querySelectorAll<HTMLElement>(
        `[data-label="${status}"]`
      );
      const label = labels.item(labels.length - 1);
      if (!label) {
        return;
      }
      const style = getComputedStyle(button);
      const chrome =
        Number.parseFloat(style.paddingLeft) +
        Number.parseFloat(style.paddingRight) +
        Number.parseFloat(style.borderLeftWidth) +
        Number.parseFloat(style.borderRightWidth);
      setWidth(Math.ceil(label.scrollWidth + chrome));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [status]);

  // Success fires the burst and error shakes, whether the status came from
  // `onClick` or from the `status` prop.
  useEffect(() => {
    const previous = previousStatusRef.current;
    previousStatusRef.current = status;
    if (previous === status) {
      return;
    }
    if (status === "success" && particles && !shouldReduceMotion) {
      setBurst((n) => n + 1);
    }
    if (status === "error" && !shouldReduceMotion) {
      shake.start(SHAKE, { duration: 0.32, ease: "easeOut" });
    }
  }, [status, particles, shouldReduceMotion, shake]);

  const settle = (next: "success" | "error") => {
    setInternalStatus(next);
    resetRef.current = setTimeout(
      () => {
        setInternalStatus("idle");
        resetRef.current = null;
      },
      next === "success" ? successDuration : errorDuration
    );
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (status === "pending") {
      return;
    }
    if (resetRef.current) {
      clearTimeout(resetRef.current);
      resetRef.current = null;
    }

    const result = onClick?.(event);
    if (event.defaultPrevented || controlledStatus !== undefined) {
      return;
    }

    if (!isPromiseLike(result)) {
      settle("success");
      onSuccess?.();
      return;
    }

    runRef.current += 1;
    const run = runRef.current;
    setInternalStatus("pending");
    Promise.resolve(result).then(
      () => {
        if (run === runRef.current) {
          settle("success");
          onSuccess?.();
        }
      },
      (error: unknown) => {
        if (run === runRef.current) {
          settle("error");
          onError?.(error);
        }
      }
    );
  };

  const label = (() => {
    switch (status) {
      case "pending":
        return (
          <>
            <Spinner />
            {pendingLabel}
          </>
        );
      case "success":
        return (
          <>
            <Check />
            {successLabel}
          </>
        );
      case "error":
        return (
          <>
            <AlertCircle aria-hidden="true" />
            {errorLabel}
          </>
        );
      default:
        return (
          <>
            {children}
            {icon}
          </>
        );
    }
  })();

  return (
    <MotionConfig reducedMotion="user">
      {/* Outside the button, so it isn't read twice as part of its name. */}
      <span aria-live="polite" className="sr-only">
        {status === "pending" && pendingLabel}
        {status === "success" && successLabel}
        {status === "error" && errorLabel}
      </span>
      <span className="relative inline-flex">
        {particles ? (
          <Particles
            burst={burst}
            colors={particleColors}
            gathering={status === "pending" && !shouldReduceMotion}
          />
        ) : null}
        <motion.button
          animate={width === undefined ? undefined : { width }}
          aria-busy={status === "pending" || undefined}
          aria-disabled={status === "pending" || undefined}
          className={cn(
            buttonVariants({ variant, size }),
            "group/status relative h-11 rounded-2xl px-5 font-semibold",
            "transition-[background-color,color,opacity] duration-200 ease-out",
            status === "error" &&
              "bg-red-600 text-white hover:bg-red-600/90 dark:bg-red-500 dark:text-white dark:hover:bg-red-500/90",
            className
          )}
          data-status={status}
          disabled={disabled}
          onClick={handleClick}
          ref={buttonRef}
          transition={shouldReduceMotion ? { duration: 0 } : WIDTH_TRANSITION}
          type="button"
          {...props}
        >
          {/* Clips the sliding labels to the button's box (the -my/py pair
            stretches it to full height) while the canvas can still overflow. */}
          <motion.span
            animate={shake}
            className="relative -my-2 flex items-center justify-center self-stretch overflow-hidden py-2"
            ref={contentRef}
          >
            {/* The entering label keeps its place in the flow (and so the
              measured width); the leaving one floats out on top of it. */}
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap"
                data-label={status}
                exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
                initial={{ opacity: 0, y: 8, filter: "blur(2px)" }}
                key={status}
                transition={LABEL_TRANSITION}
              >
                {label}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        </motion.button>
      </span>
    </MotionConfig>
  );
}

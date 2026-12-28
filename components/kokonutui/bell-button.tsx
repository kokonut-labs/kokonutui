"use client";

/**
 * @author: @dorianbaffier
 * @description: Bell Button
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * How much do you want to hear? All, highlights only, or off, each with its
 * own ring. Point at a choice to hear it with your eyes, pick it and the bell
 * in the button rings the same way.
 */

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown } from "lucide-react";
import {
  type ComponentProps,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type BellLevel = "all" | "highlights" | "off";

// The bell and its clapper are two pendulums on the same pivot. Nothing
// couples them but collisions: the swinging bell catches the clapper with
// its lip, flings it across, and it strikes the other side. Angles in deg,
// time in seconds.
const STEP = 1 / 240;
const BELL_STIFFNESS = 380;
const BELL_DAMPING = 5;
const CLAPPER_STIFFNESS = 150;
const CLAPPER_DAMPING = 4;
// How far the clapper can swing inside the bell before it hits the lip.
const LIP = 13;
const RESTITUTION = 0.45;
// Share of a hit that goes into the bell, which is much heavier.
const RECOIL = 0.18;
// Impacts harder than this ring out (deg/s, relative).
const STRIKE_SPEED = 260;
const REST = 0.05;
const PIVOT = { x: 12, y: 2.5 };
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** How hard each choice swings the bell, in deg/s. */
const KICK: Record<BellLevel, number> = {
  // Loud: it strikes both sides again and again.
  all: 780,
  // One clear ding.
  highlights: 330,
  // A dull shake, the clapper held still.
  off: 320,
};

const CHOICES: { value: BellLevel; label: string; detail: string }[] = [
  { value: "all", label: "All", detail: "Every new post" },
  { value: "highlights", label: "Highlights only", detail: "The big ones" },
  { value: "off", label: "Off", detail: "No alerts" },
];

function haptic(ms: number) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(ms);
  }
}

/** A number whose digits roll to their new value, like a counter. */
function RollingNumber({ value }: { value: number }) {
  const text = value.toLocaleString("en-US");
  return (
    <span aria-hidden="true" className="inline-flex tabular-nums">
      {text.split("").map((char, i) => {
        // Keyed from the right, so the ones stay the ones when a digit is added.
        const key = text.length - i;
        if (char < "0" || char > "9") {
          return <span key={key}>{char}</span>;
        }
        const digit = Number(char);
        return (
          <span className="relative inline-block h-5 overflow-hidden" key={key}>
            <span
              className="flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
              style={{ transform: `translateY(${-digit * 10}%)` }}
            >
              {"0123456789".split("").map((d) => (
                <span className="h-5 leading-5" key={d}>
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

interface BellHandle {
  ring: () => void;
}

/** A bell that hangs, swings and is struck by its clapper. */
function Bell({
  level,
  className,
  ref,
}: {
  level: BellLevel;
  className?: string;
  ref?: Ref<BellHandle>;
}) {
  const off = level === "off";
  const bellRef = useRef<SVGGElement>(null);
  const clapperRef = useRef<SVGPathElement>(null);
  const leftWaveRef = useRef<SVGPathElement>(null);
  const rightWaveRef = useRef<SVGPathElement>(null);

  const sim = useRef({
    bell: 0,
    bellSpeed: 0,
    clapper: 0,
    clapperSpeed: 0,
    // Muffled: the clapper is held against the bell and can't strike.
    muffled: off,
    raf: 0,
    last: 0,
    carry: 0,
    reduceMotion: false,
  });

  const draw = useCallback(() => {
    const s = sim.current;
    bellRef.current?.setAttribute(
      "transform",
      `rotate(${s.bell.toFixed(2)} ${PIVOT.x} ${PIVOT.y})`
    );
    clapperRef.current?.setAttribute(
      "transform",
      `rotate(${s.clapper.toFixed(2)} ${PIVOT.x} ${PIVOT.y})`
    );
  }, []);

  // Two short arcs flare out on the side that was struck.
  const flare = useCallback((side: 1 | -1, strength: number) => {
    const wave = side > 0 ? rightWaveRef.current : leftWaveRef.current;
    if (!wave?.animate) {
      return;
    }
    const peak = Math.min(1, 0.45 + strength * 0.55);
    wave.animate(
      [
        { opacity: peak, transform: "translateX(0px)" },
        { opacity: 0, transform: `translateX(${side * 3}px)` },
      ],
      { duration: 420, easing: EASE_OUT }
    );
  }, []);

  // Advances both pendulums one step and resolves a clapper hit.
  const step = useCallback(() => {
    const s = sim.current;
    s.bellSpeed +=
      (-s.bell * BELL_STIFFNESS - s.bellSpeed * BELL_DAMPING) * STEP;
    s.bell += s.bellSpeed * STEP;
    if (s.muffled) {
      s.clapper = s.bell;
      s.clapperSpeed = s.bellSpeed;
      return;
    }
    s.clapperSpeed +=
      (-s.clapper * CLAPPER_STIFFNESS - s.clapperSpeed * CLAPPER_DAMPING) *
      STEP;
    s.clapper += s.clapperSpeed * STEP;
    const relative = s.clapper - s.bell;
    if (Math.abs(relative) <= LIP) {
      return;
    }
    const side = relative > 0 ? 1 : -1;
    const impact = (s.clapperSpeed - s.bellSpeed) * side;
    s.clapper = s.bell + side * LIP;
    if (impact <= 0) {
      return;
    }
    s.clapperSpeed -= side * impact * (1 + RESTITUTION);
    s.bellSpeed += side * impact * RECOIL;
    if (impact > STRIKE_SPEED) {
      // Hung from above, a positive angle swings the clapper to the left.
      flare(-side as 1 | -1, impact / 1600);
      haptic(6);
    }
  }, [flare]);

  const tick = useCallback(
    (now: number) => {
      const s = sim.current;
      s.raf = 0;
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP;
      s.last = now;
      s.carry += elapsed;
      while (s.carry >= STEP) {
        step();
        s.carry -= STEP;
      }
      draw();
      const energy =
        Math.abs(s.bell) +
        Math.abs(s.bellSpeed) * 0.02 +
        Math.abs(s.clapper) +
        Math.abs(s.clapperSpeed) * 0.02;
      if (energy < REST) {
        s.bell = 0;
        s.bellSpeed = 0;
        s.clapper = 0;
        s.clapperSpeed = 0;
        s.last = 0;
        draw();
        return;
      }
      s.raf = requestAnimationFrame(tick);
    },
    [draw, step]
  );

  useEffect(() => {
    const s = sim.current;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduceMotion = query.matches;
    const onChange = () => {
      s.reduceMotion = query.matches;
    };
    query.addEventListener("change", onChange);
    return () => {
      query.removeEventListener("change", onChange);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  useEffect(() => {
    sim.current.muffled = off;
  }, [off]);

  useImperativeHandle(
    ref,
    () => ({
      ring() {
        const s = sim.current;
        s.muffled = off;
        if (s.reduceMotion) {
          // No swing: the sound lines alone say it rang.
          if (!off) {
            flare(1, 0.6);
          }
          if (level === "all") {
            flare(-1, 0.6);
          }
          return;
        }
        // Rings again from however it is swinging now.
        s.bellSpeed = s.bellSpeed >= 0 ? KICK[level] : -KICK[level];
        if (!s.raf) {
          s.raf = requestAnimationFrame(tick);
        }
      },
    }),
    [flare, level, off, tick]
  );

  return (
    <svg
      aria-hidden="true"
      className={cn("size-5 shrink-0 overflow-visible", className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      {/* At rest only "all" keeps its sound lines; a strike flares them. */}
      <path
        className={cn(
          "transition-opacity duration-200",
          level === "all" ? "opacity-100" : "opacity-0"
        )}
        d="M21.5 4.5c1.2 1.6 1.8 3.4 1.8 5.5"
        ref={rightWaveRef}
      />
      <path
        className={cn(
          "transition-opacity duration-200",
          level === "all" ? "opacity-100" : "opacity-0"
        )}
        d="M2.5 4.5C1.3 6.1.7 7.9.7 10"
        ref={leftWaveRef}
      />
      <path d="M10.27 21a2 2 0 0 0 3.46 0" ref={clapperRef} />
      <g ref={bellRef}>
        <path
          className={cn(
            "transition-[fill] duration-200 ease-out",
            off ? "fill-transparent" : "fill-current"
          )}
          d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"
        />
        {/* The mute slash, drawn across when off. */}
        <path
          className="transition-[stroke-dashoffset] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          d="M3 3l18 18"
          strokeDasharray="26"
          strokeDashoffset={off ? 0 : 26}
        />
      </g>
    </svg>
  );
}

function Choice({
  value,
  label,
  detail,
}: {
  value: BellLevel;
  label: string;
  detail: string;
}) {
  const bell = useRef<BellHandle>(null);
  const ring = () => bell.current?.ring();
  return (
    <Menu.RadioItem
      className="group/choice flex cursor-default select-none items-center gap-3 rounded-[12px] p-2 pr-3 outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-800"
      closeOnClick
      onFocus={ring}
      value={value}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          value === "all" && "bg-rose-600 text-white",
          value === "highlights" &&
            "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
          value === "off" &&
            "bg-zinc-100 text-zinc-500 group-data-highlighted/choice:bg-white dark:bg-zinc-800 dark:text-zinc-400 dark:group-data-highlighted/choice:bg-zinc-700"
        )}
      >
        <Bell level={value} ref={bell} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-sm text-zinc-900 dark:text-zinc-100">
          {label}
        </span>
        <span className="block text-[13px] text-zinc-500 dark:text-zinc-400">
          {detail}
        </span>
      </span>
      <Menu.RadioItemIndicator className="text-rose-600 dark:text-rose-400">
        <Check aria-hidden="true" className="size-4" strokeWidth={2.5} />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  );
}

export interface BellButtonProps
  extends Omit<
    ComponentProps<typeof Menu.Trigger>,
    "children" | "className" | "value" | "defaultValue"
  > {
  /** `default` shows the label and count, `compact` the label, `icon` the bell alone. */
  variant?: "default" | "compact" | "icon";
  /** Controlled choice. */
  value?: BellLevel;
  defaultValue?: BellLevel;
  onValueChange?: (value: BellLevel) => void;
  /** People who get alerts, not counting this one. */
  count?: number;
  /** The button's words for each choice. */
  labels?: Record<BellLevel, string>;
  className?: string;
}

const LABELS: Record<BellLevel, string> = {
  all: "All posts",
  highlights: "Highlights",
  off: "Notify me",
};

export default function BellButton({
  variant = "default",
  value: valueProp,
  defaultValue = "off",
  onValueChange,
  count = 1284,
  labels = LABELS,
  className,
  ...props
}: BellButtonProps) {
  const [internal, setInternal] = useState<BellLevel>(defaultValue);
  const value = valueProp ?? internal;
  const total = count + (value === "off" ? 0 : 1);
  const bell = useRef<BellHandle>(null);

  // Rings when the choice changes, wherever the change came from.
  const previous = useRef(value);
  useEffect(() => {
    if (previous.current !== value) {
      previous.current = value;
      bell.current?.ring();
      haptic(value === "off" ? 4 : 10);
    }
  }, [value]);

  const choose = (next: BellLevel) => {
    if (valueProp === undefined) {
      setInternal(next);
    }
    onValueChange?.(next);
  };

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Notifications: ${labels[value]}`}
        {...props}
        className={cn(
          "inline-flex h-11 select-none items-center gap-2.5 rounded-full font-semibold text-sm outline-none transition-colors duration-200 ease-out",
          "focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950",
          variant === "icon" ? "w-11 justify-center" : "pr-3 pl-4",
          value === "all" &&
            "bg-rose-600 text-white hover:bg-rose-700 data-popup-open:bg-rose-700",
          value === "highlights" &&
            "bg-rose-100 text-rose-800 hover:bg-rose-200/80 data-popup-open:bg-rose-200/80 dark:bg-rose-500/20 dark:text-rose-200 dark:data-popup-open:bg-rose-500/30 dark:hover:bg-rose-500/30",
          value === "off" &&
            "bg-zinc-100 text-zinc-900 hover:bg-zinc-200/80 data-popup-open:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-100 dark:data-popup-open:bg-zinc-700 dark:hover:bg-zinc-700",
          className
        )}
      >
        <Bell level={value} ref={bell} />
        {variant === "icon" ? null : (
          <span className="grid text-left">
            {CHOICES.map((choice) => (
              <span
                aria-hidden={choice.value !== value}
                className={cn(
                  "col-start-1 row-start-1 whitespace-nowrap transition-[opacity,filter] duration-200 ease-out",
                  choice.value === value
                    ? "opacity-100 blur-0"
                    : "opacity-0 blur-[2px]"
                )}
                key={choice.value}
              >
                {labels[choice.value]}
              </span>
            ))}
          </span>
        )}
        {variant === "default" ? (
          <span className="font-normal opacity-80" data-slot="count">
            <RollingNumber value={total} />
          </span>
        ) : null}
        {variant === "icon" ? null : (
          <ChevronDown aria-hidden="true" className="size-4 opacity-70" />
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="z-50" sideOffset={8}>
          <Menu.Popup className="w-[272px] origin-(--transform-origin) rounded-[20px] bg-white p-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] outline-none transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]">
            <Menu.RadioGroup onValueChange={choose} value={value}>
              {CHOICES.map((choice) => (
                <Choice key={choice.value} {...choice} />
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

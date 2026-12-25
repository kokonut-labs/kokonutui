"use client";

import { Check, Copy } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  contrast,
  fromHex,
  inkOn,
  oklchToRgb,
  type Rgb,
  rgbToOklch,
  toHex,
} from "./color";

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
/** Lightness of each step, and how much of the chroma it keeps. */
const LIGHT = [
  0.975, 0.945, 0.89, 0.815, 0.725, 0.64, 0.56, 0.48, 0.405, 0.335, 0.24,
];
const CHROMA = [0.1, 0.22, 0.42, 0.66, 0.88, 1, 1, 0.9, 0.76, 0.6, 0.42];

export interface Shade {
  step: number;
  hex: string;
}

export interface ColorPickerProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Your brand color, as hex. It keeps its exact value in the scale. */
  defaultValue?: string;
  /** Name used when copying the scale as CSS. */
  name?: string;
  onValueChange?: (shades: Shade[], picked: Shade) => void;
}

function scaleFor(rgb: Rgb) {
  const [l, c, h] = rgbToOklch(rgb);
  // The brand color takes the step nearest to its own lightness.
  let own = 0;
  LIGHT.forEach((light, i) => {
    if (Math.abs(light - l) < Math.abs(LIGHT[own] - l)) {
      own = i;
    }
  });
  const peak = Math.min(0.37, c / CHROMA[own]);
  const colors = LIGHT.map((light, i) =>
    i === own ? rgb : oklchToRgb(light, peak * CHROMA[i], h)
  );
  return { colors, own };
}

/**
 * One color in, a whole scale out. Slide along the shades to open one, drag
 * the hue to retint them all, and copy the set for Tailwind.
 */
export default function ColorPicker({
  defaultValue = "#0d9f6e",
  name = "brand",
  onValueChange,
  className,
  ...props
}: ColorPickerProps) {
  const [rgb, setRgb] = useState<Rgb>(
    () => fromHex(defaultValue) ?? [13, 159, 110]
  );
  // Hue lives on its own, so grey doesn't lose it on the way through.
  const [hue, setHue] = useState(() => rgbToOklch(rgb)[2]);
  const [open, setOpen] = useState(() => scaleFor(rgb).own);
  const [typing, setTyping] = useState<string | null>(null);
  const [copied, setCopied] = useState<"css" | "shade" | null>(null);
  const reduceMotion = Boolean(useReducedMotion());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sliding = useRef(false);
  const id = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  const { colors, own } = scaleFor(rgb);
  const picked = colors[open];
  const [l, c] = rgbToOklch(rgb);

  const report = (next: Rgb, at: number) => {
    const shades = scaleFor(next).colors.map((color, i) => ({
      step: STEPS[i],
      hex: toHex(color),
    }));
    onValueChange?.(shades, shades[at]);
  };

  const copy = async (what: "css" | "shade") => {
    const css = colors
      .map((color, i) => `  --color-${name}-${STEPS[i]}: ${toHex(color)};`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(
        what === "css" ? `@theme {\n${css}\n}` : toHex(picked)
      );
    } catch {
      return;
    }
    setCopied(what);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1400);
  };

  const show = (i: number) => {
    if (i !== open) {
      setOpen(i);
      report(rgb, i);
    }
  };

  const slide = (event: PointerEvent<HTMLDivElement>) => {
    const hit = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-step]");
    if (hit && event.currentTarget.contains(hit)) {
      show(Number(hit.dataset.step));
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const to: Record<string, number> = {
      ArrowLeft: open - 1,
      ArrowRight: open + 1,
      Home: 0,
      End: STEPS.length - 1,
    };
    const next = to[event.key];
    if (next !== undefined) {
      event.preventDefault();
      show(Math.min(STEPS.length - 1, Math.max(0, next)));
    }
  };

  const onWhite = contrast(picked, [255, 255, 255]);
  const onBlack = contrast(picked, [0, 0, 0]);
  const best = Math.max(onWhite, onBlack);
  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.4, bounce: 0.1 } as const);

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <div className="flex items-center justify-between gap-3">
        <label
          className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
          htmlFor={`${id}-hex`}
        >
          Brand color
        </label>
        <span className="flex h-10 items-center gap-2.5 rounded-xl border border-zinc-200 bg-white pl-3 focus-within:border-zinc-400 focus-within:ring-4 focus-within:ring-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-within:border-zinc-600 dark:focus-within:ring-white/5">
          <span
            className="size-4 rounded-full ring-1 ring-black/10 ring-inset dark:ring-white/15"
            style={{ backgroundColor: toHex(rgb) }}
          />
          <input
            autoComplete="off"
            className="h-full w-[88px] bg-transparent pointer-fine:text-[15px] text-base text-zinc-900 tabular-nums outline-none dark:text-zinc-50"
            id={`${id}-hex`}
            maxLength={7}
            onBlur={() => setTyping(null)}
            onChange={(event) => {
              const found = fromHex(event.target.value);
              setTyping(event.target.value);
              if (found) {
                const at = scaleFor(found).own;
                setRgb(found);
                setHue(rgbToOklch(found)[2]);
                setOpen(at);
                report(found, at);
              }
            }}
            spellCheck={false}
            value={typing ?? toHex(rgb)}
          />
        </span>
      </div>

      <div
        aria-label="Shades"
        aria-orientation="horizontal"
        aria-valuemax={STEPS.length - 1}
        aria-valuemin={0}
        aria-valuenow={open}
        aria-valuetext={`${name} ${STEPS[open]}, ${toHex(picked)}`}
        className="mt-4 flex h-[208px] cursor-pointer touch-pan-y gap-[3px] overflow-hidden rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black"
        onKeyDown={onKeyDown}
        onPointerCancel={() => {
          sliding.current = false;
        }}
        onPointerDown={(event) => {
          sliding.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          slide(event);
        }}
        onPointerMove={(event) => sliding.current && slide(event)}
        onPointerUp={() => {
          sliding.current = false;
        }}
        role="slider"
        tabIndex={0}
      >
        {colors.map((color, i) => {
          const isOpen = i === open;
          return (
            <motion.div
              animate={{ flexGrow: isOpen ? 5.4 : 1 }}
              className="relative min-w-0 basis-0 overflow-hidden rounded-[6px] ring-1 ring-black/[0.07] ring-inset first:rounded-l-[24px] last:rounded-r-[24px] dark:ring-white/[0.07]"
              data-step={i}
              initial={false}
              key={STEPS[i]}
              style={{ backgroundColor: toHex(color), color: inkOn(color) }}
              transition={spring}
            >
              {i === own && !isOpen && (
                <span className="absolute bottom-3 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-current" />
              )}
              <motion.div
                animate={{ opacity: isOpen ? 1 : 0 }}
                className="pointer-events-none absolute inset-y-0 left-0 flex w-[118px] flex-col justify-between p-3.5"
                initial={false}
                transition={{
                  duration: isOpen && !reduceMotion ? 0.18 : 0,
                  delay: isOpen && !reduceMotion ? 0.12 : 0,
                }}
              >
                <span className="font-medium text-[26px] tabular-nums leading-none tracking-tight">
                  {STEPS[i]}
                </span>
                <span className="text-[13px] tabular-nums leading-snug">
                  {i === own && <span className="block">Your color</span>}
                  <span className="block opacity-80">{toHex(color)}</span>
                </span>
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      <div className="relative mt-4 h-4 rounded-full has-focus-visible:ring-2 has-focus-visible:ring-zinc-900 has-focus-visible:ring-offset-2 dark:has-focus-visible:ring-white dark:has-focus-visible:ring-offset-black">
        <span
          className="absolute inset-0 rounded-full"
          style={{
            background: `linear-gradient(to right,${Array.from(
              { length: 13 },
              (_, i) => toHex(oklchToRgb(0.68, Math.max(0.12, c), i * 30))
            ).join(",")})`,
          }}
        />
        <span
          className="pointer-events-none absolute top-1/2 -ml-3 size-6 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.25)]"
          style={{
            backgroundColor: toHex(rgb),
            left: `calc(10px + (100% - 20px) * ${hue / 360})`,
          }}
        />
        <input
          aria-label="Hue"
          className="absolute inset-x-0 -inset-y-3.5 w-full cursor-pointer touch-pan-y opacity-0"
          max={360}
          min={0}
          onChange={(event) => {
            const next = Number(event.target.value);
            const color = oklchToRgb(l, Math.max(0.05, c), next);
            setHue(next);
            setRgb(color);
            setTyping(null);
            report(color, open);
          }}
          type="range"
          value={hue}
        />
      </div>

      <div className="mt-4 flex h-10 items-center justify-between gap-3 text-[13px]">
        <span className="flex items-center gap-2 text-zinc-600 tabular-nums dark:text-zinc-400">
          <span
            className="flex h-7 items-center rounded-lg px-2 font-medium"
            style={{
              backgroundColor: toHex(picked),
              color: onWhite >= onBlack ? "#fff" : "#000",
            }}
          >
            Aa
          </span>
          {best.toFixed(1)} : 1{" "}
          {onWhite >= onBlack ? "with white" : "with black"}
        </span>
        <button
          className="flex h-10 items-center gap-2 rounded-xl bg-zinc-900 px-3.5 font-medium text-[14px] text-white outline-none transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-zinc-50 dark:text-zinc-900 dark:focus-visible:ring-offset-black dark:hover:bg-zinc-200"
          onClick={() => copy("css")}
          type="button"
        >
          {copied ? (
            <Check aria-hidden className="size-4" strokeWidth={2.5} />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          {copied ? "Copied" : "Copy scale"}
        </button>
      </div>
      <span aria-live="polite" className="sr-only">
        {copied ? "Scale copied as CSS" : ""}
      </span>
    </div>
  );
}

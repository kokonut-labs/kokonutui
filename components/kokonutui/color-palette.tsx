"use client";

/**
 * @author: @dorianbaffier
 * @description: Color Palette
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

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

type Rgb = [number, number, number];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

const toHex = (rgb: Rgb) =>
  `#${rgb.map((n) => n.toString(16).padStart(2, "0")).join("")}`;

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
function fromHex(text: string): Rgb | null {
  const match = HEX.exec(text.trim());
  if (!match) {
    return null;
  }
  const full =
    match[1].length === 3 ? [...match[1]].map((c) => c + c).join("") : match[1];
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

const linear = (n: number) => {
  const c = n / 255;
  return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const gamma = (c: number) =>
  c <= 0.003_130_8 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;

/** Lightness 0-1, chroma, hue in degrees. */
function rgbToOklch(rgb: Rgb): [number, number, number] {
  const [r, g, b] = rgb.map(linear);
  const l = Math.cbrt(
    0.412_221_470_8 * r + 0.536_332_536_3 * g + 0.051_445_994_5 * b
  );
  const m = Math.cbrt(
    0.211_903_498_2 * r + 0.680_699_545_1 * g + 0.107_396_956_6 * b
  );
  const s = Math.cbrt(
    0.088_302_461_9 * r + 0.281_718_837_6 * g + 0.629_978_700_5 * b
  );
  const L = 0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * s;
  const A = 1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * s;
  const B = 0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * s;
  return [
    L,
    Math.hypot(A, B),
    ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  ];
}

function oklchToLinear(L: number, C: number, H: number) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3;
  const m = (L - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3;
  const s = (L - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3;
  return [
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  ];
}

/** Pulls chroma in until the color exists in sRGB, keeping its lightness. */
function oklchToRgb(L: number, C: number, H: number): Rgb {
  let low = 0;
  let high = C;
  const fits = (c: number) =>
    oklchToLinear(L, c, H).every((n) => n >= -0.0005 && n <= 1.0005);
  if (!fits(C)) {
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      if (fits(mid)) {
        low = mid;
      } else {
        high = mid;
      }
    }
    high = low;
  }
  return oklchToLinear(L, high, H).map((n) =>
    Math.round(gamma(clamp(n)) * 255)
  ) as Rgb;
}

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function contrast(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** White wherever it reads: 4.5 for small text, 3 is enough for large. */
const inkOn = (rgb: Rgb, enough = 4.5) =>
  contrast(rgb, [255, 255, 255]) >= enough ? "#ffffff" : "#18181b";

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
/** Lightness of each step, and how much of the chroma it keeps. */
const LIGHT = [
  0.975, 0.945, 0.89, 0.815, 0.725, 0.64, 0.56, 0.48, 0.405, 0.335, 0.24,
];
const CHROMA = [0.1, 0.22, 0.42, 0.66, 0.88, 1, 1, 0.9, 0.76, 0.6, 0.42];

export interface PaletteShade {
  step: number;
  hex: string;
}

export interface ColorPaletteProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Your brand color, as hex. It keeps its exact value in the scale. */
  defaultValue?: string;
  label?: string;
  /** Name of the scale in the CSS you copy: --color-brand-500. */
  name?: string;
  onValueChange?: (shades: PaletteShade[], picked: PaletteShade) => void;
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
export default function ColorPalette({
  label = "Brand color",
  defaultValue = "#0d9f6e",
  name = "brand",
  onValueChange,
  className,
  ...props
}: ColorPaletteProps) {
  const [rgb, setRgb] = useState<Rgb>(
    () => fromHex(defaultValue) ?? [13, 159, 110]
  );
  // Hue lives on its own, so grey doesn't lose it on the way through.
  const [hue, setHue] = useState(() => rgbToOklch(rgb)[2]);
  const [open, setOpen] = useState(() => scaleFor(rgb).own);
  const [typing, setTyping] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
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

  const copy = async () => {
    const css = colors
      .map((color, i) => `  --color-${name}-${STEPS[i]}: ${toHex(color)};`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(`@theme {\n${css}\n}`);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1400);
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
          {label}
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
          onClick={copy}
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

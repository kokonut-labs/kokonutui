"use client";

/**
 * @author: @dorianbaffier
 * @description: Color Picker
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Copy, Pipette } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

interface Hsv {
  h: number;
  s: number;
  v: number;
}
type Rgb = [number, number, number];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return [f(5), f(3), f(1)];
}

function rgbToHsv([r, g, b]: Rgb): Hsv {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d > 0) {
    if (max === r) {
      h = ((g - b) / d + 6) % 6;
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
  }
  return { h: h * 60, s: max === 0 ? 0 : d / max, v: max / 255 };
}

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

const NAMES: [string, string][] = [
  ["Black", "#000000"],
  ["Ink", "#18181b"],
  ["Graphite", "#3f3f46"],
  ["Slate", "#64748b"],
  ["Stone", "#a8a29e"],
  ["Silver", "#c0c0c6"],
  ["Fog", "#e4e4e7"],
  ["White", "#ffffff"],
  ["Oxblood", "#6b0f1a"],
  ["Brick", "#a63a2b"],
  ["Crimson", "#dc143c"],
  ["Tomato", "#f0523d"],
  ["Coral", "#ff7f6b"],
  ["Blush", "#f7c6c5"],
  ["Rose", "#f43f5e"],
  ["Raspberry", "#c2185b"],
  ["Hot pink", "#ff4fa3"],
  ["Peony", "#f5a3c7"],
  ["Rust", "#b7410e"],
  ["Burnt orange", "#d9580f"],
  ["Tangerine", "#f97316"],
  ["Apricot", "#fdb879"],
  ["Peach", "#ffd8b8"],
  ["Terracotta", "#c8745a"],
  ["Caramel", "#b5753a"],
  ["Chestnut", "#6f3b1f"],
  ["Umber", "#85603f"],
  ["Clay", "#a8765c"],
  ["Taupe", "#8b7d72"],
  ["Khaki", "#b3a36b"],
  ["Espresso", "#3b2417"],
  ["Sand", "#dcc9a3"],
  ["Linen", "#f5ede0"],
  ["Mustard", "#d4a017"],
  ["Honey", "#f0b429"],
  ["Lemon", "#fde047"],
  ["Butter", "#fdf0b0"],
  ["Olive", "#75772b"],
  ["Moss", "#55692f"],
  ["Lime", "#a3e635"],
  ["Pistachio", "#c5dfa0"],
  ["Forest", "#14532d"],
  ["Emerald", "#10a36c"],
  ["Grass", "#3f9e3a"],
  ["Mint", "#a7f0cf"],
  ["Sage", "#9db39a"],
  ["Jade", "#00a67d"],
  ["Pine", "#0f4c46"],
  ["Teal", "#0d9488"],
  ["Aqua", "#4fd1d9"],
  ["Petrol", "#0b4f6c"],
  ["Sky", "#38bdf8"],
  ["Ice", "#d5effb"],
  ["Azure", "#1d8cf0"],
  ["Cobalt", "#1747c9"],
  ["Royal blue", "#3b5bf5"],
  ["Denim", "#3f6797"],
  ["Navy", "#101f4d"],
  ["Periwinkle", "#a5b0f7"],
  ["Indigo", "#4a34c9"],
  ["Violet", "#7c3aed"],
  ["Lavender", "#cbb8f5"],
  ["Grape", "#6b2fa0"],
  ["Plum", "#6d2456"],
  ["Magenta", "#d61fb5"],
  ["Orchid", "#d183dd"],
  ["Aubergine", "#33142f"],
];
const NAMED = NAMES.map(([name, hex]) => {
  const [l, c, h] = rgbToOklch(fromHex(hex) as Rgb);
  const rad = (h * Math.PI) / 180;
  return { name, at: [l, c * Math.cos(rad), c * Math.sin(rad)] };
});

function nameOf(rgb: Rgb) {
  const [l, c, h] = rgbToOklch(rgb);
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);
  let best = NAMED[0];
  let distance = 9;
  for (const item of NAMED) {
    // Hue counts more than lightness when people name a color.
    const d = Math.hypot(
      (l - item.at[0]) * 0.7,
      (a - item.at[1]) * 1.6,
      (b - item.at[2]) * 1.6
    );
    if (d < distance) {
      distance = d;
      best = item;
    }
  }
  return best.name;
}

const FORMATS = ["HEX", "RGB", "OKLCH"] as const;
type Format = (typeof FORMATS)[number];

function print(rgb: Rgb, alpha: number, format: Format) {
  const a = Math.round(alpha * 100);
  if (format === "RGB") {
    return a < 100 ? `${rgb.join(" ")} / ${a}%` : rgb.join(" ");
  }
  if (format === "OKLCH") {
    const [l, c, h] = rgbToOklch(rgb);
    const base = `${l.toFixed(2)} ${c.toFixed(2)} ${c < 0.002 ? 0 : Math.round(h)}`;
    return a < 100 ? `${base} / ${a}%` : base;
  }
  const tail = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return a < 100 ? toHex(rgb) + tail : toHex(rgb);
}
const asCss = (text: string, format: Format) =>
  format === "HEX" ? text : `${format.toLowerCase()}(${text})`;

export interface ColorPickerProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** A hex color. */
  defaultValue?: string;
  /** The color as CSS, in the format shown: hex, rgb() or oklch(). */
  onValueChange?: (value: string) => void;
}

/**
 * The color picker everyone knows, with the color itself on top, called by
 * its name. While you drag, the handle lifts above your finger.
 */
export default function ColorPicker({
  defaultValue = "#e8590c",
  onValueChange,
  className,
  ...props
}: ColorPickerProps) {
  const [hsv, setHsv] = useState<Hsv>(() =>
    rgbToHsv(fromHex(defaultValue) ?? [232, 89, 12])
  );
  const [alpha, setAlpha] = useState(1);
  const [format, setFormat] = useState<Format>("HEX");
  const [typing, setTyping] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [canPick, setCanPick] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setCanPick("EyeDropper" in window);
    return () => clearTimeout(timer.current);
  }, []);

  const rgb = hsvToRgb(hsv);
  const hex = toHex(rgb);
  const text = print(rgb, alpha, format);
  const ink = alpha < 0.5 ? "#18181b" : inkOn(rgb, 3);
  const name = nameOf(rgb);

  const change = (next: Hsv, nextAlpha = alpha) => {
    setHsv(next);
    setAlpha(nextAlpha);
    setTyping(null);
    onValueChange?.(asCss(print(hsvToRgb(next), nextAlpha, format), format));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asCss(text, format));
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1400);
  };

  const pickFromScreen = async () => {
    try {
      const Dropper = (
        window as unknown as {
          EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> };
        }
      ).EyeDropper;
      const { sRGBHex } = await new Dropper().open();
      const found = fromHex(sRGBHex);
      if (found) {
        change(rgbToHsv(found), 1);
      }
    } catch {
      // Closed with Escape: keep the color as it is.
    }
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[340px] rounded-[32px] border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900",
        className
      )}
    >
      <div
        className="relative flex h-[92px] items-end justify-between overflow-hidden rounded-t-[22px] rounded-b-lg px-4 pb-3.5"
        style={{ color: ink }}
      >
        {alpha < 1 && <Checks />}
        <span
          className="absolute inset-0"
          style={{ backgroundColor: hex, opacity: alpha }}
        />
        <span className="relative font-medium text-2xl leading-none tracking-tight">
          {name}
        </span>
        <button
          aria-label={copied ? "Copied" : "Copy color"}
          className="relative -mr-1 flex size-8 items-center justify-center rounded-lg opacity-80 outline-none transition-opacity duration-150 after:absolute after:-inset-1.5 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current"
          onClick={copy}
          type="button"
        >
          {copied ? (
            <Check aria-hidden className="size-[18px]" strokeWidth={2.5} />
          ) : (
            <Copy aria-hidden className="size-[18px]" />
          )}
        </button>
      </div>

      <Area
        color={hex}
        hsv={hsv}
        onChange={(s, v) => change({ ...hsv, s, v })}
        still={reduceMotion}
      />

      <div className="mt-4 flex flex-col gap-4 px-2">
        <Track
          color={toHex(hsvToRgb({ h: hsv.h, s: 1, v: 1 }))}
          label="Hue"
          max={359}
          onChange={(h) => change({ ...hsv, h })}
          still={reduceMotion}
          style={{
            background:
              "linear-gradient(to right,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00)",
          }}
          value={hsv.h}
          valueText={`${Math.round(hsv.h)} degrees`}
        />
        <Track
          checks
          color={hex}
          label="Opacity"
          max={100}
          onChange={(a) => change(hsv, a / 100)}
          still={reduceMotion}
          style={{ background: `linear-gradient(to right,${hex}00,${hex})` }}
          value={alpha * 100}
          valueText={`${Math.round(alpha * 100)} percent`}
        />
      </div>

      <div className="mt-4 flex h-11 items-center gap-2">
        {canPick && (
          <button
            aria-label="Pick a color from the screen"
            className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-zinc-100 text-zinc-700 outline-none transition-colors duration-150 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            onClick={pickFromScreen}
            type="button"
          >
            <Pipette aria-hidden className="size-[18px]" />
          </button>
        )}
        <div className="flex h-11 min-w-0 flex-1 items-center rounded-[14px] bg-zinc-100 pr-1.5 focus-within:ring-2 focus-within:ring-zinc-400 dark:bg-zinc-800">
          <input
            aria-label={`${format} value`}
            className="h-full min-w-0 flex-1 bg-transparent pl-3.5 pointer-fine:text-[15px] text-base text-zinc-900 tabular-nums outline-none dark:text-zinc-50"
            onBlur={() => setTyping(null)}
            onChange={(event) => {
              const next = event.target.value;
              const found = fromHex(next);
              setTyping(next);
              if (found) {
                setHsv(rgbToHsv(found));
                setAlpha(1);
                onValueChange?.(toHex(found));
              }
            }}
            readOnly={format !== "HEX"}
            spellCheck={false}
            value={typing ?? text}
          />
          <button
            aria-label={`Format: ${format}. Switch`}
            className="relative h-8 rounded-lg px-2 font-medium text-[13px] text-zinc-600 outline-none transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-white hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50"
            onClick={() => {
              setTyping(null);
              setFormat(FORMATS[(FORMATS.indexOf(format) + 1) % 3]);
            }}
            type="button"
          >
            {format}
          </button>
        </div>
      </div>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}

function Checks() {
  return (
    <span className="absolute inset-0 bg-[length:12px_12px] bg-[repeating-conic-gradient(#d4d4d8_0_25%,#fff_0_50%)]" />
  );
}

/** Lifted over the finger while dragging, so it never hides the color. */
function Handle({
  color,
  lifted,
  still,
  small = false,
}: {
  color: string;
  lifted: boolean;
  still: boolean;
  small?: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.25)] transition-[scale] duration-150 ease-out motion-reduce:transition-none",
          small ? "size-6" : "size-7",
          lifted && "scale-50"
        )}
        style={{ backgroundColor: color }}
      />
      <AnimatePresence>
        {lifted && (
          <motion.span
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="absolute bottom-[calc(50%+16px)] left-1/2 -ml-6 size-12 origin-bottom rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.14),0_8px_20px_-6px_rgb(0_0_0/0.4)]"
            exit={{
              opacity: 0,
              scale: 0.6,
              y: still ? 0 : 14,
              transition: { duration: 0.12 },
            }}
            initial={{ opacity: 0, scale: 0.5, y: still ? 0 : 18 }}
            style={{ backgroundColor: color }}
            transition={
              still
                ? { duration: 0 }
                : { type: "spring", duration: 0.3, bounce: 0.25 }
            }
          />
        )}
      </AnimatePresence>
    </>
  );
}

function Area({
  hsv,
  color,
  still,
  onChange,
}: {
  hsv: Hsv;
  color: string;
  still: boolean;
  onChange: (s: number, v: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onChange(
      clamp((event.clientX - box.left) / box.width),
      1 - clamp((event.clientY - box.top) / box.height)
    );
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.01;
    const by: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const d = by[event.key];
    if (d) {
      event.preventDefault();
      onChange(clamp(hsv.s + d[0]), clamp(hsv.v + d[1]));
    }
  };
  return (
    <div
      aria-label="Saturation and brightness"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(hsv.s * 100)}
      aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}, brightness ${Math.round(hsv.v * 100)}`}
      className="relative mt-1.5 h-[188px] cursor-crosshair touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-white dark:focus-visible:ring-offset-zinc-900"
      onKeyDown={onKeyDown}
      onPointerCancel={() => setDragging(false)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        move(event);
      }}
      onPointerMove={(event) => dragging && move(event)}
      onPointerUp={() => setDragging(false)}
      role="slider"
      style={{
        backgroundColor: toHex(hsvToRgb({ h: hsv.h, s: 1, v: 1 })),
        backgroundImage:
          "linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent)",
      }}
      tabIndex={0}
    >
      <span
        className="pointer-events-none absolute size-0"
        style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
      >
        <Handle color={color} lifted={dragging} still={still} />
      </span>
    </div>
  );
}

function Track({
  label,
  value,
  max,
  valueText,
  color,
  style,
  checks = false,
  still,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  valueText: string;
  color: string;
  style: { background: string };
  checks?: boolean;
  still: boolean;
  onChange: (value: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  return (
    <div className="relative h-4 rounded-full has-focus-visible:ring-2 has-focus-visible:ring-zinc-900 has-focus-visible:ring-offset-2 dark:has-focus-visible:ring-white dark:has-focus-visible:ring-offset-zinc-900">
      <span className="absolute inset-0 overflow-hidden rounded-full ring-1 ring-black/10 ring-inset dark:ring-white/10">
        {checks && <Checks />}
        <span className="absolute inset-0" style={style} />
      </span>
      <span
        className="pointer-events-none absolute top-1/2 size-0"
        style={{ left: `calc(10px + (100% - 20px) * ${value / max})` }}
      >
        <Handle color={color} lifted={dragging} small still={still} />
      </span>
      <input
        aria-label={label}
        aria-valuetext={valueText}
        className="absolute inset-x-0 -inset-y-3.5 w-full cursor-pointer touch-pan-y opacity-0"
        max={max}
        min={0}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerCancel={() => setDragging(false)}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        type="range"
        value={value}
      />
    </div>
  );
}

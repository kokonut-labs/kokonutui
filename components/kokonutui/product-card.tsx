"use client";

/**
 * @author: @dorianbaffier
 * @description: Product Card
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Heart } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";

export interface ProductColor {
  name: string;
  /** Fill of the swatch, any CSS color. */
  swatch: string;
  /** A photo of the product in this color. */
  image?: string;
  /** Or the paint to put over the main photo, inside `cutout`. */
  paint?: string;
  /** Wash over the whole photo, to tint the background with the paint. */
  wash?: string;
  /** How many are left. 0 shows it as sold out; leave out for plenty. */
  stock?: number;
}

export interface ProductCardProps
  extends Omit<ComponentProps<"article">, "children" | "color"> {
  name?: string;
  price?: number;
  /** The price before a discount, crossed out. */
  compareAt?: number;
  /** Main photo, used by every color that has no `image` of its own. */
  image?: string;
  /** Outline of the part that takes paint: an SVG path on a 100 × 100 grid. */
  cutout?: string;
  colors?: ProductColor[];
  defaultColor?: string;
  /** Shown next to the color name while it's in stock. */
  shipping?: string;
  /** Shown next to the color name when it's sold out. */
  soldOut?: string;
  defaultSaved?: boolean;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
  onColorChange?: (color: ProductColor) => void;
  onAddToBag?: (color: ProductColor) => void;
  /** Pressed on a sold out color. */
  onNotify?: (color: ProductColor) => void;
  onSavedChange?: (saved: boolean) => void;
  className?: string;
}

const PHOTO =
  "https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?w=960&h=960&fit=crop&fm=jpg&q=75";

/** The chair's shell, traced on the photo above. */
const SHELL =
  "M12.0 38.6C11.7 39.0 11.6 39.3 11.7 39.8C11.7 40.8 12.3 42.9 12.4 45.0C12.5 48.0 12.5 54.8 12.6 57.7C12.7 59.6 12.8 61.1 13.0 62.5C13.2 64.0 13.4 65.3 13.6 66.4C13.9 67.6 14.3 68.6 14.7 69.6C15.2 70.5 15.7 71.2 16.3 72.0C17.0 72.7 17.9 73.5 18.7 74.1C19.6 74.7 20.7 75.2 21.5 75.5C22.3 75.9 22.8 76.1 23.6 76.3C24.9 76.6 26.8 77.2 28.9 77.5C32.2 77.9 39.5 78.6 43.6 78.8C47.6 79.1 49.7 79.1 53.6 79.0C57.4 78.9 63.5 78.6 66.8 78.3C69.3 78.1 71.4 77.6 73.1 77.2C74.6 76.9 75.8 76.4 76.8 76.0C77.7 75.6 78.3 75.3 79.0 74.9C79.7 74.5 80.3 74.1 80.8 73.6C81.3 73.2 81.7 72.9 82.1 72.2C82.6 71.5 83.5 70.1 83.9 69.0C84.4 67.9 84.6 67.0 84.9 65.7C85.2 64.4 85.4 63.1 85.5 61.3C85.8 57.8 86.1 48.0 86.4 44.6C86.5 43.0 87.1 41.6 87.2 40.7C87.3 40.2 87.2 39.7 87.0 39.4C86.9 39.1 86.7 38.9 86.5 38.6C86.2 38.4 86.0 38.2 85.6 38.0C84.3 37.5 80.5 36.4 78.6 35.6C77.0 34.9 75.8 34.3 74.6 33.5C73.4 32.7 72.5 32.0 71.3 30.9C69.6 29.4 66.1 25.8 64.6 24.4C63.7 23.7 63.1 23.3 62.3 22.8C61.5 22.3 60.9 21.9 59.9 21.5C58.8 21.1 57.3 20.6 55.7 20.3C54.0 20.0 51.8 19.8 50.0 19.7C48.2 19.7 46.5 19.8 44.9 20.0C43.2 20.3 41.5 20.7 40.3 21.1C39.3 21.4 38.6 21.8 37.8 22.2C37.0 22.7 36.4 23.0 35.6 23.7C34.1 25.0 30.4 28.5 28.6 30.0C27.2 31.2 26.3 31.9 24.8 32.8C23.3 33.7 21.5 34.6 19.6 35.3C17.7 36.1 14.7 36.7 13.5 37.3C12.7 37.6 12.3 38.2 12.0 38.6Z";

const DEFAULT_COLORS: ProductColor[] = [
  { name: "Persimmon", swatch: "#e4572e", paint: "#e4572e", wash: "#fbe3d6" },
  {
    name: "Moss",
    swatch: "#66794a",
    paint: "#66794a",
    wash: "#e6ead8",
    stock: 3,
  },
  { name: "Harbour", swatch: "#2f5d8a", paint: "#2f5d8a", wash: "#dbe7f1" },
  {
    name: "Blush",
    swatch: "#e7a6a0",
    paint: "#e7a6a0",
    wash: "#f9e6e3",
    stock: 0,
  },
  { name: "Chalk", swatch: "#f4f3f0" },
];

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(currency: string, locale: string) {
  const isCode = CURRENCY_CODE.test(currency);
  const format = (value: number) => {
    // Whole amounts drop the cents.
    const digits = Number.isInteger(value) ? { minimumFractionDigits: 0 } : {};
    return isCode
      ? new Intl.NumberFormat(locale, {
          style: "currency",
          currency,
          ...digits,
        }).format(value)
      : `${currency}${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, ...digits }).format(value)}`;
  };
  return format;
}

/** A line of text that changes in place. */
function Swap({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
          exit={{ opacity: 0, y: -5 }}
          initial={{ opacity: 0, y: 5 }}
          key={id}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The photo in one color: its own shot, or paint over the main one. */
function Shot({
  alt,
  clip,
  color,
  image,
}: {
  alt: string;
  clip?: string;
  color: ProductColor;
  image: string;
}) {
  const src = color.image ?? image;
  const painted = color.paint && clip && !color.image;
  return (
    <>
      <Image alt={alt} className="object-cover" fill src={src} unoptimized />
      {color.wash && (
        <span
          className="absolute inset-0 mix-blend-multiply"
          style={{ backgroundColor: color.wash }}
        />
      )}
      {painted && (
        <span
          className="absolute inset-0 isolate"
          style={{ clipPath: `url(#${clip})` }}
        >
          {/* More contrast than the photo, so the paint keeps its shading. */}
          <Image
            alt=""
            className="object-cover brightness-[0.96] contrast-[1.9]"
            fill
            src={src}
            unoptimized
          />
          <span
            className="absolute inset-0 mix-blend-multiply"
            style={{ backgroundColor: color.paint }}
          />
          <span className="absolute inset-0 bg-[radial-gradient(60%_40%_at_50%_30%,rgba(255,255,255,0.22),transparent)]" />
          <span className="absolute inset-0 bg-[radial-gradient(48%_16%_at_50%_70%,rgba(255,255,255,0.16),transparent)]" />
        </span>
      )}
    </>
  );
}

function stockLine(color: ProductColor, shipping: string, soldOut: string) {
  if (color.stock === 0) {
    return soldOut;
  }
  return color.stock !== undefined && color.stock < 5
    ? `Only ${color.stock} left`
    : shipping;
}

function Swatch({
  color,
  selected,
}: {
  color: ProductColor;
  selected: boolean;
}) {
  return (
    <span
      className={cn(
        "relative size-7 overflow-hidden rounded-full ring-offset-2 ring-offset-white transition-shadow duration-200 dark:ring-offset-zinc-900",
        selected
          ? "ring-2 ring-zinc-900 dark:ring-white"
          : "ring-1 ring-transparent group-hover:ring-zinc-300 dark:group-hover:ring-zinc-600"
      )}
      style={{ backgroundColor: color.swatch }}
    >
      <span className="absolute inset-0 rounded-full border border-black/10" />
      {color.stock === 0 && (
        <span className="absolute top-1/2 left-1/2 h-[1.5px] w-10 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white" />
      )}
    </span>
  );
}

/**
 * A product card where the color floods the photo, out from the swatch you
 * picked. One photo can do every color: the paint goes over it, so the light
 * and the shadows stay.
 */
export default function ProductCard({
  name = "Shell armchair",
  price = 240,
  compareAt,
  image = PHOTO,
  cutout = SHELL,
  colors = DEFAULT_COLORS,
  defaultColor,
  shipping = "In stock, ships tomorrow",
  soldOut = "Back in February",
  defaultSaved = false,
  currency = "USD",
  locale = "en-US",
  onColorChange,
  onAddToBag,
  onNotify,
  onSavedChange,
  className,
  ...props
}: ProductCardProps) {
  const clip = useId().replace(/[^\w-]/g, "");
  const [picked, setPicked] = useState(() =>
    Math.max(
      0,
      colors.findIndex((color) => color.name === defaultColor)
    )
  );
  // The photo on top, plus whatever it's still covering.
  const [layers, setLayers] = useState([{ key: 0, index: picked, x: 50 }]);
  const [saved, setSaved] = useState(defaultSaved);
  const [done, setDone] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const swatches = useRef<(HTMLButtonElement | null)[]>([]);
  const nextKey = useRef(1);

  const money = moneyFormatter(currency, locale);
  const color = colors[picked] ?? colors[0];
  const inStock = color?.stock !== 0;

  const pick = (index: number) => {
    if (index === picked) {
      return;
    }
    const box = frame.current?.getBoundingClientRect();
    const dot = swatches.current[index]?.getBoundingClientRect();
    const x =
      box && dot
        ? ((dot.left + dot.width / 2 - box.left) / box.width) * 100
        : 50;
    const key = nextKey.current;
    nextKey.current += 1;
    setPicked(index);
    setDone(false);
    setLayers((all) => [...all.slice(-2), { key, index, x }]);
    onColorChange?.(colors[index]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      event.key
    ];
    if (step) {
      event.preventDefault();
      const next = (picked + step + colors.length) % colors.length;
      swatches.current[next]?.focus();
      pick(next);
    }
  };

  /** Once a color has covered the frame, the ones under it can go. */
  const settle = (key: number) =>
    setLayers((all) => {
      const at = all.findIndex((layer) => layer.key === key);
      return at > 0 ? all.slice(at) : all;
    });

  const press = () => {
    if (!color || done) {
      return;
    }
    setDone(true);
    if (inStock) {
      onAddToBag?.(color);
    } else {
      onNotify?.(color);
    }
  };

  const idle = inStock ? "Add to bag" : "Email me when it's back";
  const finished = inStock ? "In your bag" : "We'll email you";

  return (
    <MotionConfig reducedMotion="user">
      <article
        {...props}
        className={cn(
          "relative w-full max-w-[340px] rounded-[28px] bg-white p-2 text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10",
          className
        )}
      >
        <svg aria-hidden="true" className="absolute size-0">
          <clipPath clipPathUnits="objectBoundingBox" id={clip}>
            <path d={cutout} transform="scale(0.01)" />
          </clipPath>
        </svg>
        <div
          className="relative isolate aspect-square overflow-hidden rounded-[20px] bg-zinc-100 dark:bg-zinc-800"
          ref={frame}
        >
          {layers.map((layer, i) => {
            const shown = colors[layer.index];
            return shown ? (
              <motion.div
                animate={{ clipPath: `circle(150% at ${layer.x}% 112%)` }}
                aria-hidden={i < layers.length - 1}
                className="absolute inset-0 isolate"
                initial={
                  layer.key === 0
                    ? false
                    : { clipPath: `circle(0% at ${layer.x}% 112%)` }
                }
                key={layer.key}
                onAnimationComplete={() => settle(layer.key)}
                transition={{ duration: 0.75, ease: [0.5, 0, 0.1, 1] }}
              >
                <Shot
                  alt={`${name} in ${shown.name}`}
                  clip={clip}
                  color={shown}
                  image={image}
                />
              </motion.div>
            ) : null;
          })}
          <button
            aria-label="Save for later"
            aria-pressed={saved}
            className={cn(
              "absolute top-3 right-3 flex size-10 items-center justify-center rounded-full bg-white text-zinc-900 shadow-sm transition-colors after:absolute after:-inset-1 hover:bg-zinc-100",
              "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/50"
            )}
            onClick={() => {
              setSaved(!saved);
              onSavedChange?.(!saved);
            }}
            type="button"
          >
            <Heart
              aria-hidden="true"
              className={cn(
                "size-[18px] transition-[fill,color] duration-200",
                saved ? "fill-rose-500 text-rose-500" : "fill-transparent"
              )}
              strokeWidth={1.75}
            />
          </button>
        </div>

        <div className="px-3 pt-4 pb-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="min-w-0 truncate font-semibold text-[17px] tracking-tight">
              {name}
            </h3>
            <p className="flex shrink-0 items-baseline gap-1.5 font-medium text-[17px] tabular-nums tracking-tight">
              {compareAt !== undefined && (
                <s className="font-normal text-[14px] text-zinc-500 dark:text-zinc-400">
                  <span className="sr-only">Was </span>
                  {money(compareAt)}
                </s>
              )}
              {money(price)}
            </p>
          </div>
          {color && (
            <p
              aria-live="polite"
              className="mt-0.5 flex h-5 text-[13px] text-zinc-500 dark:text-zinc-400"
            >
              <Swap id={color.name}>
                {color.name} · {stockLine(color, shipping, soldOut)}
              </Swap>
            </p>
          )}

          <div
            aria-label="Color"
            className="mt-3.5 -ml-1.5 flex flex-wrap"
            role="radiogroup"
          >
            {colors.map((item, i) => (
              // biome-ignore lint/a11y/useSemanticElements: swatches acting as a radio group, with arrow keys handled here
              <button
                aria-checked={i === picked}
                aria-label={
                  item.stock === 0 ? `${item.name}, sold out` : item.name
                }
                className={cn(
                  "group flex size-10 items-center justify-center rounded-full",
                  FOCUS
                )}
                key={item.name}
                onClick={() => pick(i)}
                onKeyDown={onKeyDown}
                ref={(el) => {
                  swatches.current[i] = el;
                }}
                role="radio"
                tabIndex={i === picked ? 0 : -1}
                type="button"
              >
                <Swatch color={item} selected={i === picked} />
              </button>
            ))}
          </div>

          <button
            className={cn(
              "mt-3.5 flex h-12 w-full items-center justify-center rounded-[14px] font-medium text-[15px] transition-colors",
              inStock
                ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                : "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15",
              FOCUS,
              "focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900"
            )}
            onClick={press}
            type="button"
          >
            <Swap id={done ? finished : idle}>
              {done && <Check aria-hidden="true" className="size-4" />}
              {done ? finished : idle}
            </Swap>
          </button>
        </div>
      </article>
    </MotionConfig>
  );
}

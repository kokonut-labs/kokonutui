"use client";

import { Check, ImagePlus } from "lucide-react";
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
import { clamp, inkOn, type Rgb, rgbToOklch, toHex } from "./color";

/** The photo is read at this width; one of its pixels is one loupe square. */
const READ = 480;
const LOUPE = 104;
const SQUARES = 13;

interface Pin {
  x: number;
  y: number;
  rgb: Rgb;
}

export interface ColorPickerProps
  extends Omit<ComponentProps<"div">, "onChange"> {
  /** Any image served with CORS headers, or a file URL. */
  src?: string;
  alt?: string;
  /** How many colors to find. */
  count?: number;
  onValueChange?: (colors: string[]) => void;
}

const lab = (rgb: Rgb) => {
  const [l, c, h] = rgbToOklch(rgb);
  const rad = (h * Math.PI) / 180;
  return [l, c * Math.cos(rad), c * Math.sin(rad), c];
};

type Lab = ReturnType<typeof lab>;
interface Swatch {
  at: Lab;
  n: number;
  rgb: Rgb;
  x: number;
  y: number;
}

/** Counts the photo's colors, rounded so near ones land together. */
function swatchesIn({ data, width, height }: ImageData): Swatch[] {
  const cells = new Map<string, Swatch>();
  // Away from the edges, where a pin would hang off the photo.
  for (let y = 30; y < height - 30; y += 6) {
    for (let x = 30; x < width - 30; x += 6) {
      const i = (y * width + x) * 4;
      const rgb: Rgb = [data[i], data[i + 1], data[i + 2]];
      const key = rgb.map((n) => Math.round(n / 24)).join();
      const cell = cells.get(key);
      if (cell) {
        cell.n += 1;
      } else {
        cells.set(key, { n: 1, x, y, rgb, at: lab(rgb) });
      }
    }
  }
  return [...cells.values()];
}

/** How much a color adds to the ones already picked. */
function worth(item: Swatch, picked: Swatch[]) {
  const vivid = item.n ** 0.3 * (0.35 + item.at[3] * 5);
  if (picked.length === 0) {
    return vivid;
  }
  const gap = Math.min(
    ...picked.map(({ at }) =>
      Math.hypot(
        (item.at[0] - at[0]) * 0.8,
        (item.at[1] - at[1]) * 2,
        (item.at[2] - at[2]) * 2
      )
    )
  );
  const apart = Math.min(
    ...picked.map((pin) => Math.hypot(pin.x - item.x, pin.y - item.y))
  );
  return gap * vivid * (apart < 46 ? 0.1 : 1);
}

/**
 * Finds colors that stand for the photo: each pick is the one furthest from
 * the ones before it, with vivid and common colors ahead of rare grey ones.
 */
function findPins(data: ImageData, count: number): Pin[] {
  const pool = swatchesIn(data);
  const pins: Swatch[] = [];
  while (pins.length < Math.min(count, pool.length)) {
    const scores = pool.map((item) => worth(item, pins));
    pins.push(pool[scores.indexOf(Math.max(...scores))]);
  }
  return pins
    .sort((a, b) => a.x - b.x)
    .map(({ x, y, rgb }) => ({ x: x / data.width, y: y / data.height, rgb }));
}

/**
 * Colors taken from a photo. Five pins find them for you; drag one and a
 * loupe shows the exact pixel under it.
 */
export default function ColorPicker({
  src = "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=960&q=80&auto=format&fit=crop&h=640",
  alt = "Flowers in a field",
  count = 5,
  onValueChange,
  className,
  ...props
}: ColorPickerProps) {
  const [url, setUrl] = useState(src);
  const [pins, setPins] = useState<Pin[]>([]);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());
  const pixels = useRef<HTMLCanvasElement | null>(null);
  const loupeRef = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const blob = useRef<string | null>(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (blob.current) {
        URL.revokeObjectURL(blob.current);
      }
    },
    []
  );

  useEffect(() => {
    let live = true;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (!live) {
        return;
      }
      // Cropped the way object-cover shows it: 3 by 2, from the middle.
      const canvas = document.createElement("canvas");
      canvas.width = READ;
      canvas.height = (READ * 2) / 3;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      const scale = Math.max(
        canvas.width / image.naturalWidth,
        canvas.height / image.naturalHeight
      );
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      context?.drawImage(
        image,
        (canvas.width - w) / 2,
        (canvas.height - h) / 2,
        w,
        h
      );
      try {
        const data = context?.getImageData(0, 0, canvas.width, canvas.height);
        if (data) {
          pixels.current = canvas;
          setPins(findPins(data, count));
          setActive(0);
          setFailed(false);
        }
      } catch {
        // The server sent no CORS headers, so the pixels can't be read.
        setFailed(true);
      }
    };
    image.onerror = () => live && setFailed(true);
    image.src = url;
    return () => {
      live = false;
    };
  }, [url, count]);

  const read = (x: number, y: number): Rgb => {
    const canvas = pixels.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    if (!(canvas && context)) {
      return [0, 0, 0];
    }
    const [r, g, b] = context.getImageData(
      Math.min(canvas.width - 1, Math.floor(x * canvas.width)),
      Math.min(canvas.height - 1, Math.floor(y * canvas.height)),
      1,
      1
    ).data;
    return [r, g, b];
  };

  const place = (index: number, x: number, y: number) => {
    const next = pins.map((pin, i) =>
      i === index ? { x, y, rgb: read(x, y) } : pin
    );
    setPins(next);
    onValueChange?.(next.map((pin) => toHex(pin.rgb)));
  };

  const at = (event: PointerEvent) => {
    const box = photoRef.current?.getBoundingClientRect();
    return box
      ? {
          x: clamp((event.clientX - box.left) / box.width, 0, 0.999),
          y: clamp((event.clientY - box.top) / box.height, 0, 0.999),
        }
      : { x: 0, y: 0 };
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (pins.length === 0) {
      return;
    }
    const point = at(event);
    const box = event.currentTarget.getBoundingClientRect();
    // Grab the pin under the pointer, or bring the selected one here.
    const near = pins.findIndex(
      (pin) =>
        Math.hypot(
          (pin.x - point.x) * box.width,
          (pin.y - point.y) * box.height
        ) < 24
    );
    const index = near === -1 ? active : near;
    event.currentTarget.setPointerCapture(event.pointerId);
    setActive(index);
    setDragging(true);
    if (near === -1) {
      place(index, point.x, point.y);
    }
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = (event.shiftKey ? 10 : 1) / READ;
    const by: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step * 1.5],
      ArrowDown: [0, step * 1.5],
    };
    const d = by[event.key];
    if (d) {
      event.preventDefault();
      setActive(index);
      place(
        index,
        clamp(pins[index].x + d[0], 0, 0.999),
        clamp(pins[index].y + d[1], 0, 0.999)
      );
    }
  };

  const pin = pins[active];

  // The loupe: 13 by 13 real pixels, drawn hard-edged.
  useEffect(() => {
    const canvas = loupeRef.current;
    const source = pixels.current;
    const context = canvas?.getContext("2d");
    if (!(dragging && canvas && source && context && pin)) {
      return;
    }
    const half = Math.floor(SQUARES / 2);
    context.imageSmoothingEnabled = false;
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      source,
      Math.floor(pin.x * source.width) - half,
      Math.floor(pin.y * source.height) - half,
      SQUARES,
      SQUARES,
      0,
      0,
      canvas.width,
      canvas.height
    );
  }, [dragging, pin]);

  const copy = async (index: number) => {
    setActive(index);
    try {
      await navigator.clipboard.writeText(toHex(pins[index].rgb));
    } catch {
      return;
    }
    setCopied(index);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-sm rounded-[30px] border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900",
        className
      )}
    >
      <div
        className="relative aspect-[3/2] cursor-crosshair touch-none select-none rounded-[22px] bg-zinc-100 dark:bg-zinc-800"
        onPointerCancel={() => setDragging(false)}
        onPointerDown={onDown}
        onPointerMove={(event) => {
          if (dragging) {
            const point = at(event);
            place(active, point.x, point.y);
          }
        }}
        onPointerUp={() => setDragging(false)}
        ref={photoRef}
      >
        {/* biome-ignore lint/performance/noImgElement: the same file is read pixel by pixel */}
        <img
          alt={alt}
          className="absolute inset-0 size-full rounded-[22px] object-cover outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
          crossOrigin="anonymous"
          draggable={false}
          height={256}
          src={url}
          width={384}
        />
        {pins.map((item, i) => (
          <button
            aria-label={`Color ${i + 1}, ${toHex(item.rgb)}. Move with the arrow keys`}
            className="absolute size-0 outline-none [&:focus-visible>span]:ring-4 [&:focus-visible>span]:ring-white/60"
            key={`pin-${i.toString()}`}
            onFocus={() => setActive(i)}
            onKeyDown={(event) => onKeyDown(event, i)}
            style={{
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              zIndex: i === active ? 2 : 1,
            }}
            type="button"
          >
            <span
              className={cn(
                "absolute rounded-full border-white shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_2px_8px_rgb(0_0_0/0.35)] transition-[width,height,margin] duration-150 ease-out",
                i === active
                  ? "-mt-[15px] -ml-[15px] size-[30px] border-[3px]"
                  : "-mt-2.5 -ml-2.5 size-5 border-2"
              )}
              style={{ backgroundColor: toHex(item.rgb) }}
            />
          </button>
        ))}
        <AnimatePresence>
          {dragging && pin && (
            <motion.div
              animate={{ opacity: 1, scale: 1 }}
              className="pointer-events-none absolute z-10 size-0"
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.1 } }}
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.7 }}
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            >
              <span
                className="absolute flex items-center justify-center rounded-full p-[6px] shadow-[0_0_0_1px_rgb(0_0_0/0.2),0_12px_28px_-8px_rgb(0_0_0/0.55)]"
                style={{
                  width: LOUPE,
                  height: LOUPE,
                  left: -LOUPE / 2,
                  // Above the finger, or below it near the top edge.
                  top: pin.y < 0.42 ? 26 : -LOUPE - 26,
                  backgroundColor: toHex(pin.rgb),
                }}
              >
                <canvas
                  className="size-full rounded-full"
                  height={SQUARES * 8}
                  ref={loupeRef}
                  width={SQUARES * 8}
                />
                <span className="absolute size-2.5 rounded-[2px] shadow-[0_0_0_1.5px_#fff,0_0_0_2.5px_rgb(0_0_0/0.5)]" />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-2 flex h-[72px] gap-1.5">
        {Array.from({ length: count }, (_, i) => {
          const item = pins[i];
          const isActive = i === active;
          return (
            <motion.button
              animate={{ flexGrow: isActive && item ? 2.6 : 1 }}
              aria-label={item ? `Copy ${toHex(item.rgb)}` : "Finding a color"}
              className="relative min-w-0 basis-0 overflow-hidden rounded-xl bg-zinc-100 outline-none first:rounded-bl-[22px] last:rounded-br-[22px] focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset dark:bg-zinc-800 dark:focus-visible:ring-white"
              disabled={!item}
              initial={false}
              key={`swatch-${i.toString()}`}
              onClick={() => copy(i)}
              style={
                item
                  ? {
                      backgroundColor: toHex(item.rgb),
                      color: inkOn(item.rgb, 4),
                    }
                  : undefined
              }
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: "spring", duration: 0.35, bounce: 0.1 }
              }
              type="button"
            >
              {item && isActive && (
                <motion.span
                  animate={{ opacity: 1 }}
                  className="absolute bottom-3 left-3.5 flex items-center gap-1.5 whitespace-nowrap font-medium text-[14px] tabular-nums"
                  initial={{ opacity: 0 }}
                  transition={{ duration: 0.15, delay: reduceMotion ? 0 : 0.1 }}
                >
                  {copied === i && (
                    <Check aria-hidden className="size-3.5" strokeWidth={3} />
                  )}
                  {copied === i ? "Copied" : toHex(item.rgb)}
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="flex h-11 items-center justify-between pt-1.5 pr-1 pl-3 text-[13px] text-zinc-500 dark:text-zinc-400">
        <span aria-live="polite">
          {failed ? "This photo can't be read" : "Drag a pin to move it"}
        </span>
        <label className="relative flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 font-medium text-zinc-900 transition-colors duration-150 focus-within:ring-2 focus-within:ring-zinc-400 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800">
          <ImagePlus aria-hidden className="size-4" />
          Your photo
          <input
            accept="image/*"
            className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                if (blob.current) {
                  URL.revokeObjectURL(blob.current);
                }
                blob.current = URL.createObjectURL(file);
                setUrl(blob.current);
              }
            }}
            type="file"
          />
        </label>
      </div>
    </div>
  );
}

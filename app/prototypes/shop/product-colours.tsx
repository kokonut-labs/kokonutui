"use client";

import { Heart } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, FOCUS, INK, MUTED, PHOTOS, photo, Swap, Tick } from "./shared";

/** Outline of the chair's shell on the photo, on a 100 × 100 grid. */
const SHELL =
  "M12.0 38.6C11.7 39.0 11.6 39.3 11.7 39.8C11.7 40.8 12.3 42.9 12.4 45.0C12.5 48.0 12.5 54.8 12.6 57.7C12.7 59.6 12.8 61.1 13.0 62.5C13.2 64.0 13.4 65.3 13.6 66.4C13.9 67.6 14.3 68.6 14.7 69.6C15.2 70.5 15.7 71.2 16.3 72.0C17.0 72.7 17.9 73.5 18.7 74.1C19.6 74.7 20.7 75.2 21.5 75.5C22.3 75.9 22.8 76.1 23.6 76.3C24.9 76.6 26.8 77.2 28.9 77.5C32.2 77.9 39.5 78.6 43.6 78.8C47.6 79.1 49.7 79.1 53.6 79.0C57.4 78.9 63.5 78.6 66.8 78.3C69.3 78.1 71.4 77.6 73.1 77.2C74.6 76.9 75.8 76.4 76.8 76.0C77.7 75.6 78.3 75.3 79.0 74.9C79.7 74.5 80.3 74.1 80.8 73.6C81.3 73.2 81.7 72.9 82.1 72.2C82.6 71.5 83.5 70.1 83.9 69.0C84.4 67.9 84.6 67.0 84.9 65.7C85.2 64.4 85.4 63.1 85.5 61.3C85.8 57.8 86.1 48.0 86.4 44.6C86.5 43.0 87.1 41.6 87.2 40.7C87.3 40.2 87.2 39.7 87.0 39.4C86.9 39.1 86.7 38.9 86.5 38.6C86.2 38.4 86.0 38.2 85.6 38.0C84.3 37.5 80.5 36.4 78.6 35.6C77.0 34.9 75.8 34.3 74.6 33.5C73.4 32.7 72.5 32.0 71.3 30.9C69.6 29.4 66.1 25.8 64.6 24.4C63.7 23.7 63.1 23.3 62.3 22.8C61.5 22.3 60.9 21.9 59.9 21.5C58.8 21.1 57.3 20.6 55.7 20.3C54.0 20.0 51.8 19.8 50.0 19.7C48.2 19.7 46.5 19.8 44.9 20.0C43.2 20.3 41.5 20.7 40.3 21.1C39.3 21.4 38.6 21.8 37.8 22.2C37.0 22.7 36.4 23.0 35.6 23.7C34.1 25.0 30.4 28.5 28.6 30.0C27.2 31.2 26.3 31.9 24.8 32.8C23.3 33.7 21.5 34.6 19.6 35.3C17.7 36.1 14.7 36.7 13.5 37.3C12.7 37.6 12.3 38.2 12.0 38.6Z";

interface Colour {
  name: string;
  /** Paint on the shell. Chalk is the photo as shot. */
  paint: string | null;
  swatch: string;
  /** Pale wash over the wall behind. */
  wall: string;
  stock: number;
}

const COLOURS: Colour[] = [
  {
    name: "Persimmon",
    paint: "#e4572e",
    swatch: "#e4572e",
    wall: "#fbe3d6",
    stock: 12,
  },
  {
    name: "Moss",
    paint: "#66794a",
    swatch: "#66794a",
    wall: "#e6ead8",
    stock: 3,
  },
  {
    name: "Harbour",
    paint: "#2f5d8a",
    swatch: "#2f5d8a",
    wall: "#dbe7f1",
    stock: 8,
  },
  {
    name: "Blush",
    paint: "#e7a6a0",
    swatch: "#e7a6a0",
    wall: "#f9e6e3",
    stock: 0,
  },
  { name: "Chalk", paint: null, swatch: "#f4f3f0", wall: "#ffffff", stock: 20 },
];

/**
 * One photo, every colour. The shell is painted over the real photo, so the
 * light and the shadows stay, and a new colour floods out from its swatch.
 */
export function ProductColours() {
  const id = useId().replace(/:/g, "");
  const [picked, setPicked] = useState(0);
  const [layers, setLayers] = useState([{ key: 0, colour: 0, x: 50 }]);
  const [saved, setSaved] = useState(false);
  const [added, setAdded] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const swatches = useRef<(HTMLButtonElement | null)[]>([]);
  const nextKey = useRef(1);
  const colour = COLOURS[picked];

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
    setAdded(false);
    setLayers((all) => [...all.slice(-2), { key, colour: index, x }]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      event.key
    ];
    if (step) {
      event.preventDefault();
      const next = (picked + step + COLOURS.length) % COLOURS.length;
      swatches.current[next]?.focus();
      pick(next);
    }
  };

  let stock = "In stock, ships tomorrow";
  if (colour.stock === 0) {
    stock = "Back in February";
  } else if (colour.stock < 5) {
    stock = `Only ${colour.stock} left`;
  }

  return (
    <article className={cn("w-full max-w-[340px] rounded-[28px] p-2", CARD)}>
      <svg aria-hidden="true" className="absolute size-0">
        <clipPath clipPathUnits="objectBoundingBox" id={id}>
          <path d={SHELL} transform="scale(0.01)" />
        </clipPath>
      </svg>
      <div
        className="relative isolate aspect-square overflow-hidden rounded-[20px] bg-zinc-100"
        ref={frame}
      >
        {layers.map((layer, i) => (
          <motion.div
            animate={{ clipPath: `circle(150% at ${layer.x}% 112%)` }}
            className="absolute inset-0 isolate"
            initial={
              i === 0 && layer.key === 0
                ? false
                : { clipPath: `circle(0% at ${layer.x}% 112%)` }
            }
            key={layer.key}
            onAnimationComplete={() =>
              setLayers((all) => {
                const at = all.findIndex((l) => l.key === layer.key);
                return at > 0 ? all.slice(at) : all;
              })
            }
            transition={{ duration: 0.75, ease: [0.5, 0, 0.1, 1] }}
          >
            <Painted clip={id} colour={COLOURS[layer.colour]} />
          </motion.div>
        ))}
        <button
          aria-label={saved ? "Remove from saved" : "Save for later"}
          aria-pressed={saved}
          className={cn(
            "absolute top-3 right-3 flex size-10 items-center justify-center rounded-full bg-white text-zinc-900 shadow-sm transition-colors hover:bg-zinc-100",
            FOCUS
          )}
          onClick={() => setSaved((on) => !on)}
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
          <h3 className="font-semibold text-[17px] tracking-tight">
            Shell armchair
          </h3>
          <p className="font-medium text-[17px] tabular-nums tracking-tight">
            $240
          </p>
        </div>
        <p className={cn("mt-0.5 flex h-5 gap-1 text-[13px]", MUTED)}>
          <Swap id={colour.name}>
            {colour.name} · {stock}
          </Swap>
        </p>

        <div
          aria-label="Colour"
          className="mt-3.5 -ml-1 flex"
          role="radiogroup"
        >
          {COLOURS.map((c, i) => (
            // biome-ignore lint/a11y/useSemanticElements: swatches acting as a radio group, with arrow keys handled here
            <button
              aria-checked={i === picked}
              aria-label={c.stock ? c.name : `${c.name}, sold out`}
              className={cn(
                "group flex size-10 items-center justify-center rounded-full",
                FOCUS
              )}
              key={c.name}
              onClick={() => pick(i)}
              onKeyDown={onKeyDown}
              ref={(el) => {
                swatches.current[i] = el;
              }}
              role="radio"
              tabIndex={i === picked ? 0 : -1}
              type="button"
            >
              <span
                className={cn(
                  "relative size-7 overflow-hidden rounded-full ring-offset-2 ring-offset-white transition-shadow duration-200 dark:ring-offset-zinc-900",
                  i === picked
                    ? "ring-2 ring-zinc-900 dark:ring-white"
                    : "ring-1 ring-transparent group-hover:ring-zinc-300 dark:group-hover:ring-zinc-600"
                )}
                style={{
                  backgroundColor: c.swatch,
                  boxShadow: undefined,
                }}
              >
                <span className="absolute inset-0 rounded-full border border-black/10" />
                {c.stock === 0 && (
                  <span className="absolute top-1/2 left-1/2 h-[1.5px] w-10 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white" />
                )}
              </span>
            </button>
          ))}
        </div>

        <button
          className={cn(
            "mt-3.5 flex h-12 w-full items-center justify-center rounded-[14px] font-medium text-[15px] transition-colors",
            colour.stock
              ? INK
              : "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15",
            FOCUS
          )}
          onClick={() => setAdded(true)}
          type="button"
        >
          <Swap id={`${added}-${colour.stock > 0}`}>
            {added && <Tick />}
            {colour.stock > 0 && (added ? "In your bag" : "Add to bag")}
            {colour.stock === 0 &&
              (added ? "We'll email you" : "Email me when it's back")}
          </Swap>
        </button>
      </div>
    </article>
  );
}

function Painted({ clip, colour }: { clip: string; colour: Colour }) {
  const src = photo(PHOTOS.shell, 960, 960);
  return (
    <>
      <Image
        alt={`Shell armchair in ${colour.name}`}
        className="object-cover"
        fill
        src={src}
        unoptimized
      />
      <span
        className="absolute inset-0 mix-blend-multiply"
        style={{ backgroundColor: colour.wall }}
      />
      {colour.paint ? (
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
            style={{ backgroundColor: colour.paint }}
          />
          <span className="absolute inset-0 bg-[radial-gradient(60%_40%_at_50%_30%,rgba(255,255,255,0.22),transparent)]" />
          <span className="absolute inset-0 bg-[radial-gradient(48%_16%_at_50%_70%,rgba(255,255,255,0.16),transparent)]" />
        </span>
      ) : null}
    </>
  );
}

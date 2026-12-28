"use client";

/**
 * @author: @dorianbaffier
 * @description: Masonry Gallery
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  useId,
  useMemo,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface GalleryPhoto {
  src: string;
  alt: string;
  /** Width over height. Any shape works. */
  ratio: number;
  /** The filter it belongs to. */
  group: string;
  /** Shown on the photo once it is open. */
  title?: string;
}

export interface MasonryGalleryProps
  extends Omit<ComponentProps<"div">, "children"> {
  photos?: GalleryPhoto[];
  /** Columns when there is room. Under 480px it is always two. */
  columns?: number;
  /** The first filter's label, which shows every photo. */
  allLabel?: string;
  defaultGroup?: string;
  onGroupChange?: (group: string | null) => void;
  onOpenChange?: (photo: GalleryPhoto | null) => void;
}

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=800&fit=crop&auto=format&q=75`;

const DEMO_PHOTOS: GalleryPhoto[] = [
  {
    src: unsplash("1501785888041-af3ef285b470"),
    alt: "A rowing boat on a green lake below cliffs",
    ratio: 1.5,
    group: "Nature",
    title: "Lago di Braies",
  },
  {
    src: unsplash("1538485399081-7191377e8241"),
    alt: "A street of neon signs at night",
    ratio: 0.65,
    group: "City",
    title: "Seoul, after rain",
  },
  {
    src: unsplash("1484723091739-30a097e8f929"),
    alt: "French toast with banana and blueberries",
    ratio: 0.77,
    group: "Food",
    title: "Sunday toast",
  },
  {
    src: unsplash("1531123897727-8f129e1688ce"),
    alt: "A person in a patterned jacket with a white collar",
    ratio: 0.67,
    group: "People",
    title: "Portrait, no. 4",
  },
  {
    src: unsplash("1478436127897-769e1b3f0f36"),
    alt: "A path through red wooden gates",
    ratio: 1.5,
    group: "City",
    title: "Fushimi Inari",
  },
  {
    src: unsplash("1500530855697-b586d89ba3ee"),
    alt: "An empty road into red hills",
    ratio: 0.67,
    group: "Nature",
    title: "Valley of Fire",
  },
  {
    src: unsplash("1546069901-ba9599a7e63c"),
    alt: "A bowl of salmon, corn and greens",
    ratio: 1,
    group: "Food",
    title: "Lunch bowl",
  },
  {
    src: unsplash("1490806843957-31f4c9a91c65"),
    alt: "Mount Fuji framed by cherry blossom",
    ratio: 1.5,
    group: "Nature",
    title: "Fuji in April",
  },
  {
    src: unsplash("1517841905240-472988babdf9"),
    alt: "A person in a denim jacket against a blue wall",
    ratio: 0.67,
    group: "People",
    title: "Blue on blue",
  },
  {
    src: unsplash("1518005020951-eccb494ad742"),
    alt: "Curved white balconies against the sky",
    ratio: 0.78,
    group: "City",
    title: "Between two towers",
  },
  {
    src: unsplash("1441974231531-c6227db76b6e"),
    alt: "Low sun through a pine forest",
    ratio: 1.5,
    group: "Nature",
    title: "Last light",
  },
  {
    src: unsplash("1509042239860-f550ce710b93"),
    alt: "Three coffees among plants",
    ratio: 0.67,
    group: "Food",
    title: "Three flat whites",
  },
  {
    src: unsplash("1534528741775-53994a69daeb"),
    alt: "A person in a dark top against a violet wall",
    ratio: 0.8,
    group: "People",
    title: "Violet hour",
  },
];

/** Where a photo sits, counted in columns. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Packed {
  boxes: Map<number, Box>;
  height: number;
  cost: number;
  /** Whether every column ends on the same line. */
  flat: boolean;
}

/** How far a photo may be cropped so that the columns end together. */
const LOOSEST = 1.45;
/** An open photo is two columns wide, and never taller than this many. */
const TALLEST = 2.3;

interface Column {
  /** Photos above the open one, or all of them when it isn't in this column. */
  above: number[];
  below: number[];
  floor: number;
  height: number;
}

const shortest = (columns: Column[]) =>
  columns.reduce(
    (best, column, i) =>
      column.height < columns[best].height - 0.001 ? i : best,
    0
  );

/** Stacks `items` from `from` to `to`, each cropped by the same share. */
function stack(
  boxes: Map<number, Box>,
  items: number[],
  heights: number[],
  { x, from, to }: { x: number; from: number; to: number }
) {
  const natural = items.reduce((sum, i) => sum + heights[i], 0);
  const scale = natural > 0 ? (to - from) / natural : 1;
  let y = from;
  for (const i of items) {
    const h = heights[i] * scale;
    boxes.set(i, { x, y, w: 1, h });
    y += h;
  }
  return Math.abs(Math.log(scale));
}

/**
 * Drops each photo in the shortest column, then crops every column a little
 * so they all end on one line. `open` takes two columns, after `lead` photos,
 * starting at column `at`.
 */
function place(
  shown: number[],
  heights: number[],
  count: number,
  open?: { photo: number; lead: number; at: number }
): Packed {
  const columns: Column[] = Array.from({ length: count }, () => ({
    above: [],
    below: [],
    floor: 0,
    height: 0,
  }));
  const boxes = new Map<number, Box>();
  const rest = shown.filter((i) => i !== open?.photo);
  let cost = 0;
  const drop = () => {
    if (!open) {
      return;
    }
    const pair = [columns[open.at], columns[open.at + 1]];
    const top = (pair[0].height + pair[1].height) / 2;
    const tall = Math.min(TALLEST, heights[open.photo] * 2);
    boxes.set(open.photo, { x: open.at, y: top, w: 2, h: tall });
    for (const [side, column] of pair.entries()) {
      cost +=
        2 *
        stack(boxes, column.above, heights, {
          x: open.at + side,
          from: 0,
          to: top,
        });
      column.floor = top + tall;
      column.height = column.floor;
      // An empty column can't be stretched down to meet the photo.
      cost += column.above.length === 0 && top > 0.01 ? 9 : 0;
    }
  };
  rest.forEach((i, step) => {
    if (step === open?.lead) {
      drop();
    }
    const column = columns[shortest(columns)];
    (column.floor > 0 ? column.below : column.above).push(i);
    column.height += heights[i];
  });
  if (open && open.lead >= rest.length) {
    drop();
  }

  const mean = columns.reduce((sum, c) => sum + c.height, 0) / count;
  const fits = (from: number, to: number) => {
    const share = (mean - from) / (to - from);
    return share < LOOSEST && share > 1 / LOOSEST;
  };
  // With nothing under it, the open photo itself reaches for the line.
  const box = open && boxes.get(open.photo);
  const last =
    open &&
    box &&
    columns[open.at].below.length + columns[open.at + 1].below.length === 0;
  const flat = columns.every((c) => {
    if (c.floor > 0 && c.below.length === 0) {
      return last && fits(box.y, c.height);
    }
    return c.height > c.floor && fits(c.floor, c.height);
  });
  if (flat && last) {
    box.h = mean - box.y;
  }
  columns.forEach((column, x) => {
    cost += stack(
      boxes,
      column.floor > 0 ? column.below : column.above,
      heights,
      {
        x,
        from: column.floor,
        to: flat ? mean : column.height,
      }
    );
  });
  return {
    boxes,
    height: flat ? mean : Math.max(...columns.map((c) => c.height)),
    cost: cost + (flat ? 0 : 5),
    flat,
  };
}

/** The most columns these photos can fill evenly, so a few aren't lost. */
function fitting(shown: number[], heights: number[], most: number) {
  for (let count = most; count > 2; count--) {
    if (place(shown, heights, count).flat) {
      return count;
    }
  }
  return Math.min(most, 2);
}

/** The open photo goes where it disturbs the others least. */
function pack(
  shown: number[],
  heights: number[],
  count: number,
  open: number | null
) {
  const closed = place(shown, heights, count);
  if (open === null || count < 2) {
    return closed;
  }
  const from = shown.indexOf(open);
  const home = closed.boxes.get(open)?.x ?? 0;
  let best: Packed | undefined;
  for (let lead = 0; lead < shown.length; lead++) {
    for (let at = 0; at < count - 1; at++) {
      const tried = place(shown, heights, count, { photo: open, lead, at });
      tried.cost +=
        Math.abs(lead - from) * 0.12 +
        Math.min(Math.abs(at - home), Math.abs(at + 1 - home)) * 0.4;
      if (!best || tried.cost < best.cost) {
        best = tried;
      }
    }
  }
  return best ?? closed;
}

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-950";
const GLIDE = "duration-[650ms] ease-[cubic-bezier(0.32,0.72,0,1)]";

const cqw = (columns: number, count: number) =>
  `${((columns * 100) / count).toFixed(3)}cqw`;

/** The same box for both column counts; a container query picks one. */
function boxStyle(wide: Box, narrow: Box, columns: number) {
  return {
    "--x": cqw(wide.x, columns),
    "--y": cqw(wide.y, columns),
    "--w": cqw(wide.w, columns),
    "--h": cqw(wide.h, columns),
    "--nx": cqw(narrow.x, 2),
    "--ny": cqw(narrow.y, 2),
    "--nw": cqw(narrow.w, 2),
    "--nh": cqw(narrow.h, 2),
  } as CSSProperties;
}

function Filter({
  label,
  count,
  active,
  id,
  onPick,
  onHint,
}: {
  label: string;
  count: number;
  active: boolean;
  id: string;
  onPick: () => void;
  onHint: (on: boolean) => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "relative flex h-9 items-center gap-1.5 rounded-full px-3.5 font-medium text-[14px] transition-colors duration-200",
        active
          ? "text-white dark:text-zinc-900"
          : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
        FOCUS
      )}
      onClick={onPick}
      onPointerEnter={(event) => onHint(event.pointerType === "mouse")}
      onPointerLeave={() => onHint(false)}
      type="button"
    >
      {active && (
        <motion.span
          className="absolute inset-0 bg-zinc-900 dark:bg-zinc-100"
          layoutId={`${id}-filter`}
          style={{ borderRadius: 999 }}
          transition={{ type: "spring", duration: 0.45, bounce: 0.12 }}
        />
      )}
      <span className="relative">{label}</span>
      <span className="relative text-[12px] tabular-nums opacity-60">
        {count}
      </span>
    </button>
  );
}

/**
 * Photos of any shape in even columns that end on one line. Filter them and
 * the rest close ranks; press one and it takes two columns while its
 * neighbours make room.
 */
export default function MasonryGallery({
  photos = DEMO_PHOTOS,
  columns = 4,
  allLabel = "All",
  defaultGroup,
  onGroupChange,
  onOpenChange,
  className,
  ...props
}: MasonryGalleryProps) {
  const id = useId();
  const [group, setGroup] = useState<string | null>(defaultGroup ?? null);
  const [hint, setHint] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const groups = useMemo(
    () => [...new Set(photos.map((photo) => photo.group))],
    [photos]
  );
  const layout = useMemo(() => {
    const heights = photos.map((photo) => 1 / photo.ratio);
    const all = photos.map((_, i) => i);
    const shown = all.filter((i) => !group || photos[i].group === group);
    const count = fitting(shown, heights, columns);
    return {
      count,
      wide: pack(shown, heights, count, open),
      narrow: pack(shown, heights, 2, open),
      // A filtered photo leaves from, and comes back to, its place in All.
      wideRest: place(all, heights, columns).boxes,
      narrowRest: place(all, heights, 2).boxes,
    };
  }, [photos, group, open, columns]);

  const show = (index: number | null) => {
    setOpen(index);
    onOpenChange?.(index === null ? null : photos[index]);
  };
  const pick = (next: string | null) => {
    setGroup(next);
    setHint(null);
    onGroupChange?.(next);
    if (open !== null) {
      show(null);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div {...props} className={cn("w-full max-w-3xl", className)}>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box and legend */}
        <div
          aria-label="Filter photos"
          className="flex flex-wrap items-center gap-0.5"
          role="group"
        >
          {[null, ...groups].map((name) => (
            <Filter
              active={group === name}
              count={
                name
                  ? photos.filter((photo) => photo.group === name).length
                  : photos.length
              }
              id={id}
              key={name ?? ""}
              label={name ?? allLabel}
              onHint={(on) => setHint(on ? name : null)}
              onPick={() => pick(name)}
            />
          ))}
        </div>

        <div className="@container -mx-1 mt-3">
          <div
            className={cn(
              "relative @max-[480px]:h-(--nh) h-(--h) transition-[height] motion-reduce:transition-none",
              GLIDE
            )}
            style={
              {
                "--h": cqw(layout.wide.height, layout.count),
                "--nh": cqw(layout.narrow.height, 2),
              } as CSSProperties
            }
          >
            {photos.map((photo, i) => {
              const wide = layout.wide.boxes.get(i);
              const narrow = layout.narrow.boxes.get(i);
              const here = Boolean(wide);
              const isOpen = open === i;
              const faded = here && hint !== null && photo.group !== hint;
              return (
                <div
                  className={cn(
                    "absolute top-0 left-0 @max-[480px]:h-(--nh) h-(--h) @max-[480px]:w-(--nw) w-(--w) p-1 transition-[translate,width,height,opacity,scale] @max-[480px]:[translate:var(--nx)_var(--ny)] [translate:var(--x)_var(--y)] motion-reduce:transition-opacity",
                    GLIDE,
                    isOpen && "z-10",
                    here
                      ? "scale-100"
                      : "pointer-events-none scale-90 opacity-0",
                    faded && "opacity-25"
                  )}
                  inert={!here}
                  key={photo.src}
                  style={{
                    ...boxStyle(
                      wide ?? (layout.wideRest.get(i) as Box),
                      narrow ?? (layout.narrowRest.get(i) as Box),
                      wide ? layout.count : columns
                    ),
                    transitionDuration: here
                      ? "650ms, 650ms, 650ms, 300ms, 650ms"
                      : "650ms, 650ms, 650ms, 200ms, 300ms",
                  }}
                >
                  <button
                    aria-expanded={isOpen}
                    aria-label={photo.title ?? photo.alt}
                    className={cn(
                      "group relative block size-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800",
                      isOpen ? "cursor-zoom-out" : "cursor-zoom-in",
                      FOCUS
                    )}
                    onClick={() => show(isOpen ? null : i)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape" && isOpen) {
                        show(null);
                      }
                    }}
                    type="button"
                  >
                    {/* biome-ignore lint/performance/noImgElement: works with any image host, with no config */}
                    <img
                      alt={photo.alt}
                      className="size-full object-cover"
                      decoding="async"
                      draggable={false}
                      height={Math.round(800 / photo.ratio)}
                      src={photo.src}
                      width={800}
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 rounded-2xl bg-black/0 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] transition-colors duration-200 group-hover:bg-black/[0.08] group-aria-expanded:bg-transparent dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]"
                    />
                    {photo.title && (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute bottom-3 left-3 max-w-[calc(100%-24px)] truncate rounded-full bg-white px-3 py-1.5 font-medium text-[13px] text-zinc-900 leading-none transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-opacity",
                          isOpen
                            ? "translate-y-0 opacity-100 delay-200"
                            : "translate-y-2 opacity-0"
                        )}
                      >
                        {photo.title}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

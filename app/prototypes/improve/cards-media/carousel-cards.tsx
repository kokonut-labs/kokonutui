"use client";

/**
 * @author: @dorianbaffier
 * @description: Momentum Rail. A card rail you can flick with the mouse: the
 * release velocity projects an end point and a spring snaps to the nearest
 * card. The row goes around, so there is a card on both sides from the start.
 * Scroll position drives a cover-flow depth, image parallax and the centered
 * card's details with CSS scroll-driven animations.
 * @version: 2.0.0
 * @date: 2026-10-14
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface RailItem {
  id: string;
  title: string;
  location: string;
  /** Photo URL, rendered with a plain <img>. Portrait works best. */
  image?: string;
  /** Alt text for `image`. Empty by default: the title already names it. */
  imageAlt?: string;
  badge?: string;
  dates?: string;
  price: number;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  priceLabel?: string;
  rating?: number;
  reviewCount?: number;
  href?: string;
}

export type ToggleFavorite = (id: string, favorite: boolean) => void;

export interface CarouselCardsProps
  extends Omit<ComponentProps<"section">, "children" | "title" | "onSelect"> {
  items?: RailItem[];
  title?: string;
  eyebrow?: string;
  /** BCP 47 locale for prices, such as "fr-FR". */
  locale?: string;
  /** Goes around instead of stopping at the ends. Needs three cards. */
  loop?: boolean;
  /** Ids saved on first render. */
  defaultFavorites?: string[];
  /** Called when a card's heart is toggled, with the item id and new state. */
  onToggleFavorite?: ToggleFavorite;
  /** Called when a card without an `href` is clicked or activated. */
  onSelect?: (item: RailItem) => void;
  className?: string;
}

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=640&h=800&fit=crop&auto=format&q=75`;

const DEFAULT_ITEMS: RailItem[] = [
  {
    id: "lisbon",
    title: "Weekend in Lisbon",
    location: "Lisbon, Portugal",
    image: unsplash("1585208798174-6cedd86e019a"),
    badge: "2 nights",
    dates: "Apr to Jun",
    price: 340,
    rating: 4.92,
    reviewCount: 318,
  },
  {
    id: "dolomites",
    title: "Slow days in the Dolomites",
    location: "Braies, Italy",
    image: unsplash("1501785888041-af3ef285b470"),
    badge: "4 nights",
    dates: "Jun to Sep",
    price: 610,
    rating: 4.97,
    reviewCount: 142,
  },
  {
    id: "dunes",
    title: "Two nights in the dunes",
    location: "Merzouga, Morocco",
    image: unsplash("1473580044384-7ba9967e16a0"),
    badge: "2 nights",
    dates: "Oct to Mar",
    price: 280,
    rating: 4.88,
    reviewCount: 96,
  },
  {
    id: "lapland",
    title: "Cabin under the aurora",
    location: "Inari, Finland",
    image: unsplash("1483347756197-71ef80e95f73"),
    badge: "3 nights",
    dates: "Dec to Mar",
    price: 520,
    rating: 4.95,
    reviewCount: 210,
  },
  {
    id: "santorini",
    title: "Island hopping by ferry",
    location: "Santorini, Greece",
    image: unsplash("1570077188670-e3a8d69ac5ff"),
    badge: "5 nights",
    dates: "May to Jul",
    price: 740,
    rating: 4.9,
    reviewCount: 187,
  },
  {
    id: "tokyo",
    title: "Late trains and night markets",
    location: "Tokyo, Japan",
    image: unsplash("1540959733332-eab4deabeeaf"),
    badge: "4 nights",
    dates: "Mar to May",
    price: 890,
    rating: 4.96,
    reviewCount: 402,
  },
  {
    id: "bali",
    title: "Water temples at dawn",
    location: "Bratan, Indonesia",
    image: unsplash("1537996194471-e657df975ab4"),
    badge: "3 nights",
    dates: "May to Oct",
    price: 390,
    rating: 4.91,
    reviewCount: 133,
  },
  {
    id: "bay",
    title: "Across the bay on foot",
    location: "San Francisco, United States",
    image: unsplash("1501594907352-04cda38ebc29"),
    badge: "3 nights",
    dates: "Sep to Nov",
    price: 560,
    rating: 4.89,
    reviewCount: 158,
  },
];

/*
 * Depth runs off the main thread: each card is a view timeline on the inline
 * axis (0% entering on the right, 50% centered, 100% leaving on the left).
 * Browsers without scroll-driven animations get flat cards with every
 * detail visible. Reduced motion keeps only the details fade.
 */
const RAIL_CSS = `
@keyframes kokonutui-rail-tilt {
  0% { transform: perspective(900px) translateZ(-180px) rotateY(-14deg); }
  50% { transform: perspective(900px) translateZ(0) rotateY(0deg); }
  100% { transform: perspective(900px) translateZ(-180px) rotateY(14deg); }
}
@keyframes kokonutui-rail-parallax {
  from { transform: translate3d(calc(var(--rail-depth) * -1), 0, 0); }
  to { transform: translate3d(var(--rail-depth), 0, 0); }
}
@keyframes kokonutui-rail-details {
  0%, 32% { opacity: 0; transform: translate3d(0, 6px, 0); }
  45%, 55% { opacity: 1; transform: translate3d(0, 0, 0); }
  68%, 100% { opacity: 0; transform: translate3d(0, 6px, 0); }
}
@supports (animation-timeline: view()) {
  .kokonutui-rail-card { view-timeline: --kokonutui-rail inline; }
  .kokonutui-rail-details {
    animation: kokonutui-rail-details linear both;
    animation-timeline: --kokonutui-rail;
  }
  @media (prefers-reduced-motion: no-preference) {
    .kokonutui-rail-tilt {
      animation: kokonutui-rail-tilt linear both;
      animation-timeline: --kokonutui-rail;
    }
    .kokonutui-rail-layer {
      animation: kokonutui-rail-parallax linear both;
      animation-timeline: --kokonutui-rail;
    }
  }
}
`;

const LAYER_CLASS =
  "kokonutui-rail-layer absolute inset-y-0 -left-[15%] w-[130%] [--rail-depth:8%]";

/* ------------------------------------------------------------------ */
/* Heart: the fill rises from the base through a clip, no scale.       */
/* ------------------------------------------------------------------ */

const HEART =
  "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";

const FavoriteButton = ({
  label,
  saved,
  onToggle,
  tabIndex,
}: {
  label: string;
  saved: boolean;
  onToggle: () => void;
  tabIndex?: number;
}) => (
  <button
    aria-label={`Save ${label}`}
    aria-pressed={saved}
    className="absolute top-2.5 right-2.5 z-10 grid size-9 cursor-pointer place-items-center rounded-full bg-white text-zinc-900 shadow-sm ring-1 ring-black/5 transition-colors duration-150 ease-out hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 focus-visible:outline-offset-2 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10 dark:focus-visible:outline-zinc-100 dark:hover:bg-zinc-800"
    onClick={onToggle}
    tabIndex={tabIndex}
    type="button"
  >
    <span className="relative size-[18px]">
      <svg
        aria-hidden="true"
        className={cn(
          "absolute inset-0 size-full transition-colors duration-200",
          saved && "text-rose-500"
        )}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path d={HEART} />
      </svg>
      <span
        className="absolute inset-0 transition-[clip-path] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ clipPath: saved ? "inset(0 0 0 0)" : "inset(100% 0 0 0)" }}
      >
        <svg
          aria-hidden="true"
          className="size-full fill-rose-500 stroke-rose-500"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d={HEART} />
        </svg>
      </span>
    </span>
  </button>
);

/* ------------------------------------------------------------------ */
/* Card                                                               */
/* ------------------------------------------------------------------ */

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(
  currency: string,
  locale: string,
  digits?: Intl.NumberFormatOptions
) {
  const isCode = CURRENCY_CODE.test(currency);
  const number = new Intl.NumberFormat(
    locale,
    isCode
      ? { style: "currency", currency, ...digits }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2, ...digits }
  );
  return (value: number) =>
    isCode ? number.format(value) : `${currency}${number.format(value)}`;
}

const CardDetails = ({ item, locale }: { item: RailItem; locale: string }) => (
  <div className="kokonutui-rail-details mt-2 flex items-center gap-1.5 text-xs">
    {item.rating !== undefined && (
      <span className="flex items-center gap-0.5 text-zinc-900 tabular-nums dark:text-zinc-100">
        <Star aria-hidden="true" className="size-3 fill-current" />
        {item.rating.toFixed(2)}
        {item.reviewCount !== undefined && (
          <span className="text-zinc-500 dark:text-zinc-400">
            ({item.reviewCount})
          </span>
        )}
      </span>
    )}
    {item.dates && (
      <span className="min-w-0 truncate text-zinc-500 dark:text-zinc-400">
        {item.rating === undefined ? null : "· "}
        {item.dates}
      </span>
    )}
    <span className="ml-auto shrink-0 font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
      {moneyFormatter(item.currency ?? "EUR", locale, {
        trailingZeroDisplay: "stripIfInteger",
      })(item.price)}
      <span className="font-normal text-zinc-500 dark:text-zinc-400">
        {" "}
        {item.priceLabel ?? "total"}
      </span>
    </span>
  </div>
);

/** True once a photo has failed, so the caller can show something else. */
function useBrokenPhoto(src: string | undefined) {
  const ref = useRef<HTMLImageElement>(null);
  const [broken, setBroken] = useState<string>();
  useEffect(() => {
    // It failed before React was listening: ask again, so onError hears it.
    const img = ref.current;
    if (src && img?.complete && img.naturalWidth === 0) {
      img.src = src;
    }
  }, [src]);
  return {
    broken: src !== undefined && broken === src,
    photo: { ref, onError: () => setBroken(src) },
  };
}

/** The card's photo. Without one, the card keeps its flat color. */
function RailPhoto({ item }: { item: RailItem }) {
  const { broken, photo } = useBrokenPhoto(item.image);
  if (!item.image || broken) {
    return null;
  }
  return (
    <div className={LAYER_CLASS}>
      {/* biome-ignore lint/performance/noImgElement: a plain img keeps the component free of next/image config */}
      <img
        alt={item.imageAlt ?? ""}
        className="h-full w-full object-cover"
        decoding="async"
        draggable={false}
        height={800}
        src={item.image}
        width={640}
        {...photo}
      />
    </div>
  );
}

const STRETCHED =
  "outline-none after:absolute after:inset-0 after:rounded-3xl after:content-['']";

const RailCard = ({
  item,
  locale,
  saved,
  onToggleSaved,
  onSelect,
  copy,
}: {
  item: RailItem;
  locale: string;
  saved: boolean;
  onToggleSaved: (id: string) => void;
  onSelect?: (item: RailItem) => void;
  /** A repeat that keeps the row going around, skipped by keys and readers. */
  copy: boolean;
}) => (
  <li
    aria-hidden={copy || undefined}
    className="kokonutui-rail-card w-(--rail-card) flex-none snap-center"
  >
    <div className="kokonutui-rail-tilt group/rail-card relative">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-zinc-200 ring-zinc-900 ring-offset-2 ring-offset-white group-has-[[data-rail-link]:focus-visible]/rail-card:ring-2 dark:bg-zinc-800 dark:ring-zinc-100 dark:ring-offset-zinc-950">
        <RailPhoto item={item} />
        {item.badge && (
          <span className="absolute top-3.5 left-3.5 rounded-full bg-white px-2.5 py-1 font-medium text-[11px] text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100">
            {item.badge}
          </span>
        )}
        <FavoriteButton
          label={item.title}
          onToggle={() => onToggleSaved(item.id)}
          saved={saved}
          tabIndex={copy ? -1 : undefined}
        />
      </div>

      <div className="px-0.5 pt-3">
        <h3 className="truncate font-medium text-sm text-zinc-900 tracking-tight dark:text-zinc-100">
          {/* The link is stretched over the card; the heart sits above it. */}
          {/* Without an href this is a button: a bare "#" link would navigate. */}
          {item.href ? (
            <a
              className={STRETCHED}
              data-rail-link=""
              draggable={false}
              href={item.href}
              tabIndex={copy ? -1 : undefined}
            >
              {item.title}
            </a>
          ) : (
            <button
              className={cn(
                STRETCHED,
                "block w-full cursor-pointer truncate text-left"
              )}
              data-rail-link=""
              onClick={() => onSelect?.(item)}
              tabIndex={copy ? -1 : undefined}
              title={item.title}
              type="button"
            >
              {item.title}
            </button>
          )}
        </h3>
        <p
          className="truncate text-xs text-zinc-500 dark:text-zinc-400"
          title={item.location}
        >
          {item.location}
        </p>
        <CardDetails item={item} locale={locale} />
      </div>
    </div>
  </li>
);

/* ------------------------------------------------------------------ */
/* Momentum: drag, project, spring to a card, go around.               */
/* ------------------------------------------------------------------ */

const STIFFNESS = 170;
const DAMPING = 26; // about 2·√170: critically damped, so no bounce at the card
const DECELERATION = 0.997; // UIScrollView's normal rate, per ms
const DRAG_THRESHOLD = 4;

const rubber = (overshoot: number, size: number) =>
  Math.sign(overshoot) *
  (1 - 1 / ((Math.abs(overshoot) * 0.55) / size + 1)) *
  size;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

interface RailState {
  mode: "idle" | "pressing" | "dragging" | "spring";
  pointerId: number;
  startX: number;
  startPos: number;
  pos: number;
  vel: number;
  target: number;
  samples: { t: number; x: number }[];
  raf: number;
  last: number;
  suppressClick: boolean;
  /** The press caught a moving rail, so letting go must settle it. */
  caught: boolean;
}

const mod = (v: number, n: number) => ((v % n) + n) % n;

/** Cards standing left of the first one, so the row starts full. */
const LEAD = 4;

/** How many times the cards repeat, and which run is the real one. */
const runsFor = (count: number, loop: boolean) =>
  loop ? 2 * Math.ceil(8 / count) + 1 : 1;

/** Pixels from one card's center to the next. */
const pitchOf = (track: HTMLUListElement) => {
  const [first, second] = track.children;
  return second
    ? second.getBoundingClientRect().left - first.getBoundingClientRect().left
    : 1;
};

// Release velocity in px/ms from the last 100ms of samples; a pause before
// letting go means no flick.
const releaseVelocity = (samples: RailState["samples"], now: number) => {
  const first = samples[0];
  const last = samples.at(-1) ?? first;
  const dt = last.t - first.t;
  if (dt <= 0 || now - last.t > 60) {
    return 0;
  }
  return -(last.x - first.x) / dt;
};

function useMomentumRail(
  scrollerRef: RefObject<HTMLElement | null>,
  trackRef: RefObject<HTMLUListElement | null>,
  onIndex: (index: number) => void,
  count: number,
  loop: boolean
) {
  const state = useRef<RailState>({
    mode: "idle",
    pointerId: -1,
    startX: 0,
    startPos: 0,
    pos: 0,
    vel: 0,
    target: 0,
    samples: [],
    raf: 0,
    last: 0,
    suppressClick: false,
    caught: false,
  });
  const onIndexRef = useRef(onIndex);
  onIndexRef.current = onIndex;

  /** The first card of the real run, counted from where the row starts. */
  const home = loop ? count * ((runsFor(count, loop) - 1) / 2) : 0;

  // Write a virtual position: in a loop it comes back by a whole run before
  // the cards end, which looks the same. Without one, whatever is past the
  // ends becomes a damped translate on the track (the rubber band).
  const apply = useCallback(
    (pos: number) => {
      const scroller = scrollerRef.current;
      const track = trackRef.current;
      if (!(scroller && track)) {
        return;
      }
      const pitch = pitchOf(track);
      if (loop) {
        const s = state.current;
        const back = Math.floor((pos / pitch - home + 0.5) / count);
        const shift = back * count * pitch;
        s.pos -= shift;
        s.target -= shift;
        s.startPos -= shift;
        scroller.scrollLeft = pos - shift;
        return;
      }
      const inRange = clamp(pos, 0, (count - 1) * pitch);
      scroller.scrollLeft = inRange;
      const over = pos - inRange;
      track.style.transform =
        Math.abs(over) > 0.1
          ? `translate3d(${(-rubber(over, scroller.clientWidth)).toFixed(2)}px,0,0)`
          : "";
    },
    [scrollerRef, trackRef, count, home, loop]
  );

  // Native scroll snap is off while JS owns the position.
  const setFree = useCallback(
    (free: boolean) => {
      const scroller = scrollerRef.current;
      if (scroller) {
        scroller.dataset.free = String(free);
      }
    },
    [scrollerRef]
  );

  const step = useCallback(
    (now: number) => {
      const s = state.current;
      const dt = Math.min((now - s.last) / 1000, 1 / 30);
      s.last = now;
      // Semi-implicit Euler substeps keep the spring stable at any frame rate.
      const h = dt / 4;
      for (let i = 0; i < 4; i++) {
        const accel = -STIFFNESS * (s.pos - s.target) - DAMPING * s.vel;
        s.vel += accel * h;
        s.pos += s.vel * h;
      }
      if (Math.abs(s.pos - s.target) < 0.5 && Math.abs(s.vel) < 8) {
        s.pos = s.target;
        s.vel = 0;
        s.mode = "idle";
        apply(s.target);
        setFree(false);
        return;
      }
      apply(s.pos);
      s.raf = requestAnimationFrame(step);
    },
    [apply, setFree]
  );

  const springTo = useCallback(
    (target: number, velocity: number) => {
      const s = state.current;
      const scroller = scrollerRef.current;
      if (!scroller) {
        return;
      }
      cancelAnimationFrame(s.raf);
      // A spring, drag or caught press carries its own virtual position,
      // overshoot included.
      if (s.mode === "idle") {
        s.pos = scroller.scrollLeft;
      }
      s.target = target;
      s.vel = velocity;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        s.mode = "idle";
        s.pos = target;
        apply(target);
        setFree(false);
        return;
      }
      s.mode = "spring";
      setFree(true);
      s.last = performance.now();
      s.raf = requestAnimationFrame(step);
    },
    [apply, scrollerRef, setFree, step]
  );

  /** The card nearest to a position, counted from where the row starts. */
  const nearest = useCallback(
    (pos: number) => {
      const track = trackRef.current;
      const at = track ? Math.round(pos / pitchOf(track)) : 0;
      return loop ? at : clamp(at, 0, count - 1);
    },
    [trackRef, count, loop]
  );

  const goTo = useCallback(
    (at: number, velocity?: number) => {
      const track = trackRef.current;
      if (!track) {
        return;
      }
      const s = state.current;
      const to = loop ? at : clamp(at, 0, count - 1);
      springTo(
        to * pitchOf(track),
        velocity ?? (s.mode === "spring" ? s.vel : 0)
      );
    },
    [springTo, trackRef, count, loop]
  );

  const current = useCallback(() => {
    const s = state.current;
    return nearest(
      s.mode === "spring" ? s.target : (scrollerRef.current?.scrollLeft ?? 0)
    );
  }, [nearest, scrollerRef]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    if (!(scroller && track)) {
      return;
    }
    const s = state.current;
    let scrollRaf = 0;
    let rest = 0;
    let touching = false;

    // The same view, a run further in: now there are cards on both sides.
    if (scroller.scrollLeft < pitchOf(track) / 2) {
      scroller.scrollLeft = home * pitchOf(track);
    }

    const settle = () => {
      if (loop && s.mode === "idle" && !touching) {
        apply(scroller.scrollLeft);
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(scrollRaf);
      scrollRaf = requestAnimationFrame(() => {
        onIndexRef.current(mod(nearest(scroller.scrollLeft), count));
      });
      // A wheel or a finger scrolls natively, so it goes around at rest.
      clearTimeout(rest);
      rest = window.setTimeout(settle, 140);
    };

    const onTouchEnd = () => {
      touching = false;
      clearTimeout(rest);
      rest = window.setTimeout(settle, 140);
    };

    const suppressNextClick = () => {
      s.suppressClick = true;
      setTimeout(() => {
        s.suppressClick = false;
      }, 0);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) {
        return;
      }
      if ((e.target as Element).closest("button:not([data-rail-link])")) {
        return;
      }
      cancelAnimationFrame(s.raf);
      // Catching a moving rail keeps its virtual position, overshoot included.
      s.caught = s.mode === "spring";
      s.pos = s.caught ? s.pos : scroller.scrollLeft;
      s.mode = "pressing";
      s.pointerId = e.pointerId;
      s.startX = e.clientX;
      s.startPos = s.pos;
      s.samples = [{ t: e.timeStamp, x: e.clientX }];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== s.pointerId) {
        return;
      }
      // Let go outside the rail, where it couldn't be seen.
      if (e.buttons === 0) {
        onRelease(e);
        return;
      }
      const dx = e.clientX - s.startX;
      if (s.mode === "pressing" && Math.abs(dx) > DRAG_THRESHOLD) {
        s.mode = "dragging";
        scroller.setPointerCapture(e.pointerId);
        scroller.dataset.dragging = "true";
        setFree(true);
      }
      if (s.mode !== "dragging") {
        return;
      }
      s.pos = s.startPos - dx;
      apply(s.pos);
      s.samples.push({ t: e.timeStamp, x: e.clientX });
      while (s.samples.length > 2 && e.timeStamp - s.samples[0].t > 100) {
        s.samples.shift();
      }
    };

    const onRelease = (e: PointerEvent) => {
      if (e.pointerId !== s.pointerId) {
        return;
      }
      s.pointerId = -1;
      if (s.mode !== "dragging") {
        if (s.caught) {
          // A rail caught mid-flight (or mid-rubber-band) and let go
          // settles on the nearest card instead of freezing there. Like a
          // native list, the tap that stopped it does not open a card.
          suppressNextClick();
          goTo(nearest(s.pos), 0);
          return;
        }
        // A press that never became a drag hands back to native snapping.
        s.mode = "idle";
        setFree(false);
        return;
      }
      scroller.dataset.dragging = "false";
      suppressNextClick();
      const v = releaseVelocity(s.samples, e.timeStamp);
      const projected = s.pos + (v * DECELERATION) / (1 - DECELERATION);
      goTo(nearest(projected), v * 1000);
    };

    // A drag that ends over a card must not follow its link.
    const onClickCapture = (e: MouseEvent) => {
      if (s.suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        s.suppressClick = false;
      }
    };

    // Wheel or touch takes over from a running spring.
    const onNativeInput = (event: Event) => {
      touching = event.type === "touchstart";
      if (s.mode !== "spring") {
        return;
      }
      cancelAnimationFrame(s.raf);
      s.mode = "idle";
      apply(loop ? s.pos : clamp(s.pos, 0, (count - 1) * pitchOf(track)));
      setFree(false);
    };

    // Arrow keys step one card; Home and End jump to the ends.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target !== scroller) {
        return;
      }
      const at = current();
      const first = at - mod(at, count);
      const moves: Record<string, number> = {
        ArrowLeft: at - 1,
        ArrowRight: at + 1,
        Home: first,
        End: first + count - 1,
      };
      const next = moves[e.key];
      if (next === undefined) {
        return;
      }
      e.preventDefault();
      goTo(next);
    };

    scroller.addEventListener("keydown", onKeyDown);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("pointerdown", onPointerDown);
    scroller.addEventListener("pointermove", onPointerMove);
    scroller.addEventListener("pointerup", onRelease);
    scroller.addEventListener("pointercancel", onRelease);
    scroller.addEventListener("lostpointercapture", onRelease);
    scroller.addEventListener("click", onClickCapture, true);
    scroller.addEventListener("wheel", onNativeInput, { passive: true });
    scroller.addEventListener("touchstart", onNativeInput, { passive: true });
    scroller.addEventListener("touchend", onTouchEnd);
    scroller.addEventListener("touchcancel", onTouchEnd);
    return () => {
      cancelAnimationFrame(scrollRaf);
      cancelAnimationFrame(s.raf);
      clearTimeout(rest);
      scroller.removeEventListener("keydown", onKeyDown);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("pointerdown", onPointerDown);
      scroller.removeEventListener("pointermove", onPointerMove);
      scroller.removeEventListener("pointerup", onRelease);
      scroller.removeEventListener("pointercancel", onRelease);
      scroller.removeEventListener("lostpointercapture", onRelease);
      scroller.removeEventListener("click", onClickCapture, true);
      scroller.removeEventListener("wheel", onNativeInput);
      scroller.removeEventListener("touchstart", onNativeInput);
      scroller.removeEventListener("touchend", onTouchEnd);
      scroller.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [
    apply,
    count,
    current,
    goTo,
    home,
    loop,
    nearest,
    scrollerRef,
    setFree,
    trackRef,
  ]);

  return { goTo, current };
}

/* ------------------------------------------------------------------ */
/* Rail                                                               */
/* ------------------------------------------------------------------ */

// `aria-disabled` rather than `disabled` at the ends, so focus stays put.
const ARROW_CLASS =
  "grid size-8 cursor-pointer place-items-center rounded-full border border-zinc-200 bg-white text-zinc-900 transition-[background-color,opacity] duration-150 ease-out hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 focus-visible:outline-offset-2 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:aria-disabled:hover:bg-zinc-900 dark:focus-visible:outline-zinc-100 dark:hover:bg-zinc-800";

export default function CarouselCards({
  items = DEFAULT_ITEMS,
  title = "Weekend escapes",
  eyebrow = "Two to five nights",
  locale = "en-US",
  loop: wantsLoop = true,
  defaultFavorites = [],
  onToggleFavorite,
  onSelect,
  className,
  ...props
}: CarouselCardsProps) {
  const scrollerRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [saved, setSaved] = useState<ReadonlySet<string>>(
    () => new Set(defaultFavorites)
  );
  const count = items.length;
  const loop = wantsLoop && count > 2;
  const { goTo, current } = useMomentumRail(
    scrollerRef,
    trackRef,
    setActive,
    count,
    loop
  );
  const lead = loop ? LEAD : 0;
  const runs = runsFor(count, loop);

  const toggleSaved = (id: string) => {
    const next = !saved.has(id);
    setSaved((prev) => {
      const copy = new Set(prev);
      if (next) {
        copy.add(id);
      } else {
        copy.delete(id);
      }
      return copy;
    });
    onToggleFavorite?.(id, next);
  };

  const step = (delta: number) => goTo(current() + delta);

  return (
    <section
      aria-label={title}
      aria-roledescription="carousel"
      {...props}
      className={cn("@container/rail w-full py-4", className)}
    >
      <div className="mb-2 flex items-end justify-between gap-4 px-4">
        <div className="min-w-0">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{eyebrow}</p>
          <h2
            className="truncate font-semibold text-lg text-zinc-900 tracking-tight dark:text-zinc-100"
            title={title}
          >
            {title}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            aria-live="polite"
            className="mr-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400"
          >
            <span className="sr-only">Card </span>
            {String(Math.min(active + 1, count)).padStart(2, "0")}
            <span aria-hidden="true"> / </span>
            <span className="sr-only"> of </span>
            {String(count).padStart(2, "0")}
          </span>
          <button
            aria-disabled={!loop && active === 0}
            aria-label="Previous"
            className={ARROW_CLASS}
            onClick={() => step(-1)}
            type="button"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <button
            aria-disabled={!loop && active >= count - 1}
            aria-label="Next"
            className={ARROW_CLASS}
            onClick={() => step(1)}
            type="button"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <section
        aria-label={`${title}, use arrow keys to move`}
        className="relative snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-6 outline-none @3xl/rail:[--rail-card:16rem] @md/rail:[--rail-card:15rem] [--rail-card:13.5rem] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset data-[dragging=true]:cursor-grabbing data-[free=true]:snap-none dark:focus-visible:ring-zinc-100 [&::-webkit-scrollbar]:hidden [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:select-none"
        // The rail measures from the left, so it runs left to right everywhere.
        dir="ltr"
        ref={scrollerRef}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a focusable scroller is how keyboard users reach the arrow keys
        tabIndex={0}
      >
        <ul
          className="relative ml-[calc(50cqw-var(--rail-card)/2-var(--rail-lead)*(var(--rail-card)+1rem))] flex w-max gap-4 pr-[calc(50cqw-var(--rail-card)/2)]"
          ref={trackRef}
          style={{ "--rail-lead": lead } as CSSProperties}
        >
          {Array.from({ length: runs * count + lead }, (_, i) => {
            const at = i - lead;
            const item = items[mod(at, count)];
            return (
              <RailCard
                copy={Math.floor(at / count) !== (runs - 1) / 2}
                item={item}
                // biome-ignore lint/suspicious/noArrayIndexKey: the same card shows up several times
                key={i}
                locale={locale}
                onSelect={onSelect}
                onToggleSaved={toggleSaved}
                saved={saved.has(item.id)}
              />
            );
          })}
        </ul>
      </section>

      <style href="kokonutui-carousel-cards" precedence="default">
        {RAIL_CSS}
      </style>
    </section>
  );
}

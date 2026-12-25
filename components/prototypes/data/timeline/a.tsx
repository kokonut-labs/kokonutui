"use client";

import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** Px per year on the ruler, and ticks per year. */
const YEAR = 92;
const TICKS = 12;
const DIGIT = 60;

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=1200&h=640&fit=crop&q=75`;

export interface Milestone {
  /** The year, with the month as a fraction: 2018.5 is July 2018. */
  at: number;
  title: string;
  text: string;
  image: string;
  /** Describes the photo. */
  alt: string;
}

export interface TimelineProps extends Omit<ComponentProps<"div">, "children"> {
  milestones?: Milestone[];
  /** The milestone shown first. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
}

const DEMO: Milestone[] = [
  {
    at: 2016.2,
    title: "One kettle, one counter",
    text: "We rent the back of a bookshop and pour by hand, forty cups on a good day.",
    image: photo("1442512595331-e89e73853f31"),
    alt: "Water poured from a kettle over a paper filter",
  },
  {
    at: 2018,
    title: "We roast our own",
    text: "A second-hand drum roaster moves in. The first three batches go in the bin.",
    image: photo("1447933601403-0c6688de566e"),
    alt: "Dark roasted coffee beans",
  },
  {
    at: 2019.6,
    title: "The corner shop",
    text: "Our name goes on a wall for the first time, on the corner we had walked past for years.",
    image: photo("1501339847302-ac426a4a7cbb"),
    alt: "A lit café sign on a dark wall",
  },
  {
    at: 2021.1,
    title: "The training bar",
    text: "We start teaching. Forty people pull their first shot here before spring.",
    image: photo("1511920170033-f8396924c348"),
    alt: "Ground coffee in a portafilter",
  },
  {
    at: 2023.4,
    title: "Room for everyone",
    text: "Forty seats, a long table and more plants than we can water.",
    image: photo("1554118811-1e0d58224f24"),
    alt: "A bright café with plants and woven chairs",
  },
  {
    at: 2026,
    title: "Ten years in",
    text: "Six shops, thirty-one people, and still the same kettle on the shelf.",
    image: photo("1495474472287-4d71bcdd2085"),
    alt: "Three people touching coffee cups together",
  },
];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** One wheel of the year. It only turns while the digit to its right rolls over. */
function Wheel({ year, unit }: { year: MotionValue<number>; unit: number }) {
  const y = useTransform(year, (v) => {
    const whole = Math.floor(v / unit) % 10;
    // The year rolls over in its last tenth, so it reads still in between.
    const roll = clamp(((v % unit) - (unit - 0.1)) / 0.1, 0, 1);
    return -(whole + roll) * DIGIT;
  });
  return (
    <span
      className="relative block overflow-hidden"
      style={{ height: DIGIT, width: "0.62em" }}
    >
      <motion.span
        className="absolute inset-x-0 top-0 block text-center"
        style={{ y }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: zero is on the wheel twice
          <span
            className="block"
            key={i}
            style={{ height: DIGIT, lineHeight: `${DIGIT}px` }}
          >
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export default function Timeline({
  milestones = DEMO,
  defaultIndex = 2,
  onIndexChange,
  className,
  ...props
}: TimelineProps) {
  const first = milestones[0].at;
  const last = milestones[milestones.length - 1].at;
  const start = Math.floor(first);
  const years = Math.ceil(last) - start;
  const [index, setIndex] = useState(defaultIndex);
  const pos = useMotionValue(milestones[defaultIndex].at);
  const shift = useTransform(pos, (v) => -(v - start) * YEAR);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const drag = useRef<{
    x: number;
    from: number;
    moved: boolean;
    trail: { t: number; x: number }[];
  } | null>(null);
  const motionRef = useRef<ReturnType<typeof animate> | null>(null);
  const target = useRef(defaultIndex);

  /** Draws the photos and the ruler for a point in time. */
  const paint = (v: number) => {
    // Between two milestones the next photo is part way across.
    let q = 0;
    for (let i = 1; i < milestones.length; i++) {
      q += clamp(
        (v - milestones[i - 1].at) / (milestones[i].at - milestones[i - 1].at),
        0,
        1
      );
    }
    layers.current.forEach((el, i) => {
      if (el) {
        const seen = clamp(q - (i - 1), 0, 1);
        el.style.clipPath =
          i === 0 ? "" : `inset(0 0 0 ${((1 - seen) * 100).toFixed(2)}%)`;
        el.style.visibility = seen === 0 && i > 0 ? "hidden" : "visible";
        const img = el.firstElementChild as HTMLElement;
        img.style.transform = `translate3d(${((1 - seen) * 6 - clamp(q - i, 0, 1) * 6).toFixed(2)}%,0,0) scale(1.12)`;
      }
    });
    // Ticks stand up as they pass the needle.
    ticks.current.forEach((el, i) => {
      if (el) {
        const far = (start + i / TICKS - v) * YEAR;
        el.style.transform = `scaleY(${(1 + 1.1 * Math.exp(-((far / 30) ** 2))).toFixed(3)})`;
      }
    });
    const near = milestones.reduce(
      (b, m, i) =>
        Math.abs(m.at - v) < Math.abs(milestones[b].at - v) ? i : b,
      0
    );
    setIndex(near);
  };

  useMotionValueEvent(pos, "change", paint);
  // biome-ignore lint/correctness/useExhaustiveDependencies: first drawing only
  useEffect(() => {
    paint(pos.get());
    return () => motionRef.current?.stop();
  }, []);

  const settle = (i: number, velocity = 0) => {
    const to = clamp(i, 0, milestones.length - 1);
    if (target.current !== to) {
      target.current = to;
      onIndexChange?.(to);
    }
    motionRef.current?.stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pos.set(milestones[to].at);
      return;
    }
    motionRef.current = animate(pos, milestones[to].at, {
      type: "spring",
      visualDuration: 0.5,
      bounce: 0.08,
      velocity,
    });
  };

  const nearest = (v: number) =>
    milestones.reduce(
      (b, m, i) =>
        Math.abs(m.at - v) < Math.abs(milestones[b].at - v) ? i : b,
      0
    );

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    motionRef.current?.stop();
    drag.current = {
      x: e.clientX,
      from: pos.get(),
      moved: false,
      trail: [{ t: e.timeStamp, x: e.clientX }],
    };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) {
      return;
    }
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 3) {
      d.moved = true;
    }
    d.trail = [
      ...d.trail.filter((p) => e.timeStamp - p.t < 90),
      { t: e.timeStamp, x: e.clientX },
    ];
    let v = d.from - dx / YEAR;
    // Past either end it follows less and less.
    const over = v < first ? v - first : v > last ? v - last : 0;
    if (over) {
      v =
        (over < 0 ? first : last) +
        Math.sign(over) * (1 - 1 / (Math.abs(over) * 0.55 + 1));
    }
    pos.set(v);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) {
      return;
    }
    if (!d.moved) {
      // A tap goes to the milestone nearest to it.
      const box = e.currentTarget.getBoundingClientRect();
      settle(
        nearest(pos.get() + (e.clientX - box.left - box.width / 2) / YEAR)
      );
      return;
    }
    const old = d.trail[0];
    const dt = e.timeStamp - old.t;
    const speed =
      dt > 0 && dt < 120 ? -((e.clientX - old.x) / dt) * (1000 / YEAR) : 0;
    let to = nearest(pos.get() + speed * 0.18);
    // A flick always moves on by at least one.
    if (Math.abs(speed) > 3 && to === target.current) {
      to += Math.sign(speed);
    }
    settle(to, speed);
  };

  const onKey = (e: KeyboardEvent) => {
    const to = {
      ArrowLeft: target.current - 1,
      ArrowDown: target.current - 1,
      ArrowRight: target.current + 1,
      ArrowUp: target.current + 1,
      Home: 0,
      End: milestones.length - 1,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      settle(to);
    }
  };

  const now = milestones[index];
  return (
    <div
      className={cn(
        "@container w-full text-zinc-900 dark:text-zinc-100",
        className
      )}
      {...props}
    >
      <div className="relative @xl:aspect-[2/1] aspect-[4/3] w-full overflow-hidden rounded-3xl bg-zinc-200 dark:bg-zinc-800">
        {milestones.map((m, i) => (
          <div
            aria-hidden={i !== index}
            className="absolute inset-0 overflow-hidden"
            key={m.at}
            ref={(el) => {
              layers.current[i] = el;
            }}
            style={{ visibility: i <= defaultIndex ? "visible" : "hidden" }}
          >
            <div
              aria-label={m.alt}
              className="absolute inset-0 bg-center bg-cover"
              role="img"
              style={{ backgroundImage: `url(${m.image})` }}
            />
          </div>
        ))}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-3xl outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
        />
      </div>
      <div className="mt-5 flex @xl:flex-row flex-col @xl:items-start gap-x-8 gap-y-2 px-1">
        <div
          className="flex shrink-0 font-semibold text-[56px] tabular-nums tracking-tight"
          style={{ height: DIGIT }}
        >
          <span className="sr-only">{Math.floor(now.at)}</span>
          <span aria-hidden className="-ml-1 flex">
            {[1000, 100, 10, 1].map((u) => (
              <Wheel key={u} unit={u} year={pos} />
            ))}
          </span>
        </div>
        <div aria-live="polite" className="min-h-21 @xl:pt-2">
          <div
            className="starting:opacity-0 transition-opacity duration-250"
            key={index}
          >
            <h3 className="font-semibold text-lg tracking-tight">
              {now.title}
            </h3>
            <p className="mt-1 max-w-md text-pretty text-[15px] text-zinc-600 leading-relaxed dark:text-zinc-400">
              {now.text}
            </p>
          </div>
        </div>
      </div>
      <div
        aria-label="Year"
        aria-valuemax={milestones.length - 1}
        aria-valuemin={0}
        aria-valuenow={index}
        aria-valuetext={`${Math.floor(now.at)}, ${now.title}`}
        className="relative mt-4 h-20 cursor-grab touch-pan-y select-none overflow-hidden rounded-2xl outline-none [mask-image:linear-gradient(90deg,transparent,#000_18%,#000_82%,transparent)] focus-visible:bg-zinc-100 active:cursor-grabbing dark:focus-visible:bg-zinc-900"
        onKeyDown={onKey}
        onPointerCancel={up}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        role="slider"
        tabIndex={0}
      >
        <motion.div
          aria-hidden
          className="absolute top-0 left-1/2 h-full"
          style={{ x: shift }}
        >
          {Array.from({ length: years * TICKS + 1 }, (_, i) => {
            const year = i % TICKS === 0;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a tick is its month
              <span
                className="absolute top-0"
                key={i}
                style={{ left: (i / TICKS) * YEAR }}
              >
                <span
                  className={cn(
                    "absolute top-6 block w-px origin-top bg-current",
                    year
                      ? "h-4 text-zinc-500 dark:text-zinc-400"
                      : "h-2.5 text-zinc-300 dark:text-zinc-600"
                  )}
                  ref={(el) => {
                    ticks.current[i] = el;
                  }}
                />
                {year ? (
                  <span className="absolute top-14 -translate-x-1/2 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                    {start + i / TICKS}
                  </span>
                ) : null}
              </span>
            );
          })}
          {milestones.map((m, i) => (
            <span
              className={cn(
                "absolute top-2 size-2 -translate-x-1/2 rounded-full transition-colors duration-200",
                i === index
                  ? "bg-orange-600 dark:bg-orange-500"
                  : "bg-zinc-400 dark:bg-zinc-500"
              )}
              key={m.at}
              style={{ left: (m.at - start) * YEAR }}
            />
          ))}
        </motion.div>
        <span
          aria-hidden
          className="absolute top-5 left-1/2 h-7.5 w-0.5 -translate-x-1/2 rounded-full bg-orange-600 dark:bg-orange-500"
        />
      </div>
    </div>
  );
}

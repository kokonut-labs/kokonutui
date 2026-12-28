"use client";

/**
 * @author: @dorianbaffier
 * @description: Weather Card
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface WeatherHour {
  temperature: number;
  /** Cloud cover, 0 to 1. */
  clouds?: number;
  /** 0 is dry, 1 is pouring. */
  rain?: number;
}

export interface WeatherCardProps
  extends Omit<ComponentProps<"div">, "children"> {
  place?: string;
  /** One entry an hour from midnight, 24 in all. */
  hours?: WeatherHour[];
  /** Hours since midnight, so 13.5 is 1:30 PM. */
  now?: number;
  sunrise?: number;
  sunset?: number;
}

const hour = (temperature: number, clouds = 0, rain = 0): WeatherHour => ({
  temperature,
  clouds,
  rain,
});

const DEMO_HOURS: WeatherHour[] = [
  hour(9, 0.1),
  hour(8),
  hour(8),
  hour(7),
  hour(6),
  hour(6, 0.1),
  hour(7, 0.2),
  hour(9, 0.2),
  hour(12, 0.15),
  hour(14, 0.15),
  hour(16, 0.25),
  hour(18, 0.35),
  hour(19, 0.4),
  hour(20, 0.55),
  hour(19, 0.8),
  hour(16, 1, 0.5),
  hour(14, 1, 1),
  hour(14, 0.9, 0.6),
  hour(14, 0.5, 0.05),
  hour(13, 0.35),
  hour(12, 0.2),
  hour(11, 0.1),
  hour(10, 0.1),
  hour(10, 0.1),
];

const DAY = 24;
const LAST = 23.75;
/** The curve's box. It stretches sideways, never up. */
const CURVE = { width: 240, height: 44 };
const FULL = "absolute inset-0 size-full";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** A smooth value between the hours, so nothing jumps while you drag. */
function at(values: number[], time: number) {
  const n = values.length;
  const i = Math.floor(time);
  const t = time - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => values[(i + k + n) % n]);
  return (
    b +
    0.5 *
      t *
      (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  );
}

const share = (values: number[], time: number) => clamp(at(values, time), 0, 1);

/** 13.5 is "1:30 PM". */
function clock(time: number) {
  const minutes = Math.round(time * 4) * 15;
  const h = Math.floor(minutes / 60) % DAY;
  const m = String(minutes % 60).padStart(2, "0");
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

function conditions(clouds: number, rain: number, day: boolean) {
  if (rain > 0.6) {
    return "Heavy rain";
  }
  if (rain > 0.12) {
    return "Light rain";
  }
  if (clouds > 0.7) {
    return "Cloudy";
  }
  if (clouds > 0.3) {
    return "Partly cloudy";
  }
  return day ? "Sunny" : "Clear";
}

/** Colors through the day, hung on the sunrise and the sunset. */
function usePalette(time: MotionValue<number>, rise: number, set: number) {
  const stops = [
    0,
    rise - 1.4,
    rise,
    rise + 1.6,
    12.5,
    set - 1.8,
    set - 0.2,
    set + 1.3,
    DAY,
  ];
  const through = (colors: string[]) => ({ stops, colors });
  const sky = {
    top: through([
      "#0b1230",
      "#141d47",
      "#3d5591",
      "#2f78bf",
      "#1f6cb8",
      "#2f6fae",
      "#40407f",
      "#161d49",
      "#0b1230",
    ]),
    low: through([
      "#1c2856",
      "#3a3f78",
      "#f0a184",
      "#a5cfe8",
      "#86c0e6",
      "#b9cfdc",
      "#f58f5f",
      "#46396f",
      "#1c2856",
    ]),
    far: through([
      "#1b2550",
      "#2c3268",
      "#8a6f8f",
      "#7aa6bd",
      "#6d9fb8",
      "#8199a8",
      "#8a5a72",
      "#2a2a5a",
      "#1b2550",
    ]),
    mid: through([
      "#121a3c",
      "#1c2350",
      "#574f73",
      "#4a7a80",
      "#3f7573",
      "#567077",
      "#553d5c",
      "#1c1d45",
      "#121a3c",
    ]),
    near: through([
      "#0b1128",
      "#11173a",
      "#2b2b4a",
      "#1f474f",
      "#1b4547",
      "#273f49",
      "#2b2342",
      "#11132f",
      "#0b1128",
    ]),
  };
  return {
    top: useTransform(time, sky.top.stops, sky.top.colors),
    low: useTransform(time, sky.low.stops, sky.low.colors),
    far: useTransform(time, sky.far.stops, sky.far.colors),
    mid: useTransform(time, sky.mid.stops, sky.mid.colors),
    near: useTransform(time, sky.near.stops, sky.near.colors),
  };
}

/** The same scatter on the server and in the browser. */
function scatter(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49_297) % 233_280;
    return s / 233_280;
  };
}

const star = scatter(11);
const STARS = Array.from({ length: 58 }, () => ({
  x: Math.round(star() * 1000) / 10,
  y: Math.round(star() * 600) / 10,
  r: Math.round((0.45 + star() ** 3 * 0.8) * 100) / 100,
  o: Math.round((0.35 + star() * 0.6) * 100) / 100,
}));

function Stars({ shown }: { shown: MotionValue<number> }) {
  return (
    <motion.svg aria-hidden="true" className={FULL} style={{ opacity: shown }}>
      {STARS.map(({ x, y, r, o }) => (
        <circle
          cx={`${x}%`}
          cy={`${y}%`}
          fill="#fff"
          key={`${x} ${y}`}
          opacity={o}
          r={r}
        />
      ))}
    </motion.svg>
  );
}

/** The sun by day and the moon by night, on the same arc over the hills. */
function Orb({
  time,
  from,
  length,
  kind,
}: {
  time: MotionValue<number>;
  from: number;
  length: number;
  kind: "sun" | "moon";
}) {
  // 0 as it rises, 1 as it sets. It keeps to the right, clear of the words.
  const way = useTransform(time, (t) => {
    const since = (t - from + DAY) % DAY;
    // Past its set, it waits below the hills on the side it is nearer to.
    return since > (length + DAY) / 2 ? (since - DAY) / length : since / length;
  });
  const left = useTransform(way, (w) => `${42 + clamp(w, -0.2, 1.2) * 50}%`);
  const top = useTransform(way, (w) => {
    const up = Math.sin(clamp(w, -0.2, 1.2) * Math.PI);
    return `${66 - up * 44}%`;
  });
  return (
    <motion.span aria-hidden className="absolute size-0" style={{ left, top }}>
      {kind === "sun" ? (
        <>
          <span className="absolute -inset-24 rounded-full bg-[radial-gradient(closest-side,rgb(255_236_200/0.55),rgb(255_226_180/0.16)_45%,transparent)]" />
          <span className="absolute -inset-[23px] rounded-full bg-[#fff3d6]" />
        </>
      ) : (
        <svg
          aria-hidden="true"
          className="absolute -inset-[17px] size-[34px]"
          viewBox="0 0 34 34"
        >
          <path
            d="M22 3.2A15 15 0 1 0 30.8 22 12.4 12.4 0 0 1 22 3.2Z"
            fill="#eef1ff"
          />
        </svg>
      )}
    </motion.span>
  );
}

const PUFFS = [
  "M18 40a13 13 0 0 1 3-25.6A19 19 0 0 1 57 11a14 14 0 0 1 22 8 11 11 0 0 1 3 21Z",
  "M14 34a10 10 0 0 1 4-19.5A15 15 0 0 1 46 12a11 11 0 0 1 15 6.500 8.500 8.500 0 0 1 3 15.500Z",
];
/** `from` and `lap` are shares of the card's width. */
const CLOUDS = [
  { puff: 0, size: 190, top: 21, from: 0.55, speed: 0.052, at: 0.12 },
  { puff: 1, size: 130, top: 35, from: 0.02, speed: 0.036, at: 0.3 },
  { puff: 0, size: 240, top: 28, from: 0.2, speed: 0.066, at: 0.5 },
  { puff: 1, size: 170, top: 14, from: 0.75, speed: 0.045, at: 0.62 },
  { puff: 0, size: 210, top: 40, from: 0.95, speed: 0.058, at: 0.72 },
];

/** Scrubbing the day blows the clouds along, the near ones faster. */
function Cloud({
  time,
  cover,
  tint,
  cloud,
}: {
  time: MotionValue<number>;
  cover: MotionValue<number>;
  tint: MotionValue<string>;
  cloud: (typeof CLOUDS)[number];
}) {
  const left = useTransform(time, (t) => {
    const lap = 1.9;
    const x = (cloud.from + t * cloud.speed) % lap;
    return `${(x - 0.6) * 100}%`;
  });
  const opacity = useTransform(
    cover,
    [cloud.at - 0.12, cloud.at + 0.12],
    [0, 0.82]
  );
  return (
    <motion.svg
      aria-hidden="true"
      className="absolute overflow-visible"
      style={{ left, opacity, top: `${cloud.top}%`, width: cloud.size }}
      viewBox="0 0 96 42"
    >
      <motion.path d={PUFFS[cloud.puff]} style={{ fill: tint }} />
    </motion.svg>
  );
}

/** A tile of falling rain, as tall as `height` so it can loop. */
function streaks(width: number, height: number, count: number, long: number) {
  const next = scatter(width);
  const lines = Array.from({ length: count }, (_, i) => {
    // One streak a column, so they never bunch up.
    const x = ((i + next() * 0.8) * width) / count;
    const y = next() * height;
    const d = `M${x.toFixed(1)} ${y.toFixed(1)}l-${(long / 6).toFixed(1)} ${long}`;
    // Drawn twice, so one that leaves at the bottom comes back at the top.
    return `<path d="${d}"/><path d="${d}" transform="translate(0 -${height})"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g stroke="white" stroke-linecap="round" stroke-width="1.2">${lines}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const RAIN = [
  { image: streaks(173, 210, 17, 11), fall: 210, duration: 0.95, opacity: 0.3 },
  { image: streaks(229, 260, 13, 20), fall: 260, duration: 0.6, opacity: 0.6 },
];

function Rain({
  amount,
  still,
}: {
  amount: MotionValue<number>;
  still: boolean;
}) {
  return (
    <motion.div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden"
      style={{ opacity: amount }}
    >
      {RAIN.map((layer) => (
        <motion.div
          animate={still ? undefined : { y: layer.fall }}
          className="absolute inset-x-0 bottom-0"
          key={layer.duration}
          style={{
            backgroundImage: layer.image,
            opacity: layer.opacity,
            top: -layer.fall,
          }}
          transition={{
            duration: layer.duration,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      ))}
    </motion.div>
  );
}

function Hills({
  far,
  mid,
}: {
  far: MotionValue<string>;
  mid: MotionValue<string>;
}) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-[52%] w-full"
      preserveAspectRatio="none"
      viewBox="0 0 380 240"
    >
      <motion.path
        d="M0 62C34 44 52 30 84 38s46 30 78 22 44-46 82-44 52 34 82 38 40-16 54-22V240H0Z"
        style={{ fill: far }}
      />
      <motion.path
        d="M0 96c40-10 62-34 104-30s54 34 96 32 58-36 98-32 56 26 82 24V240H0Z"
        style={{ fill: mid }}
      />
    </svg>
  );
}

/** The nearest hill. The day's curve is drawn on it. */
function Ground({ color }: { color: MotionValue<string> }) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-[52%] w-full"
      preserveAspectRatio="none"
      viewBox="0 0 380 240"
    >
      <motion.path
        d="M0 118c52-14 88-2 132 2s86-14 130-14 80 14 118 6V240H0Z"
        style={{ fill: color }}
      />
    </svg>
  );
}

/** The day's temperature. The part behind you is solid. */
function Curve({
  temperatures,
  rain,
  time,
  now,
}: {
  temperatures: number[];
  rain: number[];
  time: MotionValue<number>;
  now: number;
}) {
  const { path, heightAt } = useMemo(() => {
    const low = Math.min(...temperatures);
    const range = Math.max(1, Math.max(...temperatures) - low);
    const y = (t: number) =>
      CURVE.height -
      5 -
      ((at(temperatures, t) - low) / range) * (CURVE.height - 10);
    const steps = Array.from({ length: LAST * 4 + 1 }, (_, i) => i / 4);
    return {
      heightAt: y,
      path: steps
        .map(
          (t, i) =>
            `${i ? "L" : "M"}${((t / LAST) * CURVE.width).toFixed(2)} ${y(t).toFixed(2)}`
        )
        .join(""),
    };
  }, [temperatures]);
  const left = useTransform(time, (t) => `${(t / LAST) * 100}%`);
  const top = useTransform(time, (t) => heightAt(t));
  const behind = useTransform(
    time,
    (t) => `inset(-4px ${(1 - t / LAST) * 100}% -4px -4px)`
  );
  const line = (
    <path
      d={path}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.5"
      vectorEffect="non-scaling-stroke"
    />
  );
  const svg = {
    className: "absolute inset-0 size-full overflow-visible",
    preserveAspectRatio: "none",
    viewBox: `0 0 ${CURVE.width} ${CURVE.height}`,
  };
  return (
    <div aria-hidden>
      <div className="relative" style={{ height: CURVE.height }}>
        <svg
          {...svg}
          aria-hidden="true"
          className={cn(svg.className, "text-white/30")}
        >
          {line}
        </svg>
        <motion.div className="absolute inset-0" style={{ clipPath: behind }}>
          <svg
            {...svg}
            aria-hidden="true"
            className={cn(svg.className, "text-white")}
          >
            {line}
          </svg>
        </motion.div>
        <span
          className="-translate-1/2 absolute size-1.5 rounded-full bg-white/70"
          style={{ left: `${(now / LAST) * 100}%`, top: heightAt(now) }}
        />
        <motion.span className="absolute size-0" style={{ left, top }}>
          <span className="absolute -inset-[9px] rounded-full bg-white shadow-[0_2px_8px_rgb(0_0_0/0.35)]" />
        </motion.span>
      </div>
      <div className="relative mt-2.5 flex h-1.5 items-center">
        {rain.map((amount, h) => (
          <span
            className="flex-1 px-px"
            // biome-ignore lint/suspicious/noArrayIndexKey: hours are positions
            key={h}
          >
            <span
              className="block h-1 rounded-full bg-sky-300"
              style={{ opacity: amount > 0.04 ? 0.35 + amount * 0.65 : 0 }}
            />
          </span>
        ))}
      </div>
      <div className="relative mt-1 h-4 text-[12px] text-white/70">
        {[
          [6, "6 AM"],
          [12, "Noon"],
          [18, "6 PM"],
        ].map(([h, label]) => (
          <span
            className="absolute -translate-x-1/2"
            key={label}
            style={{ left: `${(Number(h) / LAST) * 100}%` }}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Today's weather as the view out of a window. Drag across it and the day
 * goes by: the sun crosses, clouds blow in, the rain starts and stops.
 */
export default function WeatherCard({
  place = "Seoul",
  hours = DEMO_HOURS,
  now = 10.5,
  sunrise = 6.25,
  sunset = 18.75,
  className,
  ...props
}: WeatherCardProps) {
  const still = Boolean(useReducedMotion());
  const target = useMotionValue(now);
  const time = useSpring(target, { stiffness: 210, damping: 30 });
  const [shown, setShown] = useState(now);
  const rail = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);

  const { temperatures, clouds, rain } = useMemo(
    () => ({
      temperatures: hours.map((h) => h.temperature),
      clouds: hours.map((h) => h.clouds ?? 0),
      rain: hours.map((h) => h.rain ?? 0),
    }),
    [hours]
  );

  useMotionValueEvent(time, "change", (t) => {
    setShown(clamp(Math.round(t * 4) / 4, 0, LAST));
  });

  const go = (to: number) => {
    const next = clamp(to, 0, LAST);
    target.set(next);
    if (still) {
      time.jump(next);
      setShown(Math.round(next * 4) / 4);
    }
  };

  const day = useTransform(
    time,
    [sunrise - 1, sunrise + 0.8, sunset - 0.8, sunset + 1],
    [0, 1, 1, 0]
  );
  const cover = useTransform(time, (t) => share(clouds, t));
  const wet = useTransform(time, (t) => share(rain, t));
  const palette = usePalette(time, sunrise, sunset);
  const sky = useMotionTemplate`linear-gradient(${palette.top} 12%, ${palette.low} 72%)`;
  const stars = useTransform(() => (1 - day.get()) * (1 - cover.get() * 0.8));
  // Overcast takes the color out of a day sky and the light out of a night one.
  const grey = useTransform(
    () => clamp((cover.get() - 0.45) * 1.5, 0, 0.8) * (0.35 + day.get() * 0.65)
  );
  const gloom = useTransform(
    cover,
    (c) => `brightness(${1 - clamp((c - 0.5) * 0.5, 0, 0.22)})`
  );
  const tint = useTransform(
    time,
    [
      0,
      sunrise - 1,
      sunrise,
      sunrise + 1.5,
      sunset - 1.5,
      sunset,
      sunset + 1.2,
      DAY,
    ],
    [
      "#4a5588",
      "#5a6096",
      "#ffd9c7",
      "#ffffff",
      "#f1f4f7",
      "#ffc9ad",
      "#6d6496",
      "#4a5588",
    ]
  );

  const pointTo = (event: PointerEvent) => {
    const box = rail.current?.getBoundingClientRect();
    if (box) {
      go(((event.clientX - box.left) / box.width) * LAST);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const from = target.get();
    const next = Math.floor(from) + 1;
    const last = Math.ceil(from) - 1;
    const moves: Record<string, number> = {
      ArrowRight: next,
      ArrowUp: next,
      ArrowLeft: last,
      ArrowDown: last,
      PageUp: next + 2,
      PageDown: last - 2,
      Home: 0,
      End: LAST,
    };
    if (event.key in moves) {
      event.preventDefault();
      go(moves[event.key]);
    }
  };

  const light = shown > sunrise && shown < sunset;
  const words = conditions(share(clouds, shown), share(rain, shown), light);
  const degrees = Math.round(at(temperatures, shown));
  const away = Math.abs(shown - now) > 0.3;

  return (
    <div
      {...props}
      className={cn(
        "relative isolate h-[440px] w-full max-w-[380px] select-none overflow-hidden rounded-[32px] text-white shadow-[0_1px_2px_rgb(0_0_0/0.08),0_16px_40px_-20px_rgb(0_0_0/0.4)]",
        className
      )}
    >
      <motion.div className="absolute inset-0" style={{ background: sky }} />
      <Stars shown={stars} />
      <Orb from={sunrise} kind="sun" length={sunset - sunrise} time={time} />
      <Orb
        from={sunset}
        kind="moon"
        length={DAY - sunset + sunrise}
        time={time}
      />
      <motion.div
        className="absolute inset-0 bg-[#5f7284]"
        style={{ opacity: grey }}
      />
      {/* Clouds thin out behind the words, so white never sits on white. */}
      <motion.div
        className="absolute inset-0 [mask-image:radial-gradient(210px_150px_at_18%_26%,rgb(0_0_0/0.12)_55%,#000)]"
        style={{ filter: gloom }}
      >
        {CLOUDS.map((cloud) => (
          <Cloud
            cloud={cloud}
            cover={cover}
            key={cloud.at}
            time={time}
            tint={tint}
          />
        ))}
      </motion.div>
      <Hills far={palette.far} mid={palette.mid} />
      <Rain amount={wet} still={still} />
      <Ground color={palette.near} />

      <div className="pointer-events-none absolute inset-x-6 top-5">
        <p className="flex h-8 items-center font-medium text-[15px]">
          {place}
          <span className="ml-2 font-normal text-white/80 tabular-nums">
            {away ? clock(shown) : "Now"}
          </span>
        </p>
        <p className="mt-1 font-light text-[76px] tabular-nums leading-none tracking-[-0.05em]">
          {degrees}°
        </p>
        <div className="relative mt-2 h-6 text-[17px]">
          <AnimatePresence initial={false}>
            <motion.p
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-0"
              exit={{ opacity: 0, y: -6 }}
              initial={{ opacity: 0, y: 6 }}
              key={words}
              transition={{ duration: still ? 0 : 0.2 }}
            >
              {words}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* The whole card is the slider; the rail only says where the day is. */}
      <div
        aria-label={`Time of day in ${place}`}
        aria-valuemax={LAST}
        aria-valuemin={0}
        aria-valuenow={shown}
        aria-valuetext={`${clock(shown)}, ${degrees}°, ${words}`}
        className="absolute inset-0 cursor-ew-resize touch-pan-y rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
        onKeyDown={onKeyDown}
        onLostPointerCapture={() => {
          dragging.current = null;
        }}
        onPointerDown={(event) => {
          if (event.isPrimary && event.button === 0) {
            dragging.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointTo(event);
          }
        }}
        onPointerMove={(event) => {
          if (dragging.current === event.pointerId) {
            pointTo(event);
          }
        }}
        role="slider"
        tabIndex={0}
      >
        <div className="absolute inset-x-6 bottom-5" ref={rail}>
          <Curve
            now={now}
            rain={rain}
            temperatures={temperatures}
            time={time}
          />
        </div>
      </div>

      <button
        className={cn(
          "absolute top-5 right-5 h-8 rounded-full bg-white px-3.5 font-medium text-[13px] text-zinc-900 outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/40",
          away ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => go(now)}
        tabIndex={away ? 0 : -1}
        type="button"
      >
        Now
      </button>
    </div>
  );
}

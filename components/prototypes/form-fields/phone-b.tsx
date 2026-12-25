"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  COUNTRIES,
  type Country,
  countryOf,
  Flag,
  group,
  maxDigits,
  readPhone,
} from "./countries";
import { WORLD } from "./world";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_FLY = [0.65, 0, 0.2, 1] as const;
/** Pixels between two dots of the map, two degrees apart. */
const DOT = 11;
const COLS = 180;
const TOP_LATITUDE = 76;
const VIEW = 232;
const TOKEN = /(\d*)([a-z#.])/g;

const LETTERS: Record<string, string> = {
  US: "a",
  GB: "b",
  FR: "c",
  DE: "d",
  IT: "e",
  ES: "f",
  NL: "g",
  SE: "h",
  CH: "i",
  JP: "j",
  KR: "k",
  TH: "l",
  SG: "m",
  VN: "n",
  ID: "o",
  IN: "p",
  AU: "q",
  CA: "r",
  BR: "s",
  AE: "t",
};

/** One path per letter: every dot is a zero-length stroke with round ends. */
const PATHS = (() => {
  const out: Record<string, string> = { "#": "" };
  WORLD.split("|").forEach((row, r) => {
    let c = 0;
    for (const [, count, letter] of row.matchAll(TOKEN)) {
      const n = count ? Number(count) : 1;
      if (letter !== ".") {
        for (let i = 0; i < n; i++) {
          out[letter] =
            `${out[letter] ?? ""}M${(c + i + 0.5) * DOT} ${(r + 0.5) * DOT}h0`;
        }
      }
      c += n;
    }
  });
  return out;
})();
const ROWS = WORLD.split("|").length;
const LAND = Object.values(PATHS).join("");

const project = ([lon, lat]: [number, number]) => ({
  x: ((lon + 180) / 2) * DOT,
  y: ((TOP_LATITUDE - lat) / 2) * DOT,
});

export interface PhoneInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  defaultCountry?: string;
  /** National digits. */
  defaultValue?: string;
  /** The number in E.164, such as "+33612345678". */
  onValueChange?: (value: string) => void;
}

/**
 * A phone field with the world above it: the dialling code flies the map to
 * its country and tells you what time it is there.
 */
export default function PhoneInput({
  defaultCountry = "KR",
  defaultValue = "",
  onValueChange,
  className,
  ...props
}: PhoneInputProps) {
  const [country, setCountry] = useState(countryOf(defaultCountry));
  const [digits, setDigits] = useState(defaultValue);
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const shown = draft ?? group(digits, country.groups);
  const sample = group(country.sample, country.groups);

  const write = (raw: string) => {
    const read = readPhone(raw, country);
    setDraft(read.draft);
    setCountry(read.country);
    setDigits(read.digits);
    onValueChange?.(`+${read.country.dial}${read.digits}`);
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-sm overflow-hidden rounded-[28px] border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900",
        className
      )}
    >
      <DotMap country={country} />
      <div className="px-3 pb-3">
        <div
          className={cn(
            "flex h-15 items-center rounded-[18px] border bg-white transition-[border-color,box-shadow] duration-150 dark:bg-zinc-950",
            focused
              ? "border-zinc-400 ring-4 ring-zinc-900/5 dark:border-zinc-600 dark:ring-white/5"
              : "border-zinc-200 dark:border-zinc-800"
          )}
        >
          <label className="relative flex h-full shrink-0 items-center gap-2.5 rounded-l-[17px] pr-1 pl-4 focus-within:ring-2 focus-within:ring-zinc-400 focus-within:ring-inset">
            <Flag
              className="h-4 w-6 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
              code={country.code}
            />
            <span className="text-[17px] text-zinc-900 tabular-nums dark:text-zinc-50">
              +{country.dial}
            </span>
            {/* The system's own picker: best on phones, and it types ahead. */}
            <select
              aria-label="Country"
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(event) => {
                const next = countryOf(event.target.value);
                setCountry(next);
                setDraft(null);
                setDigits(digits.slice(0, maxDigits(next)));
                inputRef.current?.focus();
              }}
              value={country.code}
            >
              {COUNTRIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name} (+{item.dial})
                </option>
              ))}
            </select>
          </label>
          <div className="relative h-full min-w-0 flex-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center whitespace-pre pl-2 text-[17px] tabular-nums"
            >
              <span className="text-transparent">{shown}</span>
              {draft === null && (
                <span className="text-zinc-400 dark:text-zinc-600">
                  {sample.slice(shown.length)}
                </span>
              )}
            </span>
            <input
              aria-label="Phone number"
              autoComplete="tel"
              className="absolute inset-0 h-full w-full bg-transparent pl-2 text-[17px] text-zinc-900 tabular-nums outline-none dark:text-zinc-50"
              id={id}
              inputMode="tel"
              onBlur={() => setFocused(false)}
              onChange={(event) => write(event.target.value)}
              onFocus={() => setFocused(true)}
              ref={inputRef}
              type="tel"
              value={shown}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DotMap({ country }: { country: Country }) {
  const reduceMotion = Boolean(useReducedMotion());
  const boxRef = useRef<HTMLDivElement>(null);
  const start = project(country.at);
  const x = useMotionValue(start.x);
  const y = useMotionValue(start.y);
  const zoom = useMotionValue(1);
  const width = useMotionValue(384);
  const transform = useTransform(
    [x, y, zoom, width],
    ([px, py, z, w]: number[]) =>
      `translate(${w / 2}px, ${VIEW / 2}px) scale(${z}) translate(${-px}px, ${-py}px)`
  );

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) {
      return;
    }
    const observer = new ResizeObserver(() => width.set(box.offsetWidth));
    observer.observe(box);
    return () => observer.disconnect();
  }, [width]);

  // Like a flight: up, across, down. The further it goes, the higher it climbs.
  useEffect(() => {
    const to = project(country.at);
    const far = Math.hypot(to.x - x.get(), to.y - y.get());
    if (far < 1) {
      return;
    }
    const duration = reduceMotion ? 0 : Math.min(1.1, 0.55 + far / 2200);
    const flight = { duration, ease: EASE_FLY };
    const runs = [
      animate(x, to.x, flight),
      animate(y, to.y, flight),
      animate(zoom, [zoom.get(), Math.max(0.42, 1 - far / 1600), 1], {
        duration,
        ease: "easeInOut",
      }),
    ];
    return () => {
      for (const run of runs) {
        run.stop();
      }
    };
  }, [country, reduceMotion, x, y, zoom]);

  return (
    <div
      className="relative overflow-hidden"
      ref={boxRef}
      style={{ height: VIEW }}
    >
      <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]">
        <motion.svg
          aria-hidden="true"
          className="absolute top-0 left-0 max-w-none origin-top-left"
          height={ROWS * DOT}
          style={{ transform }}
          width={COLS * DOT}
        >
          <title>World map</title>
          <path
            className="stroke-zinc-200 dark:stroke-zinc-700/70"
            d={LAND}
            strokeLinecap="round"
            strokeWidth="6"
          />
          <AnimatePresence initial={false}>
            <motion.path
              animate={{ opacity: 1 }}
              className="stroke-violet-600 dark:stroke-violet-400"
              d={PATHS[LETTERS[country.code]]}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              initial={{ opacity: 0 }}
              key={country.code}
              strokeLinecap="round"
              strokeWidth="6.500"
              transition={{ duration: 0.3, delay: reduceMotion ? 0 : 0.5 }}
            />
          </AnimatePresence>
        </motion.svg>
      </div>
      <LocalTime country={country} still={reduceMotion} />
    </div>
  );
}

function LocalTime({ country, still }: { country: Country; still: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);
  if (!now) {
    return null;
  }
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: country.timeZone,
  }).format(now);
  return (
    <div className="absolute inset-x-0 bottom-7 flex justify-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.p
          animate={{ opacity: 1, y: 0 }}
          className="flex items-baseline gap-2 rounded-full bg-zinc-900 px-3.5 py-1.5 text-[13px] text-white dark:bg-zinc-50 dark:text-zinc-900"
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          initial={{ opacity: 0, y: still ? 0 : 6 }}
          key={country.code}
          transition={{
            duration: 0.25,
            ease: EASE_OUT,
            delay: still ? 0 : 0.55,
          }}
        >
          <span className="font-medium tabular-nums">{time}</span>
          <span className="text-white/75 dark:text-zinc-600">
            in {country.city}
          </span>
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

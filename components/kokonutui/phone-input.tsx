"use client";

/**
 * @author: @dorianbaffier
 * @description: Phone Input
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, ChevronDown, Search } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SLICES = 15;

export interface PhoneCountry {
  /** ISO 3166 code, such as "FR". */
  code: string;
  name: string;
  dial: string;
  /** How the national number is grouped. */
  groups: number[];
  /** Dialled before a national number at home, dropped abroad. */
  trunk?: string;
  /** A sample number, national digits. */
  sample: string;
  /** Drawn on a 30 x 20 grid. Only needed for countries not listed here. */
  flag?: ReactNode;
}

const COUNTRIES: PhoneCountry[] = [
  {
    code: "US",
    name: "United States",
    dial: "1",
    groups: [3, 3, 4],
    sample: "4155550132",
  },
  {
    code: "GB",
    name: "United Kingdom",
    dial: "44",
    groups: [4, 6],
    trunk: "0",
    sample: "7700900123",
  },
  {
    code: "FR",
    name: "France",
    dial: "33",
    groups: [1, 2, 2, 2, 2],
    trunk: "0",
    sample: "612345678",
  },
  {
    code: "DE",
    name: "Germany",
    dial: "49",
    groups: [3, 4, 4],
    trunk: "0",
    sample: "15123456789",
  },
  {
    code: "ES",
    name: "Spain",
    dial: "34",
    groups: [3, 3, 3],
    sample: "612345678",
  },
  {
    code: "IT",
    name: "Italy",
    dial: "39",
    groups: [3, 3, 4],
    sample: "3123456789",
  },
  {
    code: "NL",
    name: "Netherlands",
    dial: "31",
    groups: [1, 4, 4],
    trunk: "0",
    sample: "612345678",
  },
  {
    code: "SE",
    name: "Sweden",
    dial: "46",
    groups: [2, 3, 2, 2],
    trunk: "0",
    sample: "701234567",
  },
  {
    code: "CH",
    name: "Switzerland",
    dial: "41",
    groups: [2, 3, 2, 2],
    trunk: "0",
    sample: "781234567",
  },
  {
    code: "JP",
    name: "Japan",
    dial: "81",
    groups: [2, 4, 4],
    trunk: "0",
    sample: "9012345678",
  },
  {
    code: "KR",
    name: "South Korea",
    dial: "82",
    groups: [2, 4, 4],
    trunk: "0",
    sample: "1020005678",
  },
  {
    code: "TH",
    name: "Thailand",
    dial: "66",
    groups: [2, 3, 4],
    trunk: "0",
    sample: "812345678",
  },
  {
    code: "SG",
    name: "Singapore",
    dial: "65",
    groups: [4, 4],
    sample: "81234567",
  },
  {
    code: "VN",
    name: "Vietnam",
    dial: "84",
    groups: [2, 3, 2, 2],
    trunk: "0",
    sample: "912345678",
  },
  {
    code: "ID",
    name: "Indonesia",
    dial: "62",
    groups: [3, 4, 4],
    trunk: "0",
    sample: "81234567890",
  },
  {
    code: "IN",
    name: "India",
    dial: "91",
    groups: [5, 5],
    trunk: "0",
    sample: "8123456789",
  },
  {
    code: "AU",
    name: "Australia",
    dial: "61",
    groups: [3, 3, 3],
    trunk: "0",
    sample: "412345678",
  },
  {
    code: "CA",
    name: "Canada",
    dial: "1",
    groups: [3, 3, 4],
    sample: "5065550134",
  },
  {
    code: "BR",
    name: "Brazil",
    dial: "55",
    groups: [2, 5, 4],
    trunk: "0",
    sample: "11961234567",
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    dial: "971",
    groups: [2, 3, 4],
    trunk: "0",
    sample: "501234567",
  },
];

const maxDigits = (country: PhoneCountry) =>
  country.groups.reduce((sum, size) => sum + size, 0);

function group(digits: string, groups: number[]) {
  const out: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) {
      break;
    }
    out.push(digits.slice(at, at + size));
    at += size;
  }
  return out.join(" ");
}

const NOT_DIGIT = /\D/g;
const CANADA =
  /^1(204|226|236|249|250|289|306|343|365|403|416|418|431|437|438|450|506|514|519|548|579|581|587|604|613|639|647|672|705|709|778|780|782|807|819|825|867|873|902|905)/;

/**
 * Reads whatever was typed, pasted or autofilled. A number that starts with
 * "+" or "00" also picks the country once its code is known.
 */
function readPhone(
  raw: string,
  current: PhoneCountry,
  countries: PhoneCountry[]
) {
  const trimmed = raw.trim();
  const international = trimmed.startsWith("+") || trimmed.startsWith("00");
  let digits = raw.replace(NOT_DIGIT, "");
  if (international) {
    if (trimmed.startsWith("00")) {
      digits = digits.slice(2);
    }
    const canada =
      CANADA.test(digits) && countries.find(({ code }) => code === "CA");
    const found =
      canada || countries.find(({ dial }) => digits.startsWith(dial));
    if (!found) {
      return { country: current, digits: "", draft: `+${digits}` };
    }
    return {
      country: found,
      digits: digits.slice(found.dial.length).slice(0, maxDigits(found)),
      draft: null,
    };
  }
  if (current.trunk && digits.startsWith(current.trunk)) {
    digits = digits.slice(current.trunk.length);
  }
  return {
    country: current,
    digits: digits.slice(0, maxDigits(current)),
    draft: null,
  };
}

export interface PhoneInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  /** ISO code of the country to start with. */
  defaultCountry?: string;
  /** Countries to offer. Pass your own to add or remove some. */
  countries?: PhoneCountry[];
  /** National digits. */
  defaultValue?: string;
  /** The number in E.164, such as "+33612345678". */
  onValueChange?: (value: string) => void;
}

/**
 * A phone field whose flag flies: type or paste a number with its code and
 * the right flag catches the wind.
 */
export default function PhoneInput({
  label = "Phone number",
  defaultCountry = "FR",
  countries = COUNTRIES,
  defaultValue = "6123456",
  onValueChange,
  className,
  ...props
}: PhoneInputProps) {
  const [country, setCountry] = useState(
    () => countries.find(({ code }) => code === defaultCountry) ?? countries[0]
  );
  const [digits, setDigits] = useState(defaultValue);
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const full = digits.length === maxDigits(country);
  const shown = draft ?? group(digits, country.groups);
  const sample = group(country.sample, country.groups);

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const write = (raw: string) => {
    const read = readPhone(raw, country, countries);
    setDraft(read.draft);
    setCountry(read.country);
    setDigits(read.digits);
    onValueChange?.(`+${read.country.dial}${read.digits}`);
  };

  const choose = (next: PhoneCountry) => {
    const kept = digits.slice(0, maxDigits(next));
    setCountry(next);
    setDraft(null);
    setDigits(kept);
    onValueChange?.(`+${next.dial}${kept}`);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <label
        className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
        htmlFor={id}
      >
        {label}
      </label>
      <div
        className={cn(
          "mt-2.5 overflow-hidden rounded-[22px] border bg-white transition-[border-color,box-shadow] duration-150 dark:bg-zinc-900",
          focused && !open
            ? "border-zinc-400 ring-4 ring-zinc-900/5 dark:border-zinc-600 dark:ring-white/5"
            : "border-zinc-200 dark:border-zinc-800"
        )}
        ref={rootRef}
      >
        <div className="relative flex h-16 items-center">
          <button
            aria-expanded={open}
            aria-label={`Country: ${country.name}, +${country.dial}`}
            className="ml-2 flex h-12 shrink-0 items-center gap-2 rounded-[14px] pr-2 pl-3 outline-none transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-800"
            onClick={() => setOpen(!open)}
            type="button"
          >
            <FlyingFlag country={country} still={reduceMotion} />
            <ChevronDown
              aria-hidden
              className={cn(
                "size-3.5 text-zinc-500 transition-transform duration-200 dark:text-zinc-400",
                open && "rotate-180"
              )}
            />
          </button>
          <span className="pl-1.5 text-[17px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {draft === null ? `+${country.dial}` : ""}
          </span>
          <div className="relative h-full min-w-0 flex-1">
            {/* What's left to type, in the country's own grouping. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center whitespace-pre pl-2 text-[17px] tabular-nums"
            >
              <span className="text-transparent">{shown}</span>
              {draft === null && (
                <span className="text-zinc-300 dark:text-zinc-600">
                  {sample.slice(shown.length)}
                </span>
              )}
            </span>
            <input
              autoComplete="tel"
              className="absolute inset-0 h-full w-full bg-transparent pl-2 text-[17px] text-zinc-900 tabular-nums outline-none dark:text-zinc-50"
              id={id}
              inputMode="tel"
              onBlur={() => setFocused(false)}
              onChange={(event) => write(event.target.value)}
              onFocus={() => {
                setFocused(true);
                setOpen(false);
              }}
              ref={inputRef}
              type="tel"
              value={shown}
            />
          </div>
          <AnimatePresence initial={false}>
            {full && (
              <motion.span
                animate={{ opacity: 1, scale: 1 }}
                className="mr-5 text-emerald-600 dark:text-emerald-400"
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                initial={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
              >
                <Check aria-hidden className="size-5" strokeWidth={2.5} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{
                height: 0,
                opacity: 0,
                transition: {
                  duration: reduceMotion ? 0 : 0.18,
                  ease: EASE_OUT,
                },
              }}
              initial={{ height: 0, opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.26, ease: EASE_OUT }}
            >
              <CountryList
                countries={countries}
                current={country}
                id={id}
                onChoose={choose}
                onClose={() => {
                  setOpen(false);
                  inputRef.current?.focus();
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p
        aria-live="polite"
        className="mt-3 text-[13px] text-zinc-500 dark:text-zinc-400"
      >
        {full
          ? `${country.name} mobile, ready to go`
          : "Paste any number. The country sets itself"}
      </p>
    </div>
  );
}

/** The flag, cut in thin upright slices that ride a wave when it changes. */
function FlyingFlag({
  country,
  still,
}: {
  country: PhoneCountry;
  still: boolean;
}) {
  const { code } = country;
  // The flag that last came to rest. Anything newer is still in the wind.
  const [settled, setSettled] = useState(code);
  const clip = useId();
  if (still || settled === code) {
    return (
      <Flag
        className="my-1 h-7 w-[42px] rounded-[5px] ring-1 ring-black/10 dark:ring-white/15"
        country={country}
      />
    );
  }
  const width = 30 / SLICES;
  return (
    <svg
      aria-hidden="true"
      className="my-1 h-7 w-[42px] overflow-visible"
      key={code}
      viewBox="0 0 30 20"
    >
      <defs>
        <clipPath id={`${clip}-round`}>
          <rect height="20" rx="3.200" width="30" />
        </clipPath>
        {Array.from({ length: SLICES }, (_, i) => (
          <clipPath id={`${clip}-${i}`} key={`clip-${i.toString()}`}>
            <rect height="20" width={width + 0.35} x={i * width} />
          </clipPath>
        ))}
      </defs>
      {Array.from({ length: SLICES }, (_, i) => {
        // Pinned at the pole, loose at the far end.
        const swing = 0.5 + (i / SLICES) * 2.4;
        const at = {
          delay: i * 0.035,
          duration: 1.2,
          ease: "easeInOut" as const,
        };
        return (
          <motion.g
            animate={{
              y: [0, -swing, swing, -swing * 0.6, swing * 0.3, 0],
            }}
            key={`slice-${i.toString()}`}
            onAnimationComplete={
              i === SLICES - 1 ? () => setSettled(code) : undefined
            }
            transition={at}
          >
            <g clipPath={`url(#${clip}-${i})`}>
              <g clipPath={`url(#${clip}-round)`}>
                {flagOf(country)}
                <motion.rect
                  animate={{ opacity: [0, 0.2, 0, 0.13, 0, 0] }}
                  fill="#000"
                  height="20"
                  initial={{ opacity: 0 }}
                  transition={at}
                  width="30"
                />
              </g>
            </g>
          </motion.g>
        );
      })}
    </svg>
  );
}

function CountryList({
  id,
  countries,
  current,
  onChoose,
  onClose,
}: {
  id: string;
  countries: PhoneCountry[];
  current: PhoneCountry;
  onChoose: (country: PhoneCountry) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase().replace("+", "");
  const found = countries.filter(
    (country) =>
      country.name.toLowerCase().includes(needle) ||
      country.dial.startsWith(needle) ||
      country.code.toLowerCase() === needle
  );
  const [at, setAt] = useState(() => countries.indexOf(current));
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      searchRef.current?.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    const list = listRef.current;
    const row = list?.children[at] as HTMLElement | undefined;
    if (!(list && row)) {
      return;
    }
    const top = row.offsetTop - list.offsetTop;
    if (top < list.scrollTop) {
      list.scrollTop = top;
    } else if (top + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + row.offsetHeight - list.clientHeight;
    }
  }, [at]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setAt((at + step + found.length) % Math.max(1, found.length));
    } else if (event.key === "Enter" && found[at]) {
      event.preventDefault();
      onChoose(found[at]);
    } else if (event.key === "Escape") {
      onClose();
    }
  };

  return (
    <div className="border-zinc-200 border-t dark:border-zinc-800">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-zinc-400"
        />
        <input
          aria-activedescendant={
            found[at] ? `${id}-${found[at].code}` : undefined
          }
          aria-autocomplete="list"
          aria-controls={`${id}-list`}
          aria-expanded
          aria-label="Search countries"
          autoComplete="off"
          className="h-12 w-full bg-transparent pr-5 pl-12 pointer-fine:text-[15px] text-base text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400"
          onChange={(event) => {
            setQuery(event.target.value);
            setAt(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Country or code"
          ref={searchRef}
          role="combobox"
          value={query}
        />
      </div>
      <div
        aria-label="Countries"
        className="h-[220px] overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-width:thin]"
        id={`${id}-list`}
        ref={listRef}
        role="listbox"
      >
        {found.map((country, i) => (
          <button
            aria-selected={country.code === current.code}
            className={cn(
              "flex h-11 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] text-zinc-900 dark:text-zinc-100",
              i === at && "bg-zinc-100 dark:bg-zinc-800"
            )}
            id={`${id}-${country.code}`}
            key={country.code}
            onClick={() => onChoose(country)}
            onPointerMove={() => i !== at && setAt(i)}
            role="option"
            tabIndex={-1}
            type="button"
          >
            <Flag
              className="h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
              country={country}
            />
            <span className="flex-1 truncate">{country.name}</span>
            <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
              +{country.dial}
            </span>
          </button>
        ))}
        {found.length === 0 && (
          <p className="px-3 py-3 text-sm text-zinc-500 dark:text-zinc-400">
            No country matches “{query}”
          </p>
        )}
      </div>
    </div>
  );
}

const across = (...colors: string[]) =>
  colors.map((color, i) => (
    <rect
      fill={color}
      height="20"
      key={color + i.toString()}
      width={30 / colors.length + 0.1}
      x={(30 / colors.length) * i}
    />
  ));
const down = (colors: string[], heights?: number[]) => {
  let y = 0;
  return colors.map((color, i) => {
    const h = heights?.[i] ?? 20 / colors.length;
    const rect = (
      <rect
        fill={color}
        height={h + 0.1}
        key={color + i.toString()}
        width="30"
        y={y}
      />
    );
    y += h;
    return rect;
  });
};
const star = (cx: number, cy: number, r: number, turn = 0) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2 + turn;
    const q = i % 2 ? r * 0.4 : r;
    return `${(cx + Math.cos(a) * q).toFixed(2)} ${(cy + Math.sin(a) * q).toFixed(2)}`;
  }).join("L")}Z`;

const UNION = (
  <>
    <rect fill="#012169" height="20" width="30" />
    <path d="M0 0L30 20M30 0L0 20" stroke="#fff" strokeWidth="4" />
    <path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth="1.6" />
    <path d="M15 0V20M0 10H30" stroke="#fff" strokeWidth="6.600" />
    <path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth="4" />
  </>
);

const trigram = (x: number, y: number, turn: number, broken: boolean[]) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
    {broken.map((isBroken, i) => (
      <path
        d={isBroken ? "M-2.200 0H-.3M.3 0H2.200" : "M-2.200 0H2.200"}
        key={`bar-${i.toString()}`}
        stroke="#111"
        strokeWidth=".8"
        transform={`translate(0 ${(i - 1) * 1.25})`}
      />
    ))}
  </g>
);

/** Flags on a 30 x 20 grid. Emoji flags don't draw on Windows. */
const FLAGS: Record<string, ReactNode> = {
  FR: across("#0055A4", "#fff", "#EF4135"),
  IT: across("#009246", "#fff", "#CE2B37"),
  DE: down(["#111", "#DD0000", "#FFCE00"]),
  NL: down(["#AE1C28", "#fff", "#21468B"]),
  ES: down(["#AA151B", "#F1BF00", "#AA151B"], [5, 10, 5]),
  TH: down(
    ["#A51931", "#fff", "#2D2A4A", "#fff", "#A51931"],
    [3.33, 3.33, 6.67, 3.33, 3.34]
  ),
  ID: down(["#E70011", "#fff"]),
  GB: UNION,
  JP: (
    <>
      <rect fill="#fff" height="20" width="30" />
      <circle cx="15" cy="10" fill="#BC002D" r="6" />
    </>
  ),
  KR: (
    <>
      <rect fill="#fff" height="20" width="30" />
      <g transform="rotate(33.700 15 10)">
        <path d="M10 10a5 5 0 0 1 10 0z" fill="#CD2E3A" />
        <path d="M10 10a5 5 0 0 0 10 0z" fill="#0047A0" />
        <circle cx="12.500" cy="10" fill="#CD2E3A" r="2.500" />
        <circle cx="17.500" cy="10" fill="#0047A0" r="2.500" />
      </g>
      {trigram(6.2, 4.4, -56, [false, false, false])}
      {trigram(23.8, 4.4, 56, [true, false, true])}
      {trigram(6.2, 15.6, 56, [false, true, false])}
      {trigram(23.8, 15.6, -56, [true, true, true])}
    </>
  ),
  SE: (
    <>
      <rect fill="#006AA7" height="20" width="30" />
      <path d="M11 0V20M0 10H30" stroke="#FECC00" strokeWidth="4" />
    </>
  ),
  CH: (
    <>
      <rect fill="#DA291C" height="20" width="30" />
      <path
        d="M15 4.500V15.500M9.500 10H20.500"
        stroke="#fff"
        strokeWidth="3.600"
      />
    </>
  ),
  SG: (
    <>
      {down(["#EF3340", "#fff"])}
      <circle cx="7" cy="5" fill="#fff" r="3.600" />
      <circle cx="8.500" cy="5" fill="#EF3340" r="3.300" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          d={star(
            10.4 + Math.cos((i * 2 * Math.PI) / 5 - Math.PI / 2) * 1.9,
            5 + Math.sin((i * 2 * Math.PI) / 5 - Math.PI / 2) * 1.9,
            0.75
          )}
          fill="#fff"
          key={i}
        />
      ))}
    </>
  ),
  VN: (
    <>
      <rect fill="#DA251D" height="20" width="30" />
      <path d={star(15, 10.5, 6)} fill="#FF0" />
    </>
  ),
  IN: (
    <>
      {down(["#FF9933", "#fff", "#138808"])}
      <circle
        cx="15"
        cy="10"
        fill="none"
        r="2.500"
        stroke="#000080"
        strokeWidth=".6"
      />
      <circle
        cx="15"
        cy="10"
        fill="none"
        r="1.250"
        stroke="#000080"
        strokeDasharray=".3 .35"
        strokeWidth="2.400"
      />
    </>
  ),
  AU: (
    <>
      <rect fill="#012169" height="20" width="30" />
      <svg height="10" viewBox="0 0 30 20" width="15">
        <title>Union</title>
        {UNION}
      </svg>
      <path d={star(7.5, 15, 2.6)} fill="#fff" />
      {[
        [22.5, 4],
        [19, 9],
        [26, 8],
        [22.5, 16],
        [24.3, 11],
      ].map(([x, y], i) => (
        <path
          d={star(x, y, i === 4 ? 0.8 : 1.4)}
          fill="#fff"
          key={`${x}-${y}`}
        />
      ))}
    </>
  ),
  CA: (
    <>
      <rect fill="#fff" height="20" width="30" />
      <path d="M0 0H7.500V20H0zM22.500 0H30V20H22.500z" fill="#D80621" />
      <path
        d="M15 3.500l1.300 2.500 1.500-.8-.6 3.500 1.700-1.700.4 1 1.900-.3-.7 1.900.8.5-3.200 2.700.3 1.200-3-.4.1 2.900h-.9l.1-2.900-3 .4.3-1.200-3.200-2.700.8-.5-.7-1.900 1.900.3.4-1 1.700 1.700-.6-3.500 1.500.8z"
        fill="#D80621"
      />
    </>
  ),
  BR: (
    <>
      <rect fill="#009739" height="20" width="30" />
      <path d="M15 2L27 10L15 18L3 10Z" fill="#FEDD00" />
      <circle cx="15" cy="10" fill="#012169" r="4.200" />
      <path
        d="M11 9.200a9 9 0 0 1 8 2.800"
        fill="none"
        stroke="#fff"
        strokeWidth=".9"
      />
    </>
  ),
  AE: (
    <>
      {down(["#00732F", "#fff", "#111"])}
      <rect fill="#F00" height="20" width="8" />
    </>
  ),
  US: (
    <>
      <rect fill="#fff" height="20" width="30" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          fill="#B22234"
          height={20 / 13}
          key={i}
          width="30"
          y={(i * 40) / 13}
        />
      ))}
      <rect fill="#3C3B6E" height={140 / 13} width="13" />
      {[0, 1, 2, 3, 4].flatMap((row) =>
        [0, 1, 2, 3].map((col) => (
          <circle
            cx={1.8 + col * 3 + (row % 2) * 0.6}
            cy={1.6 + row * 1.9}
            fill="#fff"
            key={`${row}-${col}`}
            r=".55"
          />
        ))
      )}
    </>
  ),
};

/** The drawing, or the country's code when there is none. */
const flagOf = ({ code, flag }: PhoneCountry) =>
  flag ??
  FLAGS[code] ?? (
    <>
      <rect fill="#e4e4e7" height="20" width="30" />
      <text
        fill="#3f3f46"
        fontSize="10"
        fontWeight="600"
        textAnchor="middle"
        x="15"
        y="13.500"
      >
        {code}
      </text>
    </>
  );

function Flag({
  country,
  className,
}: {
  country: PhoneCountry;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 30 20">
      {flagOf(country)}
    </svg>
  );
}

"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  COUNTRIES,
  type Country,
  countryOf,
  FLAGS,
  Flag,
  group,
  maxDigits,
  readPhone,
} from "./countries";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SLICES = 15;

export interface PhoneInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  defaultCountry?: string;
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
  defaultValue = "6123456",
  onValueChange,
  className,
  ...props
}: PhoneInputProps) {
  const [country, setCountry] = useState(countryOf(defaultCountry));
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
    const read = readPhone(raw, country);
    setDraft(read.draft);
    setCountry(read.country);
    setDigits(read.digits);
    onValueChange?.(`+${read.country.dial}${read.digits}`);
  };

  const choose = (next: Country) => {
    setCountry(next);
    setDraft(null);
    setDigits(digits.slice(0, maxDigits(next)));
    onValueChange?.(`+${next.dial}${digits}`);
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
            <FlyingFlag code={country.code} still={reduceMotion} />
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
function FlyingFlag({ code, still }: { code: string; still: boolean }) {
  // The flag that last came to rest. Anything newer is still in the wind.
  const [settled, setSettled] = useState(code);
  const clip = useId();
  if (still || settled === code) {
    return (
      <Flag
        className="my-1 h-7 w-[42px] rounded-[5px] ring-1 ring-black/10 dark:ring-white/15"
        code={code}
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
      <title>{code}</title>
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
                {FLAGS[code]}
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
  current,
  onChoose,
  onClose,
}: {
  id: string;
  current: Country;
  onChoose: (country: Country) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase().replace("+", "");
  const found = COUNTRIES.filter(
    (country) =>
      country.name.toLowerCase().includes(needle) ||
      country.dial.startsWith(needle) ||
      country.code.toLowerCase() === needle
  );
  const [at, setAt] = useState(() => COUNTRIES.indexOf(current));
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
          <div
            aria-selected={country.code === current.code}
            className={cn(
              "flex h-11 cursor-pointer items-center gap-3 rounded-[14px] px-3 text-[15px] text-zinc-900 dark:text-zinc-100",
              i === at && "bg-zinc-100 dark:bg-zinc-800"
            )}
            id={`${id}-${country.code}`}
            key={country.code}
            onClick={() => onChoose(country)}
            onKeyDown={undefined}
            onPointerMove={() => i !== at && setAt(i)}
            role="option"
            tabIndex={-1}
          >
            <Flag
              className="h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
              code={country.code}
            />
            <span className="flex-1 truncate">{country.name}</span>
            <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
              +{country.dial}
            </span>
          </div>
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

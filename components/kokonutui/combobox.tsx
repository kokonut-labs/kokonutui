"use client";

/**
 * @author: @dorianbaffier
 * @description: Combobox
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Check, Globe, X } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Other names people type, such as "Holland" for the Netherlands. */
  aliases?: string[];
  /** Up to 24px wide. Shown in the list, and in the field once it matches. */
  icon?: ReactNode;
}

export interface ComboboxProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  placeholder?: string;
  /** Sits in the field while nothing matches. */
  icon?: ReactNode;
  options?: ComboboxOption[];
  value?: ComboboxOption | null;
  defaultValue?: ComboboxOption | null;
  onValueChange?: (option: ComboboxOption | null) => void;
  /** Name of the field in a form. Sends the option's `value`. */
  name?: string;
  disabled?: boolean;
}

/** Flags are drawn on a 24 by 16 sheet: bands first, then what sits on them. */
const bands = (colors: string[], vertical = false, sizes?: number[]) => {
  const parts = sizes ?? colors.map(() => 1);
  const total = parts.reduce((a, b) => a + b, 0);
  let at = 0;
  return colors.map((color, i) => {
    const start = (at / total) * (vertical ? 24 : 16);
    const size = (parts[i] / total) * (vertical ? 24 : 16) + 0.05;
    at += parts[i];
    return vertical ? (
      <rect fill={color} height="16" key={start} width={size} x={start} />
    ) : (
      <rect fill={color} height={size} key={start} width="24" y={start} />
    );
  });
};

const nordic = (field: string, cross: string, inner?: string) => (
  <>
    <rect fill={field} height="16" width="24" />
    <path d="M9 0v16M0 8h24" stroke={cross} strokeWidth={inner ? 4 : 3} />
    {inner ? <path d="M9 0v16M0 8h24" stroke={inner} strokeWidth="2" /> : null}
  </>
);

const DEMO_FLAGS: (ComboboxOption & { art: ReactNode })[] = [
  {
    value: "AT",
    label: "Austria",
    art: bands(["#c8102e", "#fff", "#c8102e"]),
  },
  {
    value: "BE",
    label: "Belgium",
    art: bands(["#111", "#fdda25", "#ef3340"], true),
  },
  {
    value: "CO",
    label: "Colombia",
    art: bands(["#fcd116", "#003893", "#ce1126"], false, [2, 1, 1]),
  },
  { value: "DK", label: "Denmark", art: nordic("#c8102e", "#fff") },
  { value: "EE", label: "Estonia", art: bands(["#0072ce", "#111", "#fff"]) },
  {
    value: "FI",
    label: "Finland",
    aliases: ["Suomi"],
    art: nordic("#fff", "#003580"),
  },
  {
    value: "FR",
    label: "France",
    art: bands(["#002654", "#fff", "#ce1126"], true),
  },
  {
    value: "DE",
    label: "Germany",
    aliases: ["Deutschland"],
    art: bands(["#111", "#dd0000", "#ffce00"]),
  },
  { value: "IS", label: "Iceland", art: nordic("#02529c", "#fff", "#dc1e35") },
  { value: "ID", label: "Indonesia", art: bands(["#ce1126", "#fff"]) },
  {
    value: "IE",
    label: "Ireland",
    art: bands(["#169b62", "#fff", "#ff883e"], true),
  },
  {
    value: "IT",
    label: "Italy",
    aliases: ["Italia"],
    art: bands(["#009246", "#fff", "#ce2b37"], true),
  },
  {
    value: "JP",
    label: "Japan",
    aliases: ["Nippon"],
    art: (
      <>
        <rect fill="#fff" height="16" width="24" />
        <circle cx="12" cy="8" fill="#bc002d" r="4.6" />
      </>
    ),
  },
  {
    value: "LT",
    label: "Lithuania",
    art: bands(["#fdb913", "#006a44", "#c1272d"]),
  },
  {
    value: "NL",
    label: "Netherlands",
    aliases: ["Holland"],
    art: bands(["#ae1c28", "#fff", "#21468b"]),
  },
  {
    value: "NG",
    label: "Nigeria",
    art: bands(["#008751", "#fff", "#008751"], true),
  },
  {
    value: "NO",
    label: "Norway",
    aliases: ["Norge"],
    art: nordic("#ba0c2f", "#fff", "#00205b"),
  },
  {
    value: "PL",
    label: "Poland",
    aliases: ["Polska"],
    art: bands(["#fff", "#dc143c"]),
  },
  {
    value: "RO",
    label: "Romania",
    art: bands(["#002b7f", "#fcd116", "#ce1126"], true),
  },
  {
    value: "SE",
    label: "Sweden",
    aliases: ["Sverige"],
    art: nordic("#006aa7", "#fecc02"),
  },
  {
    value: "CH",
    label: "Switzerland",
    aliases: ["Suisse", "Schweiz"],
    art: (
      <>
        <rect fill="#da291c" height="16" width="24" />
        <path d="M12 3.4v9.2M7.4 8h9.2" stroke="#fff" strokeWidth="3" />
      </>
    ),
  },
  {
    value: "TH",
    label: "Thailand",
    art: bands(
      ["#a51931", "#f4f5f8", "#2d2a4a", "#f4f5f8", "#a51931"],
      false,
      [1, 1, 2, 1, 1]
    ),
  },
  { value: "UA", label: "Ukraine", art: bands(["#0057b7", "#ffd700"]) },
  {
    value: "GB",
    label: "United Kingdom",
    aliases: ["UK", "Great Britain", "England"],
    art: (
      <>
        <rect fill="#012169" height="16" width="24" />
        <path d="M0 0l24 16M24 0L0 16" stroke="#fff" strokeWidth="3.2" />
        <path d="M0 0l24 16M24 0L0 16" stroke="#c8102e" strokeWidth="1.2" />
        <path d="M12 0v16M0 8h24" stroke="#fff" strokeWidth="5.2" />
        <path d="M12 0v16M0 8h24" stroke="#c8102e" strokeWidth="3" />
      </>
    ),
  },
  {
    value: "US",
    label: "United States",
    aliases: ["USA", "America"],
    art: (
      <>
        {bands([
          "#b31942",
          "#fff",
          "#b31942",
          "#fff",
          "#b31942",
          "#fff",
          "#b31942",
        ])}
        <rect fill="#0a3161" height="9.2" width="11" />
        <path
          d="M2 2.2h8M3.4 4.6h6M2 7h8"
          stroke="#fff"
          strokeDasharray="0.9 1.5"
          strokeWidth="0.9"
        />
      </>
    ),
  },
];

const DEMO_COUNTRIES: ComboboxOption[] = DEMO_FLAGS.map(
  ({ art, ...country }) => ({
    ...country,
    icon: (
      <svg
        aria-hidden="true"
        className="h-4 w-6 shrink-0 rounded-[4px] shadow-[0_0_0_1px_rgb(0_0_0/0.1)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14)]"
        viewBox="0 0 24 16"
      >
        {art}
      </svg>
    ),
  })
);

const starts = (text: string, query: string) =>
  text.toLowerCase().startsWith(query);

/** The alias that brought a option up, when its own name didn't. */
const viaAlias = (option: ComboboxOption, query: string) =>
  query && !option.label.toLowerCase().includes(query)
    ? option.aliases?.find((alias) => starts(alias, query))
    : undefined;

/** Names that start with the query first, then other names, then the rest. */
const rank = (option: ComboboxOption, query: string) => {
  if (starts(option.label, query)) {
    return 0;
  }
  if (option.aliases?.some((alias) => starts(alias, query))) {
    return 1;
  }
  return option.label.toLowerCase().includes(query) ? 2 : 3;
};

function Marked({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) {
    return text;
  }
  return (
    <>
      {text.slice(0, at)}
      <span className="rounded-[3px] bg-blue-100 text-blue-900 dark:bg-blue-500/25 dark:text-blue-100">
        {text.slice(at, at + query.length)}
      </span>
      {text.slice(at + query.length)}
    </>
  );
}

/**
 * Finishes the word for you. The rest of the best match is written in grey
 * after your cursor, with its icon in front; Tab or the right arrow takes it.
 */
export default function Combobox({
  label = "Country",
  placeholder = "Start typing",
  icon = <Globe className="size-[18px] text-zinc-400" />,
  options = DEMO_COUNTRIES,
  value: controlled,
  defaultValue = null,
  onValueChange,
  name,
  disabled,
  className,
  ...props
}: ComboboxProps) {
  const id = useId();
  const field = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState<ComboboxOption | null>(defaultValue);
  const value = controlled === undefined ? inner : controlled;
  const [text, setText] = useState(value?.label ?? "");
  const [open, setOpen] = useState(false);
  // A value set from outside has to reach the text as well.
  const [known, setKnown] = useState(value?.value);
  if (known !== value?.value) {
    setKnown(value?.value);
    setText(value?.label ?? "");
  }

  const settled = value !== null && text === value.label;
  const query = settled ? "" : text.trimStart().toLowerCase();
  const matches = query
    ? options
        .filter((c) => rank(c, query) < 3)
        .sort((a, b) => rank(a, query) - rank(b, query))
    : options;
  const best = query ? matches[0] : undefined;
  const rest =
    best && starts(best.label, query) ? best.label.slice(query.length) : "";
  const front = best ?? (settled ? value : null);

  const pick = (option: ComboboxOption | null) => {
    setInner(option);
    setText(option?.label ?? "");
    onValueChange?.(option);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const atEnd = input.selectionStart === text.length;
    if (
      best &&
      ((event.key === "Tab" && !event.shiftKey) ||
        (event.key === "ArrowRight" && atEnd && rest))
    ) {
      event.preventDefault();
      pick(best);
      setOpen(false);
    }
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[340px]",
        disabled && "opacity-50",
        className
      )}
    >
      <BaseCombobox.Root
        autoHighlight
        disabled={disabled}
        filteredItems={matches}
        inputValue={text}
        items={options}
        name={name}
        onInputValueChange={(next, details) => {
          if (details.reason === "input-change") {
            setText(next);
            if (next === "" && value) {
              pick(null);
            }
          }
        }}
        onOpenChange={(next) => {
          setOpen(next);
          if (!(next || best)) {
            setText(value?.label ?? "");
          }
        }}
        onValueChange={pick}
        open={open}
        value={value}
      >
        <label
          className="mb-2 block font-medium text-[13px] text-zinc-600 dark:text-zinc-400"
          htmlFor={id}
        >
          {label}
        </label>
        <BaseCombobox.InputGroup
          className="relative flex h-12 items-center rounded-2xl bg-white ring-1 ring-black/[0.12] transition-shadow duration-150 focus-within:ring-2 focus-within:ring-zinc-900 dark:bg-zinc-900 dark:ring-white/[0.14] dark:focus-within:ring-zinc-100"
          ref={field}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 flex w-6 justify-center [perspective:80px]"
          >
            <span
              className="flex starting:opacity-0 transition-[rotate,opacity] duration-200 ease-out starting:[rotate:x_-70deg] motion-reduce:transition-none"
              key={front?.value ?? "none"}
            >
              {front?.icon ?? icon}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-11 left-[50px] flex items-center overflow-hidden whitespace-pre pointer-fine:text-[15px] text-base"
          >
            <span className="invisible">{text}</span>
            <span className="text-zinc-400 dark:text-zinc-500">{rest}</span>
            {rest ? (
              <kbd className="ml-2 pointer-fine:flex hidden h-5 items-center rounded-md bg-zinc-100 px-1.5 font-sans text-[11px] text-zinc-500 dark:bg-white/[0.09] dark:text-zinc-400">
                Tab
              </kbd>
            ) : null}
          </span>
          <BaseCombobox.Input
            autoComplete="off"
            className="h-full w-full rounded-2xl bg-transparent pr-11 pl-[50px] pointer-fine:text-[15px] text-base text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400"
            id={id}
            onBlur={() => {
              // A name typed out in full counts as picked.
              const exact = matches.find(
                (o) => o.label.toLowerCase() === query.trimEnd()
              );
              if (exact) {
                pick(exact);
              } else {
                setText(value?.label ?? "");
              }
            }}
            onFocus={(event) => settled && event.currentTarget.select()}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            spellCheck={false}
          />
          {text && !disabled ? (
            <button
              aria-label="Clear"
              className="absolute right-2 flex size-8 items-center justify-center rounded-full text-zinc-500 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:text-zinc-400 dark:focus-visible:ring-zinc-100 dark:hover:bg-white/10 dark:hover:text-zinc-50"
              onClick={() => {
                pick(null);
                field.current?.querySelector("input")?.focus();
              }}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </BaseCombobox.InputGroup>
        <BaseCombobox.Portal>
          <BaseCombobox.Positioner
            anchor={field}
            className="z-50 outline-none"
            sideOffset={8}
          >
            <BaseCombobox.Popup className="w-(--anchor-width) origin-(--transform-origin) rounded-[20px] bg-white shadow-[0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none ring-1 ring-black/[0.08] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 dark:bg-zinc-900 dark:shadow-[0_16px_40px_-8px_rgb(0_0_0/0.7)] dark:ring-white/[0.12]">
              <BaseCombobox.Empty className="px-4 py-5 text-[14px] text-zinc-500 empty:hidden dark:text-zinc-400">
                Nothing matches “{text}”.
              </BaseCombobox.Empty>
              <BaseCombobox.List className="max-h-[min(252px,var(--available-height))] overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin] data-empty:p-0">
                {(option: ComboboxOption) => {
                  const alias = viaAlias(option, query);
                  return (
                    <BaseCombobox.Item
                      className="flex h-10 cursor-default select-none items-center gap-3 rounded-[14px] px-2.5 text-[14px] text-zinc-800 outline-none data-highlighted:bg-zinc-100 data-highlighted:text-zinc-900 dark:text-zinc-200 dark:data-highlighted:bg-white/[0.08] dark:data-highlighted:text-zinc-50"
                      key={option.value}
                      value={option}
                    >
                      {option.icon}
                      <span className="truncate">
                        <Marked query={query} text={option.label} />
                      </span>
                      {alias ? (
                        <span className="truncate text-zinc-500 dark:text-zinc-400">
                          <Marked query={query} text={alias} />
                        </span>
                      ) : null}
                      <BaseCombobox.ItemIndicator className="ml-auto">
                        <Check
                          aria-hidden="true"
                          className="size-4 text-blue-600 dark:text-blue-400"
                          strokeWidth={2.25}
                        />
                      </BaseCombobox.ItemIndicator>
                    </BaseCombobox.Item>
                  );
                }}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </div>
  );
}

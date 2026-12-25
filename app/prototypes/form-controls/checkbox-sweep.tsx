"use client";

import { Checkbox } from "@base-ui/react/checkbox";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface SweepRow {
  value: string;
  label: string;
  detail?: string;
  /** Added up in the footer. */
  amount: number;
}

interface CheckboxSweepProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  title?: string;
  rows?: SweepRow[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  currency?: string;
  locale?: string;
}

const ROWS: SweepRow[] = [
  { value: "1", label: "Train to Lyon", detail: "Dec 2", amount: 84 },
  { value: "2", label: "Hotel, two nights", detail: "Dec 2", amount: 236.4 },
  { value: "3", label: "Lunch with Acme", detail: "Dec 3", amount: 61.5 },
  { value: "4", label: "Taxi to the station", detail: "Dec 4", amount: 18.2 },
  { value: "5", label: "Notebooks", detail: "Dec 9", amount: 27 },
  { value: "6", label: "Conference ticket", detail: "Dec 11", amount: 190 },
];

/**
 * Press a box and keep going: every row the pointer passes takes the same
 * state, and going back up undoes it. Rows next to each other join up.
 */
export default function CheckboxSweep({
  title = "December expenses",
  rows = ROWS,
  value: controlled,
  defaultValue = ["2", "3"],
  onValueChange,
  currency = "EUR",
  locale = "en-US",
  className,
  ...props
}: CheckboxSweepProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const list = useRef<HTMLFieldSetElement>(null);
  const sweep = useRef<{
    from: number;
    on: boolean;
    before: string[];
    moved: boolean;
  } | null>(null);
  const anchor = useRef(0);

  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const commit = (next: string[]) => {
    setInner(next);
    onValueChange?.(next);
  };
  /** Sets every row from `a` to `b`, on top of what was ticked before. */
  const paint = (a: number, b: number, on: boolean, before: string[]) => {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    commit(
      rows
        .filter((row, i) =>
          i >= lo && i <= hi ? on : before.includes(row.value)
        )
        .map((row) => row.value)
    );
  };

  const rowAt = (y: number) => {
    const box = list.current?.getBoundingClientRect();
    if (!box) {
      return 0;
    }
    const i = Math.floor(((y - box.top) / box.height) * rows.length);
    return Math.min(rows.length - 1, Math.max(0, i));
  };

  const down = (event: PointerEvent<HTMLElement>, i: number) => {
    if (event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const on = !value.includes(rows[i].value);
    const from = event.shiftKey ? anchor.current : i;
    sweep.current = { from, on, before: value, moved: false };
    paint(from, i, on, value);
    anchor.current = i;
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const s = sweep.current;
    if (s) {
      paint(s.from, rowAt(event.clientY), s.on, s.before);
    }
  };
  const up = () => {
    sweep.current = null;
  };
  const cancel = () => {
    if (sweep.current) {
      commit(sweep.current.before);
      sweep.current = null;
    }
  };
  const key = (event: KeyboardEvent<HTMLElement>, i: number) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const to = i + (step ?? 0);
    if (!step || to < 0 || to >= rows.length) {
      return;
    }
    event.preventDefault();
    if (event.shiftKey) {
      paint(i, to, value.includes(rows[i].value), value);
    }
    anchor.current = to;
    list.current
      ?.querySelectorAll<HTMLElement>('[role="checkbox"]')
      [to]?.focus();
  };

  const picked = rows.filter((row) => value.includes(row.value));
  const total = picked.reduce((sum, row) => sum + row.amount, 0);

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[400px] rounded-3xl bg-white p-2 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
        className
      )}
    >
      <p className="px-4 pt-3 pb-2.5 font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50">
        {title}
      </p>
      <fieldset ref={list}>
        <legend className="sr-only">{title}</legend>
        {rows.map((row, i) => {
          const on = value.includes(row.value);
          const above = i > 0 && value.includes(rows[i - 1].value);
          const below =
            i < rows.length - 1 && value.includes(rows[i + 1].value);
          return (
            <div
              className={cn(
                "relative flex h-12 select-none items-center transition-[background-color,border-radius] duration-150 ease-out",
                on
                  ? "bg-violet-100 dark:bg-violet-400/[0.16]"
                  : "rounded-2xl hover:bg-zinc-50 dark:hover:bg-white/[0.03]",
                on && !above && "rounded-t-2xl",
                on && !below && "rounded-b-2xl"
              )}
              key={row.value}
            >
              <Checkbox.Root
                aria-label={`${row.label}, ${money.format(row.amount)}`}
                checked={on}
                className="group/box flex h-full w-[52px] shrink-0 cursor-pointer touch-none items-center justify-center outline-none"
                // The pointer handlers below own the mouse and touch; this
                // only answers the keyboard and assistive tech.
                onCheckedChange={(_, details) => {
                  const native = details.event as MouseEvent;
                  if (!("detail" in native) || native.detail === 0) {
                    anchor.current = i;
                    paint(i, i, !on, value);
                  }
                }}
                onKeyDown={(event) => key(event, i)}
                onLostPointerCapture={up}
                onPointerCancel={cancel}
                onPointerDown={(event) => down(event, i)}
                onPointerMove={move}
                onPointerUp={up}
              >
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-md transition-[background-color,box-shadow] duration-100 group-focus-visible/box:ring-2 group-focus-visible/box:ring-violet-600 group-focus-visible/box:ring-offset-2 dark:group-focus-visible/box:ring-violet-400 dark:group-focus-visible/box:ring-offset-zinc-900",
                    on
                      ? "bg-violet-600 dark:bg-violet-500"
                      : "bg-white shadow-[inset_0_0_0_1.5px_var(--color-zinc-400)] group-hover/box:shadow-[inset_0_0_0_1.5px_var(--color-zinc-600)] dark:bg-transparent dark:shadow-[inset_0_0_0_1.5px_var(--color-zinc-500)]"
                  )}
                >
                  <svg
                    aria-hidden="true"
                    className={cn(
                      "size-5 text-white transition-[opacity,scale] duration-150 ease-out",
                      on ? "scale-100 opacity-100" : "scale-75 opacity-0"
                    )}
                    fill="none"
                    viewBox="0 0 20 20"
                  >
                    <path
                      d="M5.6 10.4 8.8 13.5 14.6 7"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.1"
                    />
                  </svg>
                </span>
              </Checkbox.Root>
              <span className="min-w-0 flex-1 truncate text-[14.5px] text-zinc-900 dark:text-zinc-100">
                {row.label}
              </span>
              {row.detail ? (
                <span className="w-14 text-[13px] text-zinc-600 dark:text-zinc-400">
                  {row.detail}
                </span>
              ) : null}
              <span className="w-[76px] pr-4 text-right text-[14px] text-zinc-900 tabular-nums dark:text-zinc-100">
                {money.format(row.amount)}
              </span>
            </div>
          );
        })}
      </fieldset>
      <div className="flex items-center justify-between py-2 pr-2 pl-4">
        <p
          aria-live="polite"
          className="text-[14px] text-zinc-600 tabular-nums dark:text-zinc-400"
        >
          {picked.length
            ? `${picked.length} selected, ${money.format(total)}`
            : "Press a box and drag down"}
        </p>
        <button
          className="h-9 rounded-full bg-zinc-900 px-4 font-medium text-[14px] text-white outline-none transition-[background-color,opacity] duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2 disabled:opacity-30 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          disabled={picked.length === 0}
          type="button"
        >
          Submit
        </button>
      </div>
    </div>
  );
}

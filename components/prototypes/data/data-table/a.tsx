"use client";

import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  ChevronDown,
  Laptop,
  type LucideIcon,
  Plane,
  UtensilsCrossed,
} from "lucide-react";
import { animate } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const ROW = 52;
const HEAD = 48;

/** A Notionists portrait by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

export interface Expense {
  id: string;
  merchant: string;
  note?: string;
  category: string;
  person: string;
  /** YYYY-MM-DD */
  date: string;
  amount: number;
}

export type ExpenseGroup = "none" | "category" | "person" | "month";

export interface DataTableProps
  extends Omit<ComponentProps<"div">, "children"> {
  title?: string;
  rows?: Expense[];
  defaultGroup?: ExpenseGroup;
  /** ISO code, such as "EUR". */
  currency?: string;
  locale?: string;
}

const CATEGORY: Record<
  string,
  { icon: LucideIcon; tile: string; bar: string }
> = {
  Travel: {
    icon: Plane,
    tile: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    bar: "bg-sky-500",
  },
  Meals: {
    icon: UtensilsCrossed,
    tile: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
    bar: "bg-orange-500",
  },
  Software: {
    icon: Laptop,
    tile: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    bar: "bg-emerald-500",
  },
  Lodging: {
    icon: BedDouble,
    tile: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
    bar: "bg-fuchsia-500",
  },
};

// Bars for groups that have no colour of their own.
const BARS = [
  "bg-teal-500",
  "bg-rose-400",
  "bg-violet-400",
  "bg-lime-500",
  "bg-sky-400",
];

const DEMO: Expense[] = [
  {
    id: "e1",
    merchant: "Korean Air",
    note: "ICN to CDG",
    category: "Travel",
    person: "Maya Chen",
    date: "2026-12-18",
    amount: 1240,
  },
  {
    id: "e2",
    merchant: "Hotel Lutetia",
    note: "2 nights",
    category: "Lodging",
    person: "Maya Chen",
    date: "2026-12-17",
    amount: 864.5,
  },
  {
    id: "e3",
    merchant: "Bistrot Paul Bert",
    note: "Client dinner, 4 people",
    category: "Meals",
    person: "Jonas Reiter",
    date: "2026-12-16",
    amount: 212.8,
  },
  {
    id: "e4",
    merchant: "Figma",
    note: "12 seats",
    category: "Software",
    person: "Ines Okafor",
    date: "2026-12-12",
    amount: 540,
  },
  {
    id: "e5",
    merchant: "SNCF",
    note: "Paris to Lyon",
    category: "Travel",
    person: "Jonas Reiter",
    date: "2026-12-09",
    amount: 98.4,
  },
  {
    id: "e6",
    merchant: "Linear",
    note: "Yearly plan",
    category: "Software",
    person: "Ines Okafor",
    date: "2026-12-02",
    amount: 960,
  },
  {
    id: "e7",
    merchant: "Mokonuts",
    note: "Team lunch",
    category: "Meals",
    person: "Maya Chen",
    date: "2026-11-27",
    amount: 148,
  },
  {
    id: "e8",
    merchant: "The Hoxton",
    note: "3 nights",
    category: "Lodging",
    person: "Theo Laurent",
    date: "2026-11-20",
    amount: 702,
  },
  {
    id: "e9",
    merchant: "Eurostar",
    note: "London, return",
    category: "Travel",
    person: "Theo Laurent",
    date: "2026-11-19",
    amount: 286,
  },
  {
    id: "e10",
    merchant: "Dishoom",
    note: "Hiring dinner",
    category: "Meals",
    person: "Theo Laurent",
    date: "2026-11-19",
    amount: 174.2,
  },
  {
    id: "e11",
    merchant: "Vercel",
    note: "November usage",
    category: "Software",
    person: "Jonas Reiter",
    date: "2026-11-04",
    amount: 318.75,
  },
  {
    id: "e12",
    merchant: "Grab",
    note: "Airport ride",
    category: "Travel",
    person: "Ines Okafor",
    date: "2026-11-03",
    amount: 36.6,
  },
];

const GROUPS: { id: ExpenseGroup; label: string }[] = [
  { id: "none", label: "None" },
  { id: "category", label: "Category" },
  { id: "person", label: "Person" },
  { id: "month", label: "Month" },
];

const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const month = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const keyOf = (row: Expense, by: ExpenseGroup) => {
  if (by === "none") {
    return "All";
  }
  return by === "month" ? month(row.date) : row[by];
};

/** Counts from the last value to the next one. */
function Money({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(value);
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: 0.45,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (v) => {
        from.current = v;
        if (ref.current) {
          ref.current.textContent = format(v);
        }
      },
    });
    return () => controls.stop();
  }, [value, format]);
  return <span ref={ref}>{format(value)}</span>;
}

type SortKey = "date" | "amount" | "merchant";

export default function DataTable({
  title = "Team expenses",
  rows = DEMO,
  defaultGroup = "category",
  currency = "EUR",
  locale = "en-US",
  className,
  ...props
}: DataTableProps) {
  const [by, setBy] = useState<ExpenseGroup>(defaultGroup);
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<{ key: SortKey; up: boolean }>({
    key: "date",
    up: false,
  });
  const [lit, setLit] = useState<string | null>(null);

  const format = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "currency", currency });
    return (n: number) => f.format(n);
  }, [locale, currency]);

  const total = rows.reduce((s, r) => s + r.amount, 0);

  const { groups, height, place } = useMemo(() => {
    const map = new Map<string, Expense[]>();
    const latest = [...rows].sort((a, b) => b.date.localeCompare(a.date));
    for (const row of latest) {
      const key = keyOf(row, by);
      map.set(key, [...(map.get(key) ?? []), row]);
    }
    const compare = (a: Expense, b: Expense) => {
      const d =
        sort.key === "amount"
          ? a.amount - b.amount
          : a[sort.key].localeCompare(b[sort.key]);
      return sort.up ? d : -d;
    };
    const list = [...map].map(([key, items]) => ({
      key,
      items: [...items].sort(compare),
      sum: items.reduce((s, r) => s + r.amount, 0),
    }));
    // Months stay in order; other groups go biggest first.
    if (by !== "month") {
      list.sort((a, b) => b.sum - a.sum);
    }
    let y = 0;
    const rowAt = new Map<
      string,
      { y: number; hidden: boolean; depth: number }
    >();
    const placed = list.map((g) => {
      const top = y;
      const closed = by !== "none" && folded.has(g.key);
      if (by !== "none") {
        y += HEAD;
      }
      g.items.forEach((r, i) => {
        rowAt.set(r.id, { y: closed ? top : y, hidden: closed, depth: i });
        if (!closed) {
          y += ROW;
        }
      });
      return { ...g, top, closed };
    });
    return { groups: placed, height: y, place: rowAt };
  }, [rows, by, folded, sort]);

  const barOf = (key: string, i: number) =>
    CATEGORY[key]?.bar ?? BARS[i % BARS.length];

  const sortBy = (key: SortKey) =>
    setSort((s) =>
      s.key === key ? { key, up: !s.up } : { key, up: key === "merchant" }
    );

  const head = (key: SortKey, label: string, extra?: string) => {
    const on = sort.key === key;
    const Arrow = sort.up ? ArrowUp : ArrowDown;
    return (
      // biome-ignore lint/a11y/useFocusableInteractive: the button inside takes focus
      // biome-ignore lint/a11y/useSemanticElements: rows are placed by hand, so this can't be a table
      <div
        aria-sort={on ? (sort.up ? "ascending" : "descending") : "none"}
        className={extra}
        role="columnheader"
      >
        <button
          className={cn(
            "-mx-2 inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 outline-none transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:text-zinc-100",
            on && "text-zinc-900 dark:text-zinc-100"
          )}
          onClick={() => sortBy(key)}
          type="button"
        >
          {label}
          <Arrow aria-hidden className={cn("size-3.5", !on && "opacity-0")} />
        </button>
      </div>
    );
  };

  const cols =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 @xl:grid-cols-[minmax(0,1fr)_132px_72px_104px] @xl:px-5";

  return (
    <div
      className={cn(
        "@container w-full overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 @xl:px-5 px-4 pt-5">
        <div>
          <h3 className="text-sm text-zinc-500 dark:text-zinc-400">{title}</h3>
          <p className="mt-0.5 font-semibold text-3xl tabular-nums tracking-tight">
            <Money format={format} value={total} />
          </p>
        </div>
        <fieldset className="flex items-center gap-1 rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
          <legend className="sr-only">Group rows by</legend>
          {GROUPS.map((g) => (
            <label className="relative cursor-pointer" key={g.id}>
              <input
                checked={by === g.id}
                className="peer sr-only"
                name="data-table-group"
                onChange={() => {
                  setBy(g.id);
                  setFolded(new Set());
                }}
                type="radio"
              />
              <span className="flex h-8 items-center rounded-full px-3 text-sm text-zinc-600 transition-colors duration-150 hover:text-zinc-900 peer-checked:bg-white peer-checked:text-zinc-900 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-400 dark:text-zinc-400 dark:peer-checked:bg-zinc-600 dark:peer-checked:text-white dark:hover:text-zinc-100">
                {g.label}
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      {/* Who spent what: one stretch per group. */}
      <div aria-hidden className="mt-5 flex h-2.5 gap-0.5 @xl:px-5 px-4">
        {groups.map((g, i) => (
          <div
            className={cn(
              "min-w-1 rounded-[3px] transition-[flex-grow,opacity] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] first:rounded-l-full last:rounded-r-full motion-reduce:transition-none",
              by === "none" ? "bg-zinc-900 dark:bg-zinc-200" : barOf(g.key, i),
              lit && lit !== g.key && "opacity-25"
            )}
            // The slot is the key, so a stretch grows into its next size.
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            key={i}
            onPointerEnter={() => setLit(g.key)}
            onPointerLeave={() => setLit(null)}
            style={{ flexGrow: g.sum / total, flexBasis: 0 }}
          />
        ))}
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: rows are placed by hand so they can travel */}
      <div aria-label={title} className="mt-4" role="table">
        <div role="rowgroup">
          <div
            className={cn(
              cols,
              "h-10 border-zinc-100 border-b text-[13px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400"
            )}
            role="row"
          >
            {head("merchant", "Merchant")}
            <div className="@xl:block hidden" role="columnheader">
              Person
            </div>
            {head("date", "Date", "hidden @xl:block")}
            {head("amount", "Amount", "text-right")}
          </div>
        </div>
        <div
          className="relative overflow-hidden transition-[height] duration-400 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          role="rowgroup"
          style={{ height }}
        >
          {rows.map((r) => {
            const at = place.get(r.id);
            const cat = CATEGORY[r.category];
            const Icon = cat?.icon ?? Laptop;
            const dim = lit !== null && keyOf(r, by) !== lit;
            return (
              <div
                aria-hidden={at?.hidden || undefined}
                className={cn(
                  cols,
                  "absolute inset-x-0 top-0 transition-[translate,opacity,background-color] duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-zinc-50 motion-reduce:duration-0 dark:hover:bg-zinc-800/50",
                  at?.hidden && "pointer-events-none",
                  dim && "opacity-30!"
                )}
                key={r.id}
                role="row"
                style={{
                  height: ROW,
                  translate: `0 ${at?.y ?? 0}px`,
                  opacity: at?.hidden ? 0 : 1,
                  transitionDelay: `${Math.min(at?.depth ?? 0, 6) * 14}ms`,
                }}
              >
                <div className="flex min-w-0 items-center gap-3" role="cell">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-[10px]",
                      cat?.tile ?? "bg-zinc-100 dark:bg-zinc-800"
                    )}
                  >
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-sm">
                      {r.merchant}
                    </span>
                    <span className="block truncate text-[13px] text-zinc-500 dark:text-zinc-400">
                      {r.note}
                      <span className="@xl:hidden"> · {day(r.date)}</span>
                    </span>
                  </span>
                </div>
                <div
                  className="@xl:flex hidden min-w-0 items-center gap-2 text-sm"
                  role="cell"
                >
                  <span
                    aria-hidden
                    className="size-6 shrink-0 rounded-full bg-cover bg-zinc-200 outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
                    style={{ backgroundImage: face(r.person) }}
                  />
                  <span className="truncate">{r.person.split(" ")[0]}</span>
                </div>
                <div
                  className="@xl:block hidden text-sm text-zinc-500 tabular-nums dark:text-zinc-400"
                  role="cell"
                >
                  {day(r.date)}
                </div>
                <div
                  className="text-right font-medium text-sm tabular-nums"
                  role="cell"
                >
                  {format(r.amount)}
                </div>
              </div>
            );
          })}
          {by !== "none" &&
            groups.map((g, i) => (
              <div
                className="absolute inset-x-0 top-0 bg-white starting:opacity-0 transition-[translate,opacity] duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:duration-0 dark:bg-zinc-900"
                key={`${by}-${g.key}`}
                role="row"
                style={{ height: HEAD, translate: `0 ${g.top}px` }}
              >
                <div className="h-full" role="cell">
                  <button
                    aria-expanded={!g.closed}
                    className="flex h-full w-full cursor-pointer items-center gap-2.5 bg-zinc-50 @xl:px-5 px-4 text-left text-sm outline-none transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset dark:bg-zinc-800/60 dark:hover:bg-zinc-800"
                    onClick={() =>
                      setFolded((s) => {
                        const next = new Set(s);
                        if (!next.delete(g.key)) {
                          next.add(g.key);
                        }
                        return next;
                      })
                    }
                    onPointerEnter={() => setLit(null)}
                    type="button"
                  >
                    <ChevronDown
                      aria-hidden
                      className={cn(
                        "size-4 text-zinc-400 transition-transform duration-200",
                        g.closed && "-rotate-90"
                      )}
                    />
                    <span
                      aria-hidden
                      className={cn("size-2 rounded-[3px]", barOf(g.key, i))}
                    />
                    <span className="font-medium">{g.key}</span>
                    <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
                      {g.items.length}
                    </span>
                    <span className="ml-auto text-zinc-500 tabular-nums dark:text-zinc-400">
                      {Math.round((g.sum / total) * 100)}%
                    </span>
                    <span className="min-w-20 text-right font-semibold tabular-nums">
                      {format(g.sum)}
                    </span>
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

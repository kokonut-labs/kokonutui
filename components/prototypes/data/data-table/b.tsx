"use client";

import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const BINS = 22;
const ROW = 48;
/** Rows drawn above and below the ones in view. */
const OVERSCAN = 6;
const VIEW = 8;

type Value = string | number;
export type DataRow = { id: string } & Record<string, Value>;

export interface DataColumn {
  key: string;
  label: string;
  /** Text gets a search box, numbers and dates a histogram, categories a bar. */
  type: "text" | "number" | "date" | "category";
  /** Colour classes per category value, such as `bg-emerald-500`. */
  colors?: Record<string, string>;
  format?: (value: Value) => string;
  render?: (row: DataRow) => ReactNode;
  /** Column width in px. */
  width: number;
}

export interface DataTableProps
  extends Omit<ComponentProps<"div">, "children"> {
  columns?: DataColumn[];
  rows?: DataRow[];
  /** What one row is, for the count: `["order", "orders"]`. */
  noun?: [one: string, many: string];
  /** A number column to add up in the footer. */
  sumKey?: string;
}

const STATUS: Record<string, string> = {
  Delivered: "bg-emerald-500",
  Shipped: "bg-sky-500",
  Packing: "bg-orange-400",
  Refunded: "bg-rose-500",
};

const money = (v: Value) => `$${Math.round(Number(v)).toLocaleString("en-US")}`;
const shortDay = (v: Value) =>
  new Date(Number(v)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const DEMO_COLUMNS: DataColumn[] = [
  { key: "customer", label: "Customer", type: "text", width: 200 },
  {
    key: "status",
    label: "Status",
    type: "category",
    colors: STATUS,
    width: 160,
  },
  { key: "date", label: "Placed", type: "date", format: shortDay, width: 180 },
  { key: "total", label: "Total", type: "number", format: money, width: 180 },
];

const FIRST = [
  "Ava",
  "Noah",
  "Minji",
  "Lucas",
  "Ines",
  "Theo",
  "Sara",
  "Hugo",
  "Yuna",
  "Omar",
  "Clara",
  "Leo",
  "Nina",
  "Jae",
  "Lina",
  "Marc",
];
const LAST = [
  "Moreau",
  "Park",
  "Silva",
  "Klein",
  "Rossi",
  "Okafor",
  "Tanaka",
  "Dubois",
  "Novak",
  "Haddad",
  "Berg",
  "Costa",
  "Weber",
  "Lee",
];

// Seeded, so server and browser draw the same orders.
const DEMO_ROWS: DataRow[] = (() => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  const end = Date.UTC(2026, 11, 24);
  return Array.from({ length: 240 }, (_, i) => {
    // Orders pile up toward the holidays.
    const ago = Math.floor(84 * random() ** 1.7);
    const status =
      ago < 4 && random() < 0.55
        ? "Packing"
        : ago < 11
          ? random() < 0.75
            ? "Shipped"
            : "Delivered"
          : random() < 0.08
            ? "Refunded"
            : "Delivered";
    const total =
      18 + (random() * random() * 420 + (random() < 0.12 ? 160 : 0));
    return {
      id: `#${4310 - i}`,
      customer: `${FIRST[Math.floor(random() * FIRST.length)]} ${LAST[Math.floor(random() * LAST.length)]}`,
      status,
      date: end - ago * 86_400_000,
      total: Math.round(total),
    };
  });
})();

type Range = [lo: number, hi: number];
interface Filters {
  text: Record<string, string>;
  range: Record<string, Range>;
  pick: Record<string, string[]>;
}
const NONE: Filters = { text: {}, range: {}, pick: {} };

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";

/** A column of numbers as bars. Drag across it to keep a range. */
function Histogram({
  label,
  all,
  kept,
  range,
  edge,
  onChange,
}: {
  label: string;
  /** Rows per bin before and after the other columns' filters. */
  all: number[];
  kept: number[];
  range?: Range;
  /** The text for a bin edge, 0 to BINS. */
  edge: (at: number) => string;
  onChange: (next?: Range) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    mode: "new" | "lo" | "hi" | "move";
    from: number;
    start: Range;
  } | null>(null);
  const top = Math.max(...all, 1);
  const [lo, hi] = range ?? [0, BINS];

  const at = (e: PointerEvent) => {
    const box = ref.current?.getBoundingClientRect();
    return box
      ? clamp(((e.clientX - box.left) / box.width) * BINS, 0, BINS)
      : 0;
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const x = at(e);
    const mode = range
      ? Math.abs(x - lo) < 1
        ? "lo"
        : Math.abs(x - hi) < 1
          ? "hi"
          : x > lo && x < hi
            ? "move"
            : "new"
      : "new";
    drag.current = { mode, from: x, start: [lo, hi] };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      return;
    }
    const x = at(e);
    if (d.mode === "new") {
      if (Math.abs(x - d.from) > 0.4) {
        onChange([
          Math.floor(Math.min(x, d.from)),
          Math.ceil(Math.max(x, d.from)),
        ]);
      }
    } else if (d.mode === "move") {
      const by = clamp(Math.round(x - d.from), -d.start[0], BINS - d.start[1]);
      onChange([d.start[0] + by, d.start[1] + by]);
    } else {
      // Past the other handle the range flips instead of stopping.
      const fixed = d.mode === "lo" ? d.start[1] : d.start[0];
      const next = Math.round(x);
      if (next !== fixed) {
        onChange([Math.min(next, fixed), Math.max(next, fixed)]);
      }
    }
  };

  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    // A plain click clears the range, or picks the one bar under it.
    if (d && Math.abs(at(e) - d.from) <= 0.4) {
      onChange(
        range
          ? undefined
          : [
              Math.floor(clamp(d.from, 0, BINS - 1)),
              Math.floor(clamp(d.from, 0, BINS - 1)) + 1,
            ]
      );
    }
  };

  const key = (which: "lo" | "hi") => (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[
      e.key
    ];
    if (e.key === "Escape") {
      onChange();
    } else if (step) {
      e.preventDefault();
      const next: Range =
        which === "lo"
          ? [clamp(lo + step, 0, hi - 1), hi]
          : [lo, clamp(hi + step, lo + 1, BINS)];
      onChange(next[0] === 0 && next[1] === BINS ? undefined : next);
    }
  };

  return (
    <div
      aria-label={`${label} range`}
      className="group/hist relative h-9 cursor-crosshair touch-pan-y select-none"
      onPointerCancel={() => {
        drag.current = null;
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      ref={ref}
      role="group"
    >
      <div aria-hidden className="absolute inset-0 flex items-end gap-px">
        {all.map((n, i) => {
          const inside = i >= lo && i < hi;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a bin is its position
            <div className="relative h-full flex-1" key={i}>
              <div
                className="absolute inset-x-0 bottom-0 h-full origin-bottom rounded-t-[1.5px] bg-zinc-200 dark:bg-zinc-700/70"
                style={{ scale: `1 ${n ? Math.max(n / top, 0.05) : 0}` }}
              />
              <div
                className={cn(
                  "absolute inset-x-0 bottom-0 h-full origin-bottom rounded-t-[1.5px] transition-[scale,background-color] duration-250 ease-out motion-reduce:transition-none",
                  inside ? "bg-orange-500" : "bg-zinc-300 dark:bg-zinc-600"
                )}
                style={{
                  scale: `1 ${kept[i] ? Math.max(kept[i] / top, 0.05) : 0}`,
                }}
              />
            </div>
          );
        })}
      </div>
      {range ? (
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-y-0.5 rounded-[5px] bg-orange-500/10 ring-1 ring-orange-500/50 dark:bg-orange-400/15"
          style={{
            left: `${(lo / BINS) * 100}%`,
            right: `${100 - (hi / BINS) * 100}%`,
          }}
        />
      ) : null}
      {(["lo", "hi"] as const).map((which) => (
        <div
          aria-label={which === "lo" ? `${label} from` : `${label} to`}
          aria-valuemax={BINS}
          aria-valuemin={0}
          aria-valuenow={which === "lo" ? lo : hi}
          aria-valuetext={edge(which === "lo" ? lo : hi)}
          className={cn(
            "absolute -inset-y-0.5 w-3 -translate-x-1/2 cursor-ew-resize rounded-full",
            FOCUS
          )}
          key={which}
          onKeyDown={key(which)}
          role="slider"
          style={{ left: `${((which === "lo" ? lo : hi) / BINS) * 100}%` }}
          tabIndex={0}
        >
          <span
            className={cn(
              "absolute inset-y-1.5 left-1/2 w-1 -translate-x-1/2 rounded-full bg-orange-600 transition-opacity duration-150 dark:bg-orange-400",
              range ? "opacity-100" : "opacity-0 group-hover/hist:opacity-0"
            )}
          />
        </div>
      ))}
    </div>
  );
}

export default function DataTable({
  columns = DEMO_COLUMNS,
  rows = DEMO_ROWS,
  noun = ["order", "orders"],
  sumKey = "total",
  className,
  ...props
}: DataTableProps) {
  const [filters, setFilters] = useState<Filters>(NONE);
  const [sort, setSort] = useState<{ key: string; up: boolean }>({
    key: "date",
    up: false,
  });
  const [scroll, setScroll] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  // Where each number column starts and how wide its bins are.
  const scales = useMemo(() => {
    const out: Record<string, { min: number; step: number }> = {};
    for (const c of columns) {
      if (c.type === "number" || c.type === "date") {
        const values = rows.map((r) => Number(r[c.key]));
        const min = Math.min(...values);
        const max = Math.max(...values);
        out[c.key] = { min, step: (max - min || 1) / BINS };
      }
    }
    return out;
  }, [columns, rows]);

  const { shown, stats } = useMemo(() => {
    const binOf = (key: string, v: Value) =>
      clamp(
        Math.floor((Number(v) - scales[key].min) / scales[key].step),
        0,
        BINS - 1
      );
    const passes = (row: DataRow, c: DataColumn) => {
      if (c.type === "text") {
        const q = filters.text[c.key]?.trim().toLowerCase();
        return !q || String(row[c.key]).toLowerCase().includes(q);
      }
      if (c.type === "category") {
        const picked = filters.pick[c.key];
        return !picked?.length || picked.includes(String(row[c.key]));
      }
      const range = filters.range[c.key];
      const bin = range ? binOf(c.key, row[c.key]) : 0;
      return !range || (bin >= range[0] && bin < range[1]);
    };

    const counts: Record<
      string,
      { all: number[]; kept: number[]; cats: Map<string, number> }
    > = {};
    for (const c of columns) {
      counts[c.key] = {
        all: new Array(BINS).fill(0),
        kept: new Array(BINS).fill(0),
        cats: new Map(Object.keys(c.colors ?? {}).map((k) => [k, 0])),
      };
    }
    const list: DataRow[] = [];
    for (const row of rows) {
      const fails = columns.filter((c) => !passes(row, c));
      if (fails.length === 0) {
        list.push(row);
      }
      for (const c of columns) {
        // A column's own chart ignores its own filter, so the rest of it stays
        // there to widen the range into.
        const others =
          fails.length === 0 || (fails.length === 1 && fails[0] === c);
        const s = counts[c.key];
        if (c.type === "category") {
          const v = String(row[c.key]);
          s.cats.set(v, (s.cats.get(v) ?? 0) + (others ? 1 : 0));
        } else if (c.type !== "text") {
          const bin = binOf(c.key, row[c.key]);
          s.all[bin]++;
          if (others) {
            s.kept[bin]++;
          }
        }
      }
    }
    list.sort((a, b) => {
      const [x, y] = [a[sort.key], b[sort.key]];
      const d =
        typeof x === "number"
          ? x - Number(y)
          : String(x).localeCompare(String(y));
      return sort.up ? d : -d;
    });
    return { shown: list, stats: counts };
  }, [columns, rows, filters, scales, sort]);

  const set = (part: keyof Filters, key: string, value: unknown) => {
    setFilters((f) => {
      const next = { ...f[part] } as Record<string, unknown>;
      if (value === undefined || value === "") {
        delete next[key];
      } else {
        next[key] = value;
      }
      return { ...f, [part]: next };
    });
    scroller.current?.scrollTo({ top: 0 });
  };

  const active =
    Object.keys(filters.text).length +
      Object.keys(filters.range).length +
      Object.values(filters.pick).filter((p) => p.length).length >
    0;

  const first = Math.max(0, Math.floor(scroll / ROW) - OVERSCAN);
  const last = Math.min(shown.length, first + VIEW + OVERSCAN * 2);
  const sum = shown.reduce((s, r) => s + Number(r[sumKey] ?? 0), 0);
  const sumColumn = columns.find((c) => c.key === sumKey);

  const header = (c: DataColumn) => {
    const s = stats[c.key];
    if (c.type === "text") {
      return (
        <label className="flex h-9 items-center gap-2 rounded-[10px] bg-zinc-100 px-2.5 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-zinc-900/30 dark:bg-zinc-800 dark:focus-within:ring-white/40">
          <Search
            aria-hidden
            className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400"
          />
          <input
            aria-label={`Search ${c.label.toLowerCase()}`}
            className="w-full min-w-0 bg-transparent font-normal pointer-coarse:text-base text-sm text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-400"
            onChange={(e) => set("text", c.key, e.target.value)}
            placeholder="Search"
            value={filters.text[c.key] ?? ""}
          />
        </label>
      );
    }
    if (c.type === "category") {
      const picked = filters.pick[c.key] ?? [];
      return (
        <fieldset
          aria-label={`Filter by ${c.label.toLowerCase()}`}
          className="flex h-9 items-stretch gap-0.5"
        >
          {[...s.cats].map(([value, n]) => {
            const on = picked.includes(value);
            return (
              <button
                aria-label={`${value}, ${n}`}
                aria-pressed={on}
                className={cn(
                  "min-w-2.5 cursor-pointer rounded-[4px] transition-[flex-grow,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] first:rounded-l-[10px] last:rounded-r-[10px] hover:opacity-80 motion-reduce:transition-none",
                  FOCUS,
                  c.colors?.[value] ?? "bg-zinc-400",
                  picked.length > 0 && !on && "opacity-25"
                )}
                key={value}
                onClick={() =>
                  set(
                    "pick",
                    c.key,
                    on ? picked.filter((p) => p !== value) : [...picked, value]
                  )
                }
                style={{ flexGrow: n, flexBasis: 0 }}
                title={`${value}: ${n}`}
                type="button"
              />
            );
          })}
        </fieldset>
      );
    }
    const scale = scales[c.key];
    return (
      <Histogram
        all={s.all}
        edge={(i) => (c.format ?? String)(scale.min + i * scale.step)}
        kept={s.kept}
        label={c.label}
        onChange={(r) => set("range", c.key, r)}
        range={filters.range[c.key]}
      />
    );
  };

  /** What the column is showing, next to its name. */
  const readout = (c: DataColumn) => {
    const range = filters.range[c.key];
    const scale = scales[c.key];
    if (range && scale) {
      const f = c.format ?? String;
      return `${f(scale.min + range[0] * scale.step)} – ${f(scale.min + range[1] * scale.step)}`;
    }
    const picked = filters.pick[c.key];
    return picked?.length
      ? picked.length === 1
        ? picked[0]
        : `${picked.length} picked`
      : null;
  };

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      {...props}
    >
      <div
        className="overflow-auto overscroll-x-contain [scrollbar-width:thin]"
        onScroll={(e) => setScroll(e.currentTarget.scrollTop)}
        ref={scroller}
        style={{ height: VIEW * ROW + 100 }}
      >
        <table
          aria-rowcount={shown.length + 1}
          className="table w-full max-w-none table-fixed border-separate border-spacing-0 text-left text-sm"
          style={{ minWidth: columns.reduce((s, c) => s + c.width, 0) }}
        >
          <colgroup>
            {columns.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map((c) => {
                const on = sort.key === c.key;
                const Arrow = sort.up ? ArrowUp : ArrowDown;
                const value = readout(c);
                return (
                  <th
                    aria-sort={
                      on ? (sort.up ? "ascending" : "descending") : "none"
                    }
                    className="sticky top-0 z-10 h-25 border-zinc-200 border-b bg-white px-3 pt-3 pb-3.5 align-top font-normal first:pl-5 last:pr-5 dark:border-zinc-800 dark:bg-zinc-900"
                    key={c.key}
                    scope="col"
                  >
                    <div className="mb-2 flex h-7 items-center justify-between gap-2">
                      <button
                        className={cn(
                          "-ml-1.5 inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 font-medium text-[13px] text-zinc-600 transition-colors duration-150 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white",
                          FOCUS,
                          on && "text-zinc-900 dark:text-white"
                        )}
                        onClick={() =>
                          setSort((s) => ({
                            key: c.key,
                            up: s.key === c.key ? !s.up : c.type === "text",
                          }))
                        }
                        type="button"
                      >
                        {c.label}
                        <Arrow
                          aria-hidden
                          className={cn("size-3.5", !on && "opacity-0")}
                        />
                      </button>
                      {value ? (
                        <span className="truncate text-orange-700 text-xs tabular-nums dark:text-orange-300">
                          {value}
                        </span>
                      ) : null}
                    </div>
                    {header(c)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {first > 0 ? (
              <tr aria-hidden>
                <td
                  colSpan={columns.length}
                  style={{ height: first * ROW, padding: 0 }}
                />
              </tr>
            ) : null}
            {shown.slice(first, last).map((row, i) => (
              <tr
                aria-rowindex={first + i + 2}
                className="group/row"
                key={row.id}
                style={{ height: ROW }}
              >
                {columns.map((c) => {
                  const text = c.format
                    ? c.format(row[c.key])
                    : String(row[c.key]);
                  return (
                    <td
                      className="border-zinc-100 border-b px-3 first:pl-5 last:pr-5 group-hover/row:bg-zinc-50 dark:border-zinc-800/70 dark:group-hover/row:bg-zinc-800/40"
                      key={c.key}
                    >
                      {c.render?.(row) ??
                        (c.type === "category" ? (
                          <span className="flex items-center gap-2">
                            <span
                              aria-hidden
                              className={cn(
                                "size-2 rounded-[3px]",
                                c.colors?.[text] ?? "bg-zinc-400"
                              )}
                            />
                            {text}
                          </span>
                        ) : c.type === "text" ? (
                          <span className="flex items-baseline gap-2">
                            <span className="truncate font-medium">{text}</span>
                            <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                              {row.id}
                            </span>
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "tabular-nums",
                              c.type === "date" &&
                                "text-zinc-600 dark:text-zinc-400",
                              c.type === "number" && "font-medium"
                            )}
                          >
                            {text}
                          </span>
                        ))}
                    </td>
                  );
                })}
              </tr>
            ))}
            {last < shown.length ? (
              <tr aria-hidden>
                <td
                  colSpan={columns.length}
                  style={{ height: (shown.length - last) * ROW, padding: 0 }}
                />
              </tr>
            ) : null}
            {shown.length === 0 ? (
              <tr>
                <td
                  className="h-60 text-center text-zinc-500 dark:text-zinc-400"
                  colSpan={columns.length}
                >
                  No {noun[1]} match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <div className="flex h-14 items-center justify-between gap-4 border-zinc-200 border-t px-5 text-sm dark:border-zinc-800">
        <p
          aria-live="polite"
          className="text-zinc-500 tabular-nums dark:text-zinc-400"
        >
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {shown.length}
          </span>
          {active ? ` of ${rows.length}` : ""}{" "}
          {rows.length === 1 ? noun[0] : noun[1]}
          {sumColumn ? (
            <>
              {" · "}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {(sumColumn.format ?? String)(sum)}
              </span>
            </>
          ) : null}
        </p>
        <button
          className={cn(
            "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-zinc-100 pr-3 pl-2.5 text-[13px] transition-[opacity,background-color,visibility] duration-150 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700",
            FOCUS,
            !active && "invisible opacity-0"
          )}
          onClick={() => setFilters(NONE)}
          type="button"
        >
          <X aria-hidden className="size-3.5" />
          Clear filters
        </button>
      </div>
    </div>
  );
}

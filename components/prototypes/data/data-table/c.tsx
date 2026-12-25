"use client";

import {
  type ClipboardEvent,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const ROW = 40;
const HEAD = 40;
const GUTTER = 44;

type Cell = string | number;

export interface SheetColumn {
  key: string;
  label: string;
  type: "text" | "number" | "currency";
  width: number;
  /** Works the value out from the row. The column can't be edited. */
  formula?: (row: Record<string, Cell>) => number;
}

export interface DataTableProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  title?: string;
  columns?: SheetColumn[];
  defaultRows?: Record<string, Cell>[];
  onRowsChange?: (rows: Record<string, Cell>[]) => void;
  currency?: string;
  locale?: string;
}

const DEMO_COLUMNS: SheetColumn[] = [
  { key: "item", label: "Item", type: "text", width: 160 },
  { key: "stock", label: "In stock", type: "number", width: 84 },
  { key: "order", label: "To order", type: "number", width: 96 },
  { key: "cost", label: "Unit cost", type: "currency", width: 112 },
  {
    key: "due",
    label: "Order total",
    type: "currency",
    width: 128,
    formula: (r) => Number(r.order) * Number(r.cost),
  },
  { key: "from", label: "Supplier", type: "text", width: 148 },
];

const DEMO_ROWS: Record<string, Cell>[] = [
  { item: "Pour-over kettle", stock: 14, order: 20, cost: 38, from: "Hario" },
  { item: "Ceramic dripper", stock: 42, order: 20, cost: 9.5, from: "Origami" },
  {
    item: "Paper filters, 100",
    stock: 6,
    order: 120,
    cost: 3.2,
    from: "Cafec",
  },
  { item: "Burr grinder", stock: 3, order: 12, cost: 74, from: "Timemore" },
  {
    item: "Glass server, 600 ml",
    stock: 27,
    order: 0,
    cost: 16,
    from: "Hario",
  },
  {
    item: "Scale with timer",
    stock: 9,
    order: 16,
    cost: 24.5,
    from: "Timemore",
  },
  { item: "Espresso cups", stock: 31, order: 0, cost: 18, from: "Loveramics" },
  { item: "Milk pitcher", stock: 18, order: 10, cost: 12, from: "Loveramics" },
];

interface At {
  r: number;
  c: number;
}
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const boxOf = (a: At, b: At) => ({
  top: Math.min(a.r, b.r),
  bottom: Math.max(a.r, b.r),
  left: Math.min(a.c, b.c),
  right: Math.max(a.c, b.c),
});
const NUMBER_JUNK = /[^0-9.-]/g;
const LINE = /\r?\n/;

export default function DataTable({
  title = "Reorder list",
  columns = DEMO_COLUMNS,
  defaultRows = DEMO_ROWS,
  onRowsChange,
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: DataTableProps) {
  const [rows, setRows] = useState(defaultRows);
  const [anchor, setAnchor] = useState<At>({ r: 0, c: 2 });
  const [head, setHead] = useState<At>({ r: 3, c: 2 });
  const [editing, setEditing] = useState<{ at: At; text: string } | null>(null);
  const [fill, setFill] = useState<number | null>(null);
  const [gliding, setGliding] = useState(false);
  const undo = useRef<Record<string, Cell>[][]>([]);
  const drag = useRef<"select" | "fill" | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const base = useId();

  const box = boxOf(anchor, head);
  const lefts = useMemo(() => {
    let x = GUTTER;
    return columns.map((c) => {
      const left = x;
      x += c.width;
      return left;
    });
  }, [columns]);
  const width = GUTTER + columns.reduce((s, c) => s + c.width, 0);

  const formats = useMemo(
    () => ({
      number: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
      currency: new Intl.NumberFormat(locale, { style: "currency", currency }),
    }),
    [locale, currency]
  );
  const valueAt = useCallback(
    (r: number, c: number): Cell => {
      const col = columns[c];
      return col.formula ? col.formula(rows[r]) : (rows[r][col.key] ?? "");
    },
    [columns, rows]
  );
  const show = (r: number, c: number) => {
    const col = columns[c];
    const v = valueAt(r, c);
    return col.type === "text" || v === ""
      ? String(v)
      : formats[col.type].format(Number(v));
  };

  const commit = useCallback(
    (next: Record<string, Cell>[]) => {
      undo.current = [...undo.current.slice(-49), rows];
      setRows(next);
      onRowsChange?.(next);
    },
    [rows, onRowsChange]
  );

  const parse = (text: string, c: number): Cell => {
    if (columns[c].type === "text") {
      return text;
    }
    const n = Number.parseFloat(text.replace(NUMBER_JUNK, ""));
    return Number.isNaN(n) ? "" : n;
  };

  /** Writes a block of values with its corner at `at`. */
  const write = (at: At, block: Cell[][]) => {
    commit(
      rows.map((row, r) => {
        const line = block[r - at.r];
        if (!line) {
          return row;
        }
        const next = { ...row };
        line.forEach((v, i) => {
          const col = columns[at.c + i];
          if (col && !col.formula) {
            next[col.key] = v;
          }
        });
        return next;
      })
    );
  };

  const select = (at: At, extend = false) => {
    const next = {
      r: clamp(at.r, 0, rows.length - 1),
      c: clamp(at.c, 0, columns.length - 1),
    };
    setHead(next);
    if (!extend) {
      setAnchor(next);
    }
  };

  const finish = (save: boolean, move: At = { r: 0, c: 0 }) => {
    if (!editing) {
      return;
    }
    if (save && editing.text !== String(valueAt(editing.at.r, editing.at.c))) {
      write(editing.at, [[parse(editing.text, editing.at.c)]]);
    }
    setEditing(null);
    select({ r: editing.at.r + move.r, c: editing.at.c + move.c });
    grid.current?.focus({ preventScroll: true });
  };

  const edit = (at: At, text?: string) => {
    if (!columns[at.c].formula) {
      setEditing({ at, text: text ?? String(valueAt(at.r, at.c)) });
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (editing) {
      return;
    }
    // The keyboard moves the outline at once; only the pointer gets a glide.
    setGliding(false);
    const mod = e.metaKey || e.ctrlKey;
    const step = {
      ArrowUp: { r: -1, c: 0 },
      ArrowDown: { r: 1, c: 0 },
      ArrowLeft: { r: 0, c: -1 },
      ArrowRight: { r: 0, c: 1 },
    }[e.key];
    if (step) {
      e.preventDefault();
      const by = mod ? 999 : 1;
      select({ r: head.r + step.r * by, c: head.c + step.c * by }, e.shiftKey);
    } else if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      const last = undo.current.pop();
      if (last) {
        setRows(last);
        onRowsChange?.(last);
      }
    } else if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      setAnchor({ r: 0, c: 0 });
      setHead({ r: rows.length - 1, c: columns.length - 1 });
    } else if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      edit(anchor);
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      write(
        { r: box.top, c: box.left },
        Array.from({ length: box.bottom - box.top + 1 }, () =>
          new Array(box.right - box.left + 1).fill("")
        )
      );
    } else if (e.key.length === 1 && !mod && !e.altKey) {
      e.preventDefault();
      edit(anchor, e.key);
    }
  };

  const onCopy = (e: ClipboardEvent) => {
    if (editing) {
      return;
    }
    e.preventDefault();
    const lines: string[] = [];
    for (let r = box.top; r <= box.bottom; r++) {
      const line: Cell[] = [];
      for (let c = box.left; c <= box.right; c++) {
        line.push(valueAt(r, c));
      }
      lines.push(line.join("\t"));
    }
    e.clipboardData.setData("text/plain", lines.join("\n"));
  };

  const onPaste = (e: ClipboardEvent) => {
    if (editing) {
      return;
    }
    e.preventDefault();
    const block = e.clipboardData
      .getData("text/plain")
      .replace(/\r?\n$/, "")
      .split(LINE)
      .map((line) => line.split("\t"));
    write(
      { r: box.top, c: box.left },
      block.map((line) =>
        line.map((t, i) => parse(t, Math.min(box.left + i, columns.length - 1)))
      )
    );
    setAnchor({ r: box.top, c: box.left });
    setHead({
      r: Math.min(rows.length - 1, box.top + block.length - 1),
      c: Math.min(columns.length - 1, box.left + block[0].length - 1),
    });
  };

  const under = (e: PointerEvent): At => {
    const g = grid.current;
    if (!g) {
      return { r: 0, c: 0 };
    }
    const b = g.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    let c = 0;
    lefts.forEach((left, i) => {
      if (x >= left) {
        c = i;
      }
    });
    return { r: clamp(Math.floor((y - HEAD) / ROW), 0, rows.length - 1), c };
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("input")) {
      return;
    }
    const at = under(e);
    if (editing) {
      finish(true);
    }
    // A finger scrolls; a tap selects, a second tap edits.
    if (e.pointerType === "mouse") {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = "select";
    }
    setGliding(true);
    select(at, e.shiftKey);
  };

  const onMove = (e: PointerEvent) => {
    if (drag.current === "select") {
      select(under(e), true);
    } else if (drag.current === "fill") {
      setFill(Math.max(box.bottom, under(e).r));
    }
  };

  const onUp = () => {
    if (drag.current === "fill" && fill !== null && fill > box.bottom) {
      const n = box.bottom - box.top + 1;
      const block: Cell[][] = [];
      for (let r = box.bottom + 1; r <= fill; r++) {
        const line: Cell[] = [];
        for (let c = box.left; c <= box.right; c++) {
          const a = valueAt(box.top, c);
          const b = valueAt(box.bottom, c);
          // Two or more numbers carry their step on; one value repeats.
          line.push(
            n > 1 && typeof a === "number" && typeof b === "number"
              ? Math.round((b + ((b - a) / (n - 1)) * (r - box.bottom)) * 100) /
                  100
              : valueAt(box.top + ((r - box.top) % n), c)
          );
        }
        block.push(line);
      }
      write({ r: box.bottom + 1, c: box.left }, block);
      setAnchor({ r: box.top, c: box.left });
      setHead({ r: fill, c: box.right });
    }
    drag.current = null;
    setFill(null);
  };

  const numbers = useMemo(() => {
    const out: number[] = [];
    for (let r = box.top; r <= Math.min(box.bottom, rows.length - 1); r++) {
      for (let c = box.left; c <= box.right; c++) {
        const v = valueAt(r, c);
        if (typeof v === "number") {
          out.push(v);
        }
      }
    }
    return out;
  }, [box.top, box.bottom, box.left, box.right, rows.length, valueAt]);

  const allMoney = columns
    .slice(box.left, box.right + 1)
    .every((c) => c.type === "currency");
  const f = allMoney ? formats.currency : formats.number;
  const sum = numbers.reduce((s, n) => s + n, 0);
  const cells = (box.bottom - box.top + 1) * (box.right - box.left + 1);
  const grand = columns.findIndex((c) => c.formula);

  useEffect(() => {
    if (!gliding) {
      return;
    }
    const t = setTimeout(() => setGliding(false), 160);
    return () => clearTimeout(t);
  }, [gliding]);

  const rect = (b: ReturnType<typeof boxOf>) => ({
    left: lefts[b.left],
    top: HEAD + b.top * ROW,
    width: lefts[b.right] + columns[b.right].width - lefts[b.left],
    height: (b.bottom - b.top + 1) * ROW,
  });

  return (
    <div
      className={cn(
        "mx-auto w-fit max-w-full overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      {...props}
    >
      <div className="flex h-14 items-center justify-between gap-4 px-5">
        <h3 className="font-medium text-sm">{title}</h3>
        {grand >= 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Total{" "}
            <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
              {formats.currency.format(
                rows.reduce((s, _, r) => s + Number(valueAt(r, grand)), 0)
              )}
            </span>
          </p>
        ) : null}
      </div>
      <div className="overflow-x-auto border-zinc-200 border-y [scrollbar-width:thin] dark:border-zinc-800">
        <div
          aria-activedescendant={`${base}-${head.r}-${head.c}`}
          aria-colcount={columns.length}
          aria-label={title}
          aria-multiselectable
          aria-rowcount={rows.length + 1}
          className="group/grid relative cursor-cell select-none text-sm outline-none"
          onCopy={onCopy}
          onDoubleClick={() => edit(anchor)}
          onKeyDown={onKey}
          onPaste={onPaste}
          onPointerCancel={onUp}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          ref={grid}
          // biome-ignore lint/a11y/useSemanticElements: a grid with one focus stop, not a table of data
          role="grid"
          style={{ minWidth: width, height: HEAD + rows.length * ROW }}
          tabIndex={0}
        >
          <div
            className="flex border-zinc-200 border-b bg-zinc-50 text-[13px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400"
            role="row"
            style={{ height: HEAD }}
          >
            <span aria-hidden style={{ width: GUTTER }} />
            {columns.map((c, i) => (
              <span
                className={cn(
                  "flex shrink-0 items-center px-3 transition-colors duration-100",
                  c.type !== "text" && "justify-end",
                  i >= box.left &&
                    i <= box.right &&
                    "text-emerald-700 dark:text-emerald-300"
                )}
                key={c.key}
                role="columnheader"
                style={{ width: c.width }}
              >
                {c.label}
              </span>
            ))}
          </div>
          {rows.map((_, r) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position in a sheet
            <div
              className="flex border-zinc-100 border-b dark:border-zinc-800/70"
              key={r}
              role="row"
              style={{ height: ROW }}
            >
              <span
                aria-hidden
                className={cn(
                  "flex items-center justify-center border-zinc-100 border-r text-xs text-zinc-400 tabular-nums dark:border-zinc-800/70 dark:text-zinc-500",
                  r >= box.top &&
                    r <= box.bottom &&
                    "text-emerald-700 dark:text-emerald-300"
                )}
                style={{ width: GUTTER }}
              >
                {r + 1}
              </span>
              {columns.map((c, i) => {
                const inside =
                  r >= box.top &&
                  r <= box.bottom &&
                  i >= box.left &&
                  i <= box.right;
                return (
                  <span
                    aria-readonly={c.formula ? true : undefined}
                    aria-selected={inside}
                    className={cn(
                      "flex shrink-0 items-center border-zinc-100 border-r px-3 tabular-nums last:border-r-0 dark:border-zinc-800/70",
                      c.type !== "text" && "justify-end",
                      c.formula && "text-zinc-500 dark:text-zinc-400",
                      valueAt(r, i) === 0 && "text-zinc-400 dark:text-zinc-500"
                    )}
                    id={`${base}-${r}-${i}`}
                    key={c.key}
                    role="gridcell"
                    style={{ width: c.width }}
                  >
                    <span className="truncate">{show(r, i)}</span>
                  </span>
                );
              })}
            </div>
          ))}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute rounded-[5px] bg-emerald-500/10 ring-2 ring-emerald-600 ring-inset dark:bg-emerald-400/10 dark:ring-emerald-400",
              gliding &&
                "transition-[left,top,width,height] duration-120 ease-out motion-reduce:transition-none"
            )}
            style={rect(box)}
          />
          {fill !== null && fill > box.bottom ? (
            <div
              aria-hidden
              className="pointer-events-none absolute rounded-[5px] border-2 border-emerald-600/60 border-dashed dark:border-emerald-400/60"
              style={rect({ ...box, top: box.bottom + 1, bottom: fill })}
            />
          ) : null}
          {editing ||
          columns
            .slice(box.left, box.right + 1)
            .every((c) => c.formula) ? null : (
            <div
              aria-hidden
              className={cn(
                "absolute size-2.5 cursor-crosshair touch-none rounded-[3px] bg-emerald-600 ring-2 ring-white after:absolute after:-inset-2.5 dark:bg-emerald-400 dark:ring-zinc-900",
                gliding &&
                  "transition-[left,top] duration-120 ease-out motion-reduce:transition-none"
              )}
              onPointerDown={(e) => {
                e.stopPropagation();
                grid.current?.setPointerCapture(e.pointerId);
                drag.current = "fill";
              }}
              style={{
                left: lefts[box.right] + columns[box.right].width - 6,
                top: HEAD + (box.bottom + 1) * ROW - 6,
              }}
            />
          )}
          {editing ? (
            <input
              aria-label={`${columns[editing.at.c].label}, row ${editing.at.r + 1}`}
              // biome-ignore lint/a11y/noAutofocus: the cell the person just opened
              autoFocus
              className={cn(
                "absolute rounded-[5px] bg-white px-3 pointer-coarse:text-base text-sm tabular-nums shadow-lg outline-2 outline-emerald-600 -outline-offset-2 dark:bg-zinc-800 dark:outline-emerald-400",
                columns[editing.at.c].type !== "text" && "text-right"
              )}
              inputMode={
                columns[editing.at.c].type === "text" ? "text" : "decimal"
              }
              onBlur={() => finish(true)}
              onChange={(e) => setEditing({ ...editing, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) {
                  return;
                }
                if (e.key === "Enter") {
                  e.preventDefault();
                  finish(true, { r: e.shiftKey ? -1 : 1, c: 0 });
                } else if (e.key === "Tab") {
                  e.preventDefault();
                  finish(true, { r: 0, c: e.shiftKey ? -1 : 1 });
                } else if (e.key === "Escape") {
                  finish(false);
                }
              }}
              style={rect(boxOf(editing.at, editing.at))}
              value={editing.text}
            />
          ) : null}
        </div>
      </div>
      <div className="flex h-12 items-center gap-5 overflow-x-auto px-5 text-[13px] text-zinc-500 [scrollbar-width:none] dark:text-zinc-400">
        {numbers.length > 1 ? (
          (
            [
              ["Sum", f.format(sum)],
              [
                "Average",
                f.format(Math.round((sum / numbers.length) * 100) / 100),
              ],
              ["Min", f.format(Math.min(...numbers))],
              ["Max", f.format(Math.max(...numbers))],
            ] as const
          ).map(([label, value]) => (
            <span className="shrink-0" key={label}>
              {label}{" "}
              <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                {value}
              </span>
            </span>
          ))
        ) : (
          <span className="shrink-0">
            Select more cells to add them up, or type to edit.
          </span>
        )}
        <span className="ml-auto shrink-0 tabular-nums">
          {cells} {cells === 1 ? "cell" : "cells"}
        </span>
      </div>
    </div>
  );
}

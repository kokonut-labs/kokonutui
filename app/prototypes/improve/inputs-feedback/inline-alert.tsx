"use client";

/**
 * @author: @kokonutui
 * @description: Inline Alert
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCw, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AlertItem {
  id: string;
  name: string;
  /** Shown at the end of the row, e.g. an amount. */
  meta?: string;
  /** Why it failed. Leave it out for the items that went through. */
  error?: string;
}

export interface InlineAlertProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Everything in the batch. The ones with an `error` are listed. */
  items?: AlertItem[];
  /**
   * Tries one item again. Resolve when it went through, reject to keep it in
   * the list with the new reason. Without it, retries succeed after a moment.
   */
  onRetry?: (item: AlertItem) => Promise<void>;
  /** The alert's three titles. */
  labels?: {
    failed: (failed: number, total: number) => string;
    retrying: (left: number, total: number) => string;
    done: (total: number) => string;
  };
  onDismiss?: () => void;
}

const DEMO_ITEMS: AlertItem[] = [
  { id: "1041", name: "Atelier Rosa", meta: "€840.00" },
  {
    id: "1042",
    name: "Harbour Coffee",
    meta: "€1,240.00",
    error: "Connection dropped",
  },
  { id: "1043", name: "Juno Dental", meta: "€2,075.00" },
  {
    id: "1044",
    name: "Pine & Oak Interiors",
    meta: "€390.00",
    error: "Their mailbox was full",
  },
];

const DEMO_LABELS: NonNullable<InlineAlertProps["labels"]> = {
  failed: (failed, total) =>
    `${failed} of ${total} invoices ${failed === 1 ? "wasn't" : "weren't"} sent`,
  retrying: (left) => `Sending ${left} again`,
  done: (total) => `All ${total} invoices sent`,
};

type Status = "ok" | "failed" | "running";

interface Row extends AlertItem {
  status: Status;
  /** Listed: it failed at some point, even if it's fine now. */
  listed: boolean;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DEMO_RETRY_MS = 1100;
/** How long the finished rows stay before the list folds away. */
const FOLD_AFTER_MS = 1100;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const toRow = (item: AlertItem): Row => ({
  ...item,
  status: item.error ? "failed" : "ok",
  listed: Boolean(item.error),
});

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/35";

export default function InlineAlert({
  items = DEMO_ITEMS,
  onRetry,
  labels = DEMO_LABELS,
  onDismiss,
  className,
  ...props
}: InlineAlertProps) {
  const [rows, setRows] = useState(() => items.map(toRow));
  const [visible, setVisible] = useState(true);
  const [folded, setFolded] = useState(false);
  const mounted = useRef(true);
  const statusRef = useRef<HTMLOutputElement>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const failed = rows.filter((row) => row.status === "failed").length;
  const running = rows.filter((row) => row.status === "running").length;
  const done = failed + running === 0;

  // Once everything went through, the list has nothing left to say.
  useEffect(() => {
    if (!done) {
      setFolded(false);
      return;
    }
    const timer = setTimeout(() => setFolded(true), FOLD_AFTER_MS);
    return () => clearTimeout(timer);
  }, [done]);

  const patch = useCallback((id: string, change: Partial<Row>) => {
    if (mounted.current) {
      setRows((all) =>
        all.map((row) => (row.id === id ? { ...row, ...change } : row))
      );
    }
  }, []);

  const retry = async (row: Row) => {
    patch(row.id, { status: "running" });
    try {
      await (onRetry ? onRetry(row) : wait(DEMO_RETRY_MS));
      patch(row.id, { status: "ok" });
    } catch (reason) {
      patch(row.id, {
        status: "failed",
        error:
          reason instanceof Error && reason.message
            ? reason.message
            : "It failed again",
      });
    }
  };

  // One after another, so the ring fills piece by piece.
  const retryAll = async () => {
    // The button leaves while it runs, so focus waits on the title.
    statusRef.current?.focus({ preventScroll: true });
    for (const row of rows.filter((r) => r.status === "failed")) {
      await retry(row);
    }
  };

  let title = labels.done(rows.length);
  if (running > 0) {
    title = labels.retrying(failed + running, rows.length);
  } else if (failed > 0) {
    title = labels.failed(failed, rows.length);
  }
  const listed = rows.filter((row) => row.listed);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence onExitComplete={onDismiss}>
        {visible && (
          <motion.div
            className="w-full max-w-md"
            exit={{
              opacity: 0,
              filter: "blur(4px)",
              transition: { duration: 0.18, ease: EASE_OUT },
            }}
          >
            <div
              {...props}
              className={cn(
                "rounded-[28px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
                className
              )}
            >
              <div className="flex items-center gap-3 px-1.5 py-1 max-[380px]:flex-wrap">
                <Ring rows={rows} />
                <output
                  className="relative block min-w-0 flex-1 outline-none"
                  ref={statusRef}
                  tabIndex={-1}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      className="block font-semibold text-[15px] tabular-nums leading-5 tracking-[-0.01em]"
                      exit={{ opacity: 0, y: -5, filter: "blur(2px)" }}
                      initial={{ opacity: 0, y: 5, filter: "blur(2px)" }}
                      key={title}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                    >
                      {title}
                    </motion.span>
                  </AnimatePresence>
                </output>
                {failed > 1 && running === 0 && (
                  <button
                    className={cn(
                      "h-9 shrink-0 rounded-full bg-zinc-900 px-3.5 font-medium text-sm text-white transition-colors duration-150 ease-out hover:bg-zinc-700 max-[380px]:order-last max-[380px]:w-full dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white",
                      FOCUS
                    )}
                    onClick={retryAll}
                    type="button"
                  >
                    Retry all
                  </button>
                )}
                <button
                  aria-label="Dismiss"
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 ease-out hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                    FOCUS
                  )}
                  onClick={() => setVisible(false)}
                  type="button"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <AnimatePresence initial={false}>
                {listed.length > 0 && !folded && (
                  <motion.div
                    animate={{ height: "auto", opacity: 1 }}
                    className="overflow-hidden"
                    exit={{ height: 0, opacity: 0 }}
                    initial={{ height: 0, opacity: 0 }}
                    transition={{
                      height: { type: "spring", duration: 0.4, bounce: 0 },
                      opacity: { duration: 0.15 },
                    }}
                  >
                    <ul className="mt-1.5 rounded-[20px] bg-zinc-50 py-1 dark:bg-zinc-800/50">
                      {listed.map((row) => (
                        <ItemRow key={row.id} onRetry={retry} row={row} />
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

const RING_RADIUS = 18.5;
const RING_COLOR: Record<Status, string> = {
  ok: "text-emerald-500",
  failed: "text-rose-500",
  running: "text-zinc-300 dark:text-zinc-600",
};

/** One arc per item, so the ring is the batch: how many, and which failed. */
function Ring({ rows }: { rows: Row[] }) {
  const failed = rows.filter((row) => row.status !== "ok").length;
  const gap = rows.length > 1 ? 0.16 / Math.max(rows.length / 4, 1) : 0;
  const share = 1 / rows.length;

  return (
    <span
      aria-hidden="true"
      className="relative flex size-11 shrink-0 items-center justify-center"
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 -rotate-90"
        fill="none"
        viewBox="0 0 44 44"
      >
        {rows.map((row, i) => (
          <g
            key={row.id}
            transform={`rotate(${(i + gap / 2) * share * 360} 22 22)`}
          >
            <circle
              className={cn(
                "transition-colors duration-300",
                RING_COLOR[
                  row.listed && row.status === "ok" ? "running" : row.status
                ]
              )}
              cx={22}
              cy={22}
              pathLength={1}
              r={RING_RADIUS}
              stroke="currentColor"
              strokeDasharray={`${share * (1 - gap)} 1`}
              strokeWidth={4}
            />
            {/* A retry that works draws its arc again, in green. */}
            {row.status === "ok" && row.listed && (
              <motion.circle
                animate={{ strokeDasharray: `${share * (1 - gap)} 1` }}
                className="text-emerald-500"
                cx={22}
                cy={22}
                initial={{ strokeDasharray: "0 1" }}
                pathLength={1}
                r={RING_RADIUS}
                stroke="currentColor"
                strokeWidth={4}
                transition={{ duration: 0.45, ease: EASE_OUT }}
              />
            )}
          </g>
        ))}
      </svg>
      <AnimatePresence initial={false} mode="popLayout">
        {failed > 0 ? (
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            className="font-semibold text-[15px] text-rose-600 tabular-nums dark:text-rose-400"
            exit={{ opacity: 0, y: -6 }}
            initial={{ opacity: 0, y: 6 }}
            key={failed}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {failed}
          </motion.span>
        ) : (
          <span className="text-emerald-600 dark:text-emerald-400" key="done">
            <DrawnCheck />
          </span>
        )}
      </AnimatePresence>
    </span>
  );
}

function DrawnCheck() {
  return (
    <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 20 20">
      <motion.path
        animate={{ pathLength: 1 }}
        d="M5 10.5l3.4 3.4L15 6.8"
        initial={{ pathLength: 0 }}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        transition={{ duration: 0.3, delay: 0.1, ease: EASE_OUT }}
      />
    </svg>
  );
}

const NOTE: Record<Exclude<Status, "failed">, string> = {
  ok: "Sent",
  running: "Trying again",
};

function ItemRow({ row, onRetry }: { row: Row; onRetry: (row: Row) => void }) {
  const note = row.status === "failed" ? row.error : NOTE[row.status];
  return (
    <li className="flex min-h-[56px] items-center gap-3 py-2 pr-2 pl-4">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-sm leading-5">{row.name}</p>
        <p className="relative text-[13px] leading-5">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "block",
                row.status === "failed" && "text-rose-600 dark:text-rose-400",
                row.status === "running" && "text-zinc-500 dark:text-zinc-400",
                row.status === "ok" && "text-emerald-700 dark:text-emerald-400"
              )}
              exit={{ opacity: 0, y: -4 }}
              initial={{ opacity: 0, y: 4 }}
              key={note}
              transition={{ duration: 0.18, ease: EASE_OUT }}
            >
              {note}
            </motion.span>
          </AnimatePresence>
        </p>
      </div>
      {row.meta && (
        <span className="shrink-0 text-sm text-zinc-600 tabular-nums dark:text-zinc-300">
          {row.meta}
        </span>
      )}
      {row.status === "ok" ? (
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center text-emerald-600 dark:text-emerald-400"
        >
          <DrawnCheck />
        </span>
      ) : (
        <button
          aria-label={`Retry ${row.name}`}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-zinc-700 shadow-[0_0_0_1px_rgb(0_0_0/0.08)] transition-[color,background-color,opacity] duration-150 ease-out hover:bg-zinc-100 hover:text-zinc-900 dark:bg-zinc-700/70 dark:text-zinc-200 dark:shadow-none dark:hover:bg-zinc-700 dark:hover:text-white",
            FOCUS
          )}
          disabled={row.status !== "failed"}
          onClick={() => onRetry(row)}
          type="button"
        >
          <RotateCw
            aria-hidden="true"
            className={cn(
              "size-4",
              row.status === "running" &&
                "animate-spin motion-reduce:animate-none"
            )}
          />
        </button>
      )}
    </li>
  );
}

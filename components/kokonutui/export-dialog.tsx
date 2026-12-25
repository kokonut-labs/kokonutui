"use client";

/**
 * @author: @dorianbaffier
 * @description: Export Dialog
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Dialog } from "@base-ui/react/dialog";
import { Check } from "lucide-react";
import {
  AnimatePresence,
  animate,
  MotionConfig,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type ExportFormat = "pdf" | "csv" | "png";
export type ExportRange = "all" | "current";
type Phase = "choose" | "working" | "done" | "failed";

export interface ExportOptions {
  format: ExportFormat;
  range: ExportRange;
  /** Aborted when the person cancels or closes the dialog. */
  signal: AbortSignal;
}

/** The sheet fills for at least this long, so a fast export still reads. */
const MIN_MS = 1400;

const SPRING = { type: "spring", duration: 0.45, bounce: 0.1 } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const FORMATS: Record<
  ExportFormat,
  { name: string; hint: string; tag: string; w: number; h: number; mb: number }
> = {
  pdf: {
    name: "PDF",
    hint: "To send or print",
    tag: "bg-red-600",
    w: 116,
    h: 152,
    mb: 1.8,
  },
  csv: {
    name: "CSV",
    hint: "For spreadsheets",
    tag: "bg-emerald-600",
    w: 172,
    h: 132,
    mb: 0.2,
  },
  png: {
    name: "PNG",
    hint: "For slides",
    tag: "bg-blue-600",
    w: 180,
    h: 116,
    mb: 3.4,
  },
};
const ORDER = Object.keys(FORMATS) as ExportFormat[];
const BARS = [34, 48, 41, 62, 55, 78];
const ROWS = [
  [26, 14, 18, 12],
  [20, 18, 12, 16],
  [28, 12, 16, 12],
  [18, 16, 20, 14],
  [24, 14, 14, 18],
  [22, 18, 18, 12],
];

function Page({ format }: { format: ExportFormat }) {
  if (format === "csv") {
    return (
      <div className="flex h-full flex-col">
        <div className="grid h-4 grid-cols-4 bg-emerald-600/15">
          {["a", "b", "c", "d"].map((key) => (
            <span className="border-zinc-200 border-r" key={key} />
          ))}
        </div>
        {ROWS.map((row) => (
          <div
            className="grid flex-1 grid-cols-4 border-zinc-200 border-t"
            key={row.join("-")}
          >
            {row.map((width, column) => (
              <span
                className="flex items-center border-zinc-200 border-r px-1.5"
                // biome-ignore lint/suspicious/noArrayIndexKey: columns are positions
                key={column}
              >
                <span
                  className="h-1 rounded-full bg-zinc-400"
                  style={{ width }}
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    );
  }
  const chart = (
    <div className="flex h-full items-end gap-[7%]">
      {BARS.map((height, index) => (
        <span
          className={cn(
            "flex-1 rounded-t-[2px]",
            index === BARS.length - 1 ? "bg-blue-600" : "bg-zinc-300"
          )}
          key={height}
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
  if (format === "png") {
    return (
      <div className="h-full bg-[conic-gradient(#ececee_25%,#fff_0_50%,#ececee_0_75%,#fff_0)] bg-[length:12px_12px] p-4 pb-3">
        {chart}
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col p-3">
      <span className="h-1.5 w-12 rounded-full bg-zinc-800" />
      <span className="mt-1.5 h-1 w-16 rounded-full bg-zinc-300" />
      <div className="mt-3 h-12">{chart}</div>
      <span className="mt-3 h-1 rounded-full bg-zinc-300" />
      <span className="mt-1.5 h-1 rounded-full bg-zinc-300" />
      <span className="mt-1.5 h-1 w-2/3 rounded-full bg-zinc-300" />
      <span className="mt-auto h-1 w-4 self-end rounded-full bg-zinc-300" />
    </div>
  );
}

function Sheet({
  format,
  phase,
  stacked,
}: {
  format: ExportFormat;
  phase: Phase;
  stacked: boolean;
}) {
  const { w, h, tag, name } = FORMATS[format];
  const progress = useMotionValue(phase === "done" ? 100 : 0);
  const clip = useTransform(progress, (p) => `inset(0 0 ${100 - p}% 0)`);

  useEffect(() => {
    if (phase === "choose") {
      progress.set(0);
      return;
    }
    // Slows down near the end while it waits, then fills the rest at once.
    const target = { working: 92, done: 100, failed: 0 }[phase];
    const run = animate(progress, target, {
      duration: phase === "working" ? MIN_MS / 1000 : 0.25,
      ease: phase === "working" ? [0.3, 0.2, 0.3, 1] : EASE_OUT,
    });
    return () => run.stop();
  }, [phase, progress]);

  const paper =
    "rounded-[6px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_6px_16px_-6px_rgb(0_0_0/0.25)]";
  return (
    <motion.div
      animate={{ width: w, height: h }}
      aria-hidden="true"
      className="relative"
      initial={false}
      transition={SPRING}
    >
      {/* Sheets behind it: there when more than one page goes out. */}
      {[2, 1].map((depth) => (
        <motion.span
          animate={{
            rotate: stacked ? depth * 3 : 0,
            x: stacked ? depth * 5 : 0,
            opacity: stacked ? 1 : 0,
          }}
          className={cn("absolute inset-0", paper)}
          initial={false}
          key={depth}
          transition={SPRING}
        />
      ))}
      <div className={cn("absolute inset-0 overflow-hidden", paper)}>
        <AnimatePresence initial={false}>
          <motion.div
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className="absolute inset-0"
            exit={{ opacity: 0, filter: "blur(4px)" }}
            initial={{ opacity: 0, filter: "blur(4px)" }}
            key={format}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            <div
              className={cn(
                "h-full transition-opacity duration-200",
                phase !== "choose" && "opacity-20"
              )}
            >
              <Page format={format} />
            </div>
            {phase !== "choose" && (
              <motion.div
                className="absolute inset-0"
                style={{ clipPath: clip }}
              >
                <Page format={format} />
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <span
        className={cn(
          "absolute -bottom-2 -left-2 rounded-md px-1.5 py-0.5 font-semibold text-[10px] text-white transition-colors duration-200",
          tag
        )}
      >
        {name}
      </span>
      <AnimatePresence>
        {phase === "done" && (
          <motion.span
            animate={{ scale: 1, opacity: 1 }}
            className="absolute -top-3 -right-3 grid size-7 place-items-center rounded-full bg-zinc-900 text-white shadow-[0_0_0_3px_#fafafa] dark:bg-white dark:text-zinc-900 dark:shadow-[0_0_0_3px_#1f1f23]"
            initial={{ scale: 0.6, opacity: 0 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.35 }}
          >
            <Check className="size-4" strokeWidth={2.5} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Fold({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          animate={{ height: "auto", opacity: 1 }}
          className="overflow-hidden"
          exit={{ height: 0, opacity: 0 }}
          initial={{ height: 0, opacity: 0 }}
          transition={{ ...SPRING, bounce: 0, opacity: { duration: 0.15 } }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface ExportDialogProps
  extends Omit<ComponentProps<typeof Dialog.Popup>, "children"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileName?: string;
  pages?: number;
  /** Make the file here. The dialog waits for it, and offers a retry if it throws. */
  onExport?: (options: ExportOptions) => unknown;
}

export function ExportDialog({
  open,
  onOpenChange,
  fileName = "Q3 revenue",
  pages = 12,
  onExport,
  className,
  ...props
}: ExportDialogProps) {
  const id = useId();
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [range, setRange] = useState<ExportRange>("all");
  const [phase, setPhase] = useState<Phase>("choose");
  const job = useRef<AbortController>(null);

  useEffect(() => () => job.current?.abort(), []);

  const size = FORMATS[format].mb * (range === "all" ? 1 : 1 / pages);
  const sizeLabel =
    size < 0.1
      ? `${Math.max(1, Math.round(size * 1000))} KB`
      : `${size.toFixed(1)} MB`;

  const titles: Record<Phase, string> = {
    choose: `Export “${fileName}”`,
    working: "Exporting…",
    done: "Ready",
    failed: "Export failed",
  };

  const run = async () => {
    const controller = new AbortController();
    const { signal } = controller;
    job.current = controller;
    setPhase("working");
    let result: Phase = "done";
    try {
      await Promise.all([
        onExport?.({ format, range, signal }),
        new Promise((resolve) => window.setTimeout(resolve, MIN_MS)),
      ]);
    } catch {
      result = "failed";
    }
    if (!signal.aborted) {
      setPhase(result);
    }
  };

  const cancel = () => {
    job.current?.abort();
    setPhase("choose");
  };

  const press = () => {
    if (phase === "working") {
      cancel();
    } else if (phase === "done") {
      onOpenChange(false);
    } else {
      run();
    }
  };

  let action = `Export ${FORMATS[format].name}`;
  if (phase === "working") {
    action = "Cancel";
  } else if (phase === "done") {
    action = "Done";
  } else if (phase === "failed") {
    action = "Try again";
  }

  let detail = `${fileName}.${format}, ${sizeLabel}`;
  if (phase === "choose") {
    detail = `${FORMATS[format].hint}, about ${sizeLabel}`;
  } else if (phase === "failed") {
    detail = "Nothing was saved. Check your connection.";
  }

  return (
    <MotionConfig reducedMotion="user">
      <Dialog.Root
        onOpenChange={(next) => {
          if (!next) {
            job.current?.abort();
          }
          onOpenChange(next);
        }}
        onOpenChangeComplete={(next) => !next && setPhase("choose")}
        open={open}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/60" />
          <Dialog.Popup
            className={cn(
              "fixed top-1/2 left-1/2 z-50 w-[min(380px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_24px_56px_-16px_rgb(0_0_0/0.3)] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_24px_56px_-16px_rgb(0_0_0/0.8)]",
              className
            )}
            {...props}
          >
            <div className="flex h-52 items-center justify-center rounded-2xl bg-zinc-50 dark:bg-zinc-800/50">
              <Sheet
                format={format}
                phase={phase}
                stacked={range === "all" && format !== "csv"}
              />
            </div>
            <div className="px-3 pt-4 text-center">
              <Dialog.Title className="font-semibold text-base tracking-[-0.01em]">
                {titles[phase]}
              </Dialog.Title>
              <Dialog.Description
                aria-live="polite"
                className="mt-1 text-sm text-zinc-500 tabular-nums dark:text-zinc-400"
              >
                {detail}
              </Dialog.Description>
            </div>
            <Fold show={phase === "choose"}>
              <div className="px-2 pt-4">
                <fieldset className="grid grid-cols-3 gap-2">
                  <legend className="sr-only">Format</legend>
                  {ORDER.map((key) => (
                    <label
                      className="cursor-pointer rounded-xl py-2.5 text-center font-medium text-sm text-zinc-600 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] transition-[box-shadow,color] duration-150 hover:text-zinc-900 has-checked:text-zinc-900 has-checked:shadow-[inset_0_0_0_1.5px_#18181b] has-focus-visible:ring-2 has-focus-visible:ring-zinc-400 has-focus-visible:ring-offset-2 dark:text-zinc-400 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] dark:has-checked:text-zinc-50 dark:has-checked:shadow-[inset_0_0_0_1.5px_#fafafa] dark:has-focus-visible:ring-offset-zinc-900 dark:hover:text-zinc-100"
                      key={key}
                    >
                      <input
                        checked={format === key}
                        className="sr-only"
                        name={`${id}-format`}
                        onChange={() => setFormat(key)}
                        type="radio"
                      />
                      {FORMATS[key].name}
                    </label>
                  ))}
                </fieldset>
                <fieldset className="mt-3 flex items-center justify-between px-1">
                  <legend className="sr-only">Pages</legend>
                  <span className="text-sm text-zinc-600 dark:text-zinc-300">
                    {format === "csv" ? "Tables" : "Pages"}
                  </span>
                  <span className="flex rounded-[10px] bg-zinc-100 p-0.5 dark:bg-zinc-800">
                    {(["all", "current"] as const).map((key) => (
                      <label
                        className="relative cursor-pointer rounded-lg px-2.5 py-1 text-xs text-zinc-600 transition-colors duration-150 has-checked:text-zinc-900 has-focus-visible:ring-2 has-focus-visible:ring-zinc-400 dark:text-zinc-400 dark:has-checked:text-zinc-50"
                        key={key}
                      >
                        <input
                          checked={range === key}
                          className="sr-only"
                          name={`${id}-range`}
                          onChange={() => setRange(key)}
                          type="radio"
                        />
                        {range === key && (
                          <motion.span
                            className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-700"
                            layoutId={`${id}-range-pill`}
                            transition={{ ...SPRING, duration: 0.3, bounce: 0 }}
                          />
                        )}
                        <span className="relative">
                          {key === "all" ? `All ${pages}` : "This one"}
                        </span>
                      </label>
                    ))}
                  </span>
                </fieldset>
              </div>
            </Fold>
            <div className="p-2 pt-4">
              <button
                className={cn(
                  "h-10 w-full rounded-xl font-medium text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
                  phase === "working"
                    ? "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    : "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                )}
                onClick={press}
                type="button"
              >
                {action}
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </MotionConfig>
  );
}

export default function ExportDialogDemo({
  className,
  ...props
}: Omit<ComponentProps<"button">, "children" | "onClick">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={cn(
          "h-10 rounded-xl bg-zinc-900 px-4 font-medium text-sm text-white transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-black dark:hover:bg-zinc-200",
          className
        )}
        onClick={() => setOpen(true)}
        type="button"
        {...props}
      >
        Export report
      </button>
      <ExportDialog onOpenChange={setOpen} open={open} />
    </>
  );
}

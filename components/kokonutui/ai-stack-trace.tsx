"use client";

/**
 * @author: @kokonutui
 * @description: AI Stack Trace
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronRight, RotateCcw, Sparkles, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  Fragment,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface StackFrame {
  /** The function, e.g. `getTotal`. */
  fn: string;
  /** The file, as the stack names it. */
  file: string;
  line: number;
  column?: number;
  /**
   * The code around the line, to open under the frame. `start` is the line
   * number of the first entry.
   */
  source?: { start: number; lines: string[] };
  /** A dependency or runtime frame. Defaults to paths in node_modules or node:. */
  library?: boolean;
}

export interface AIStackTraceProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The tool that failed, e.g. `read_order`. */
  tool?: string;
  /** The error's name and message. A demo error shows when omitted. */
  error?: { name: string; message: string };
  /** The frames, innermost first. Use `parseStack` for an `Error.stack`. */
  frames?: StackFrame[];
  /** How long the call ran before it failed, in ms. */
  duration?: number;
  /** Shows Retry, and calls it when pressed. */
  onRetry?: () => void;
  /** Shows Fix, and calls it when pressed. */
  onFix?: () => void;
  className?: string;
}

const APPLE = /Mac|iPhone|iPad/;
const WORD = /^[\w$]+/;
/** One period of a rose wave, repeated under the word that threw. */
const WAVE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='4'%3E%3Cpath d='M0 3 1.5 1 3 3 4.5 1 6 3' fill='none' stroke='%23f43f5e' stroke-width='1.1'/%3E%3C/svg%3E")`;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LIBRARY = /node_modules|^node:|\(node:|^internal\//;
/** The last one in the path: pnpm keeps packages inside node_modules/.pnpm. */
const PACKAGE = /.*node_modules\/((?:@[^/]+\/)?[^/]+)/;
const FRAME = /^\s*at (?:(.+?) \(|async )?(.+?):(\d+)(?::(\d+))?\)?$/;

/** Turns an `Error.stack` string into frames. Lines that are not frames are skipped. */
export function parseStack(stack: string): StackFrame[] {
  return stack.split("\n").flatMap((line) => {
    const match = FRAME.exec(line);
    if (!match) {
      return [];
    }
    const [, fn, file, row, col] = match;
    return [
      {
        fn: fn ?? "<anonymous>",
        file,
        line: Number(row),
        column: col ? Number(col) : undefined,
      },
    ];
  });
}

const DEMO_ERROR = {
  name: "TypeError",
  message: "Cannot read properties of undefined (reading 'items')",
};

const DEMO_FRAMES: StackFrame[] = [
  {
    fn: "getTotal",
    file: "lib/orders.ts",
    line: 42,
    column: 15,
    source: {
      start: 39,
      lines: [
        "export function getTotal(order: Order) {",
        "  const cart = order.cart;",
        "  // Older orders were saved before carts existed.",
        "  return cart.items.reduce(",
        "    (sum, item) => sum + item.price * item.qty,",
        "    0",
      ],
    },
  },
  {
    fn: "readOrder",
    file: "app/api/orders/[id]/route.ts",
    line: 18,
    column: 44,
    source: {
      start: 16,
      lines: [
        "  const order = await db.order.findUnique({ where: { id } });",
        "  if (!order) return notFound();",
        "  return Response.json({ ...order, total: getTotal(order) });",
        "}",
      ],
    },
  },
  {
    fn: "AppRouteRouteModule.do",
    file: "node_modules/next/dist/server/route-modules/app-route/module.js",
    line: 312,
    column: 21,
  },
  {
    fn: "AppRouteRouteModule.handle",
    file: "node_modules/next/dist/server/route-modules/app-route/module.js",
    line: 449,
    column: 18,
  },
  {
    fn: "doRender",
    file: "node_modules/next/dist/server/base-server.js",
    line: 1468,
    column: 34,
  },
  {
    fn: "process.processTicksAndRejections",
    file: "node:internal/process/task_queues",
    line: 95,
    column: 5,
  },
];

const isLibrary = (frame: StackFrame) =>
  frame.library ?? LIBRARY.test(frame.file);

/** Runs of your own frames, with each run of library frames folded into one group. */
function group(frames: StackFrame[]) {
  const groups: { library: boolean; frames: StackFrame[] }[] = [];
  for (const frame of frames) {
    const library = isLibrary(frame);
    const last = groups.at(-1);
    if (last && last.library === library && library) {
      last.frames.push(frame);
    } else {
      groups.push({ library, frames: [frame] });
    }
  }
  return groups;
}

export default function AIStackTrace({
  tool,
  error: errorProp,
  frames: framesProp,
  duration,
  onRetry,
  onFix,
  className,
  ...props
}: AIStackTraceProps) {
  const isDemo = errorProp === undefined;
  const error = errorProp ?? DEMO_ERROR;
  const frames = framesProp ?? (isDemo ? DEMO_FRAMES : []);
  const shownTool = tool ?? (isDemo ? "read_order" : undefined);
  const shownDuration = duration ?? (isDemo ? 214 : undefined);
  const groups = group(frames);
  const firstOwn = frames.findIndex((f) => !isLibrary(f) && f.source);
  const [open, setOpen] = useState<number | null>(
    firstOwn >= 0 ? firstOwn : null
  );
  const [fixing, setFixing] = useState(false);
  const retry = onRetry ?? (isDemo ? () => undefined : undefined);
  const fix = onFix ?? (isDemo ? () => setFixing(true) : undefined);

  let index = 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state="error"
        {...props}
        className={cn(
          "w-full max-w-lg rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] dark:bg-white/[0.035] dark:ring-white/[0.04]",
          className
        )}
      >
        <div className="relative isolate overflow-hidden rounded-[18px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] dark:ring-white/[0.08]">
          {/* A rose wash behind the error, fading down into the frames. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 -z-10 h-24 bg-[radial-gradient(90%_100%_at_0%_0%,rgb(244_63_94/0.12),transparent_70%)] dark:bg-[radial-gradient(90%_100%_at_0%_0%,rgb(244_63_94/0.16),transparent_70%)]"
          />
          <ErrorHeader
            duration={shownDuration}
            error={error}
            tool={shownTool}
          />

          {frames.length > 0 ? (
            <ol className="border-black/[0.06] border-t px-1.5 py-1.5 dark:border-white/[0.06]">
              {groups.map((g) => {
                const start = index;
                index += g.frames.length;
                return g.library ? (
                  <LibraryFrames frames={g.frames} key={`lib-${start}`} />
                ) : (
                  <Fragment key={`own-${start}`}>
                    {g.frames.map((frame, i) => (
                      <OwnFrame
                        frame={frame}
                        key={`${frame.file}:${frame.line}`}
                        onToggle={() =>
                          setOpen((o) => (o === start + i ? null : start + i))
                        }
                        open={open === start + i}
                      />
                    ))}
                  </Fragment>
                );
              })}
            </ol>
          ) : null}

          <Actions
            fixing={fixing}
            frames={frames.length}
            onFix={fix}
            onRetry={retry}
          />
        </div>
      </div>
    </MotionConfig>
  );
}

function ErrorHeader({
  tool: shownTool,
  error,
  duration: shownDuration,
}: {
  tool?: string;
  error: { name: string; message: string };
  duration?: number;
}) {
  return (
    <>
      <div className="flex items-center gap-2.5 px-3.5 pt-3">
        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_0_0_3px_rgb(244_63_94/0.12)]">
          <X aria-hidden="true" className="size-2.5" strokeWidth={3} />
        </span>
        <span className="min-w-0 truncate text-[13px] text-zinc-700 dark:text-zinc-300">
          {shownTool ? (
            <>
              <code className="rounded-md bg-white/70 px-1.5 py-px font-mono text-[12px] text-zinc-900 ring-1 ring-black/[0.06] dark:bg-white/[0.06] dark:text-zinc-100 dark:ring-white/[0.08]">
                {shownTool}
              </code>{" "}
              failed
            </>
          ) : (
            "Tool call failed"
          )}
        </span>
        {shownDuration === undefined ? null : (
          <span className="ml-auto font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {shownDuration} ms
          </span>
        )}
      </div>
      <p className="px-3.5 pt-2 pb-3 font-mono text-[12.5px] leading-5">
        <span className="font-semibold text-rose-600 dark:text-rose-400">
          {error.name}
        </span>
        <span className="text-zinc-500 dark:text-zinc-400">: </span>
        <span className="text-zinc-800 dark:text-zinc-200">
          {error.message}
        </span>
      </p>
    </>
  );
}

/** True on Apple devices, where shortcuts use ⌘ instead of Ctrl. Starts true
 * so the server render matches, then checks once mounted. */
function useIsMac() {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(APPLE.test(navigator.userAgent));
  }, []);
  return mac;
}

function Kbd({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-[18px] items-center rounded-[5px] bg-white/[0.14] px-1 font-sans text-[10.5px] text-white/80 dark:bg-black/[0.08] dark:text-zinc-900/75 [@media(pointer:coarse)]:hidden"
    >
      {children}
    </span>
  );
}

/** A bar of actions, Raycast style: what's there on the left, actions right. */
function Actions({
  onRetry: retry,
  onFix: fix,
  fixing,
  frames,
}: {
  onRetry?: () => void;
  onFix?: () => void;
  fixing: boolean;
  frames: number;
}) {
  const mac = useIsMac();
  const bar = useRef<HTMLDivElement>(null);
  const fixRef = useRef(fix);
  fixRef.current = fixing ? undefined : fix;
  // ⌘↵ asks to fix while focus is inside the card.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const card = bar.current?.parentElement;
      if (
        card?.contains(document.activeElement) &&
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter"
      ) {
        event.preventDefault();
        fixRef.current?.();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (!(retry || fix)) {
    return null;
  }
  return (
    <div
      className="flex h-11 items-center gap-1 border-black/[0.06] border-t pr-1.5 pl-3.5 dark:border-white/[0.06]"
      ref={bar}
    >
      <span className="mr-auto text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
        {frames} {frames === 1 ? "frame" : "frames"}
      </span>
      {retry ? (
        <button
          className="flex h-8 items-center gap-1.5 rounded-full px-3 font-medium text-[12.5px] text-zinc-700 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-400/50 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
          onClick={retry}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          Retry
        </button>
      ) : null}
      {fix ? (
        <button
          className="flex h-8 items-center gap-1.5 rounded-full bg-zinc-900 pr-1.5 pl-3 font-medium text-[12.5px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] outline-hidden transition-colors duration-150 hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-rose-500/40 active:bg-zinc-700 disabled:opacity-70 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          disabled={fixing}
          onClick={fix}
          type="button"
        >
          <Sparkles
            aria-hidden="true"
            className="size-3.5 text-rose-300 dark:text-rose-500"
          />
          {fixing ? "Asked to fix" : "Ask to fix"}
          <Kbd>{mac ? "⌘↵" : "Ctrl+↵"}</Kbd>
        </button>
      ) : null}
    </div>
  );
}

const fileName = (file: string) => file.split("/").at(-1) ?? file;
const dirName = (file: string) => file.split("/").slice(0, -1).join("/");

function OwnFrame({
  frame,
  open,
  onToggle,
}: {
  frame: StackFrame;
  open: boolean;
  onToggle: () => void;
}) {
  const canOpen = Boolean(frame.source);
  return (
    <li className="list-none">
      <button
        aria-expanded={canOpen ? open : undefined}
        className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left outline-hidden transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-rose-500/40 disabled:hover:bg-transparent dark:hover:bg-white/[0.04]"
        disabled={!canOpen}
        onClick={onToggle}
        type="button"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-3 shrink-0 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            open && "rotate-90",
            !canOpen && "opacity-0"
          )}
        />
        <span className="shrink-0 font-mono text-[12px] text-zinc-900 dark:text-zinc-100">
          {frame.fn}
        </span>
        <span className="min-w-0 truncate font-mono text-[11.5px] text-zinc-500 dark:text-zinc-400">
          {dirName(frame.file) ? `${dirName(frame.file)}/` : ""}
          <span className="text-zinc-600 dark:text-zinc-300">
            {fileName(frame.file)}
          </span>
          :{frame.line}
          {frame.column ? `:${frame.column}` : ""}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && frame.source ? (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            <Source frame={frame} source={frame.source} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

/** The code around the frame, its line marked and a caret under the column. */
function Source({
  frame,
  source,
}: {
  frame: StackFrame;
  source: NonNullable<StackFrame["source"]>;
}) {
  const width = String(source.start + source.lines.length).length;
  return (
    <pre className="mx-2 mt-0.5 mb-2 overflow-x-auto rounded-xl bg-zinc-50 py-2 font-mono text-[11.5px] leading-[19px] ring-1 ring-black/[0.04] dark:bg-zinc-950 dark:ring-white/[0.05]">
      {source.lines.map((text, i) => {
        const n = source.start + i;
        const hit = n === frame.line;
        return (
          <Fragment key={n}>
            <div
              className={cn(
                "flex pr-3",
                hit
                  ? "bg-gradient-to-r from-rose-500/[0.14] via-rose-500/[0.05] to-transparent text-zinc-900 dark:from-rose-500/25 dark:via-rose-500/[0.08] dark:text-zinc-100"
                  : "text-zinc-500 dark:text-zinc-400"
              )}
            >
              <span
                className={cn(
                  "shrink-0 select-none border-l-2 pr-3 pl-2.5 text-right tabular-nums",
                  hit
                    ? "border-rose-500 text-rose-500"
                    : "border-transparent text-zinc-500 dark:text-zinc-400"
                )}
                style={{ minWidth: `${width + 2.5}ch` }}
              >
                {n}
              </span>
              <span className="whitespace-pre">
                {hit && frame.column ? (
                  <Marked column={frame.column} text={text} />
                ) : (
                  text
                )}
              </span>
            </div>
          </Fragment>
        );
      })}
    </pre>
  );
}

/**
 * The line that threw, with a wavy rose underline drawn under the word at
 * the error's column.
 */
function Marked({ text, column }: { text: string; column: number }) {
  const at = Math.max(0, column - 1);
  const word = WORD.exec(text.slice(at))?.[0] || text.charAt(at);
  return (
    <>
      {text.slice(0, at)}
      <span className="relative">
        {word}
        <motion.span
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-[3px] h-[4px] bg-repeat-x"
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          style={{ backgroundImage: WAVE, backgroundSize: "6px 4px" }}
          transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.15 }}
        />
      </span>
      {text.slice(at + word.length)}
    </>
  );
}

function LibraryFrames({ frames }: { frames: StackFrame[] }) {
  const [open, setOpen] = useState(false);
  const owners = [
    ...new Set(
      frames.map((f) => {
        const pkg = PACKAGE.exec(f.file);
        return pkg ? pkg[1] : "node";
      })
    ),
  ];
  return (
    <li className="list-none">
      <button
        aria-expanded={open}
        className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-[12px] text-zinc-500 outline-hidden transition-colors duration-150 hover:bg-zinc-50 hover:text-zinc-600 focus-visible:ring-2 focus-visible:ring-zinc-400/50 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-300"
        onClick={() => setOpen((o) => !o)}
        type="button"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-3 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            open && "rotate-90"
          )}
        />
        {/* Folded frames drawn as a short stack of edges. */}
        <span aria-hidden="true" className="flex flex-col gap-[2px]">
          {frames.slice(0, 3).map((_, i) => (
            <span
              className="h-[2px] w-3 rounded-full bg-zinc-300 dark:bg-zinc-600"
              // biome-ignore lint/suspicious/noArrayIndexKey: frames can repeat
              key={i}
            />
          ))}
        </span>
        {frames.length} library {frames.length === 1 ? "frame" : "frames"}
        <span className="truncate text-zinc-500 dark:text-zinc-400">
          · {owners.join(", ")}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.ol
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {frames.map((frame, i) => (
              <li
                className="flex h-7 list-none items-center gap-2 pr-2 pl-7 font-mono text-[11.5px]"
                // biome-ignore lint/suspicious/noArrayIndexKey: frames can repeat
                key={i}
              >
                <span className="shrink-0 text-zinc-500 dark:text-zinc-400">
                  {frame.fn}
                </span>
                <span className="min-w-0 truncate text-zinc-500 dark:text-zinc-400">
                  {frame.file}:{frame.line}
                </span>
              </li>
            ))}
          </motion.ol>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

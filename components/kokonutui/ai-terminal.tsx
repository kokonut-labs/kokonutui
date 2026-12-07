"use client";

/**
 * @author: @kokonutui
 * @description: AI Terminal
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, ChevronDown, Copy, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The AI SDK tool states, so `part.state` passes straight in.
 * `input-streaming` types the command, `input-available` runs it,
 * `output-available` and `output-error` end it.
 */
export type TerminalState =
  | "input-streaming"
  | "input-available"
  | "output-available"
  | "output-error";

export interface AITerminalProps {
  /** The command the agent runs. A demo run plays when omitted. */
  command?: string;
  /** Everything it has printed so far. */
  output?: string;
  state?: TerminalState;
  /** The exit code, once it ends. Non-zero shows as a failure. */
  exitCode?: number;
  /** Where it runs, shown dim before the prompt. */
  cwd?: string;
  /** Lines kept in view once the run is over and folded. */
  tailLines?: number;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LINE = 19;
const AT_BOTTOM = 6;
const NEWLINE = /\r?\n/;
const ERROR_LINE = /^(error|Error)\b/;

const DEMO_COMMAND = "bun run build";
const DEMO_LINES: [number, string][] = [
  [500, "$ next build"],
  [350, "▲ Next.js 16.4.6"],
  [300, ""],
  [250, "  Creating an optimized production build ..."],
  [1800, "✓ Compiled successfully in 6.2s"],
  [250, "  Linting and checking validity of types ..."],
  [900, "⚠ components/cart/line-item.tsx: 'qty' is assigned but never used"],
  [400, "  Collecting page data ..."],
  [700, "✓ Generating static pages (24/24)"],
  [350, "  Finalizing page optimization ..."],
  [500, ""],
  [80, "Route (app)                      Size  First Load JS"],
  [80, "┌ ○ /                          5.1 kB         118 kB"],
  [80, "├ ○ /checkout                  8.4 kB         126 kB"],
  [80, "├ ○ /orders/[id]               3.2 kB         116 kB"],
  [80, "└ ƒ /api/checkout                0 B            0 B"],
  [80, ""],
  [80, "○  (Static)   ƒ  (Dynamic)"],
];

/**
 * Types the command, prints the lines on their delays, ends with exit 0,
 * and runs again after a pause.
 */
function useDemo(active: boolean) {
  const [typed, setTyped] = useState(0);
  const [printed, setPrinted] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    if (typed < DEMO_COMMAND.length) {
      timer = setTimeout(() => setTyped((t) => t + 1), typed === 0 ? 600 : 45);
    } else if (printed < DEMO_LINES.length) {
      timer = setTimeout(
        () => setPrinted((p) => p + 1),
        DEMO_LINES[printed][0]
      );
    } else {
      timer = setTimeout(() => {
        setTyped(0);
        setPrinted(0);
        setRun((r) => r + 1);
      }, 7000);
    }
    return () => clearTimeout(timer);
  }, [active, typed, printed]);

  let state: TerminalState = "input-available";
  if (typed < DEMO_COMMAND.length) {
    state = "input-streaming";
  } else if (printed >= DEMO_LINES.length) {
    state = "output-available";
  }

  return {
    command: DEMO_COMMAND.slice(0, typed),
    output: DEMO_LINES.slice(0, printed)
      .map(([, line]) => line)
      .join("\n"),
    state,
    run,
  };
}

/** Seconds since the command started running, frozen when it ends. */
function useElapsed(running: boolean, key: number) {
  const start = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new run restarts the clock
  useEffect(() => {
    start.current = null;
    setElapsed(null);
  }, [key]);

  useEffect(() => {
    if (!running) {
      return;
    }
    start.current ??= performance.now();
    const tick = setInterval(() => {
      if (start.current !== null) {
        setElapsed((performance.now() - start.current) / 1000);
      }
    }, 100);
    return () => clearInterval(tick);
  }, [running]);

  return elapsed;
}

/** Colours a line by how build tools usually start them. */
function Line({ text }: { text: string }) {
  if (text.startsWith("$ ")) {
    return <span className="text-zinc-500">{text}</span>;
  }
  if (text.startsWith("✓")) {
    return (
      <>
        <span className="text-emerald-400">✓</span>
        {text.slice(1)}
      </>
    );
  }
  if (text.startsWith("⚠")) {
    return <span className="text-orange-300">{text}</span>;
  }
  if (text.startsWith("✗") || ERROR_LINE.test(text)) {
    return <span className="text-rose-400">{text}</span>;
  }
  if (text.startsWith("▲")) {
    return <span className="text-zinc-100">{text}</span>;
  }
  return <>{text || " "}</>;
}

export default function AITerminal({
  command: commandProp,
  output: outputProp,
  state: stateProp,
  exitCode: exitProp,
  cwd = "~/shop",
  tailLines = 4,
  className,
}: AITerminalProps) {
  const isDemo = commandProp === undefined;
  const demo = useDemo(isDemo);
  const command = commandProp ?? demo.command;
  const output = outputProp ?? (isDemo ? demo.output : "");
  const state = stateProp ?? (isDemo ? demo.state : "input-available");
  const exitCode = exitProp ?? (state === "output-error" ? 1 : 0);
  const running = state === "input-available";
  const ended = state === "output-available" || state === "output-error";
  const failed = state === "output-error" || (ended && exitCode !== 0);
  const elapsed = useElapsed(running, demo.run);

  const lines = output ? output.split(NEWLINE) : [];
  const [expanded, setExpanded] = useState(false);
  const folded = ended && !expanded && lines.length > tailLines;

  useEffect(() => {
    if (!ended) {
      setExpanded(false);
    }
  }, [ended]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "w-full max-w-lg rounded-[22px] bg-black/[0.04] p-1 dark:bg-white/[0.04]",
          className
        )}
        data-state={state}
      >
        <div className="overflow-hidden rounded-[18px] bg-white ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10">
          <CommandRow
            command={command}
            cwd={cwd}
            elapsed={elapsed}
            exitCode={ended ? exitCode : null}
            failed={failed}
            state={state}
          />
          <Output folded={folded} lines={lines} tailLines={tailLines} />

          <FoldButton
            count={lines.length}
            expanded={expanded}
            onToggle={() => setExpanded((e) => !e)}
            shown={ended && lines.length > tailLines}
          />
        </div>
        <p aria-live="polite" className="sr-only">
          {ended ? `Finished with exit code ${exitCode}` : ""}
        </p>
      </div>
    </MotionConfig>
  );
}

function CommandRow({
  command,
  cwd,
  state,
  failed,
  elapsed,
  exitCode,
}: {
  command: string;
  cwd: string;
  state: TerminalState;
  failed: boolean;
  elapsed: number | null;
  exitCode: number | null;
}) {
  const typing = state === "input-streaming";
  return (
    <div className="flex h-11 items-center gap-2.5 pr-2 pl-3.5">
      <StatusIcon failed={failed} state={state} />
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-zinc-900 dark:text-zinc-100">
        <span className="text-zinc-400 dark:text-zinc-500">{cwd} $ </span>
        {command}
        {typing ? (
          <span className="ml-px inline-block h-[14px] w-[7px] translate-y-[2px] bg-zinc-900 dark:bg-zinc-100" />
        ) : null}
      </code>
      {elapsed === null ? null : (
        <span className="font-mono text-[11px] text-zinc-400 tabular-nums dark:text-zinc-500">
          {elapsed.toFixed(1)}s
        </span>
      )}
      {exitCode === null ? null : <ExitChip code={exitCode} failed={failed} />}
      <CopyCommand command={command} />
    </div>
  );
}

/** The printed lines. Follows the newest one unless the reader scrolled up. */
function Output({
  lines,
  folded,
  tailLines,
}: {
  lines: string[];
  folded: boolean;
  tailLines: number;
}) {
  const body = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on each new line
  useLayoutEffect(() => {
    const el = body.current;
    if (el && following.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lines.length, folded]);

  // Folded, only the tail is drawn, so it never depends on scroll position.
  const numbered = lines.map((text, n) => ({ n, text }));
  const shown = folded ? numbered.slice(-tailLines) : numbered;
  const height = folded
    ? tailLines * LINE + 20
    : Math.min(Math.max(lines.length, 1), 12) * LINE + 20;

  return (
    <AnimatePresence initial={false}>
      {lines.length > 0 ? (
        <motion.div
          animate={{ height, opacity: 1 }}
          className="relative overflow-hidden bg-zinc-950"
          exit={{ height: 0, opacity: 0 }}
          initial={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
        >
          <div
            className={cn(
              "h-full overflow-y-auto overscroll-contain px-3.5 py-2.5 [scrollbar-color:rgb(63_63_70)_transparent] [scrollbar-width:thin]",
              folded &&
                "overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_40%)]"
            )}
            onScroll={(e) => {
              const el = e.currentTarget;
              following.current =
                el.scrollHeight - el.scrollTop - el.clientHeight <= AT_BOTTOM;
            }}
            ref={body}
          >
            <pre className="font-mono text-[11.5px] text-zinc-300 leading-[19px]">
              {shown.map((line) => (
                <motion.div
                  animate={{ opacity: 1 }}
                  initial={{ opacity: 0 }}
                  key={line.n}
                  transition={{ duration: 0.15 }}
                >
                  <Line text={line.text} />
                </motion.div>
              ))}
            </pre>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function ExitChip({ code, failed }: { code: number; failed: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums",
        failed
          ? "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
      )}
    >
      exit {code}
    </span>
  );
}

function FoldButton({
  shown,
  expanded,
  count,
  onToggle,
}: {
  shown: boolean;
  expanded: boolean;
  count: number;
  onToggle: () => void;
}) {
  return (
    <AnimatePresence initial={false}>
      {shown ? (
        <motion.button
          animate={{ opacity: 1 }}
          className="flex h-8 w-full items-center justify-center gap-1 border-zinc-800 border-t bg-zinc-950 text-[11.5px] text-zinc-400 outline-hidden transition-colors duration-150 hover:text-zinc-100 focus-visible:text-zinc-100"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          onClick={onToggle}
          type="button"
        >
          {expanded ? "Show less" : `Show all ${count} lines`}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
              expanded && "rotate-180"
            )}
          />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}

function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) {
      return;
    }
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <button
      aria-label={copied ? "Copied" : "Copy command"}
      className="relative flex size-7 items-center justify-center rounded-full text-zinc-400 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400/50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      onClick={() => {
        navigator.clipboard?.writeText(command).catch(() => undefined);
        setCopied(true);
      }}
      type="button"
    >
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-[opacity,filter] duration-200",
          copied ? "opacity-0 blur-[2px]" : "opacity-100"
        )}
      >
        <Copy className="size-3.5" />
      </span>
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center text-emerald-600 transition-[opacity,filter] duration-200 dark:text-emerald-400",
          copied ? "opacity-100" : "opacity-0 blur-[2px]"
        )}
      >
        <Check className="size-3.5" strokeWidth={2.5} />
      </span>
    </button>
  );
}

function StatusIcon({
  state,
  failed,
}: {
  state: TerminalState;
  failed: boolean;
}) {
  const ended = state === "output-available" || state === "output-error";
  return (
    <span
      aria-hidden="true"
      className="relative flex size-4 shrink-0 items-center justify-center"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {ended ? (
          <motion.span
            animate={{ opacity: 1, transform: "scale(1)" }}
            className={cn(
              "flex size-4 items-center justify-center rounded-full text-white",
              failed ? "bg-rose-500" : "bg-emerald-500"
            )}
            initial={{ opacity: 0, transform: "scale(0.85)" }}
            key="end"
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {failed ? (
              <X className="size-2.5" strokeWidth={3} />
            ) : (
              <Check className="size-2.5" strokeWidth={3} />
            )}
          </motion.span>
        ) : (
          <motion.span exit={{ opacity: 0 }} key="run">
            <motion.svg
              animate={
                state === "input-streaming" ? { rotate: 0 } : { rotate: 360 }
              }
              aria-hidden="true"
              className="size-3.5 text-zinc-900 dark:text-zinc-100"
              fill="none"
              transition={{
                duration: 0.7,
                ease: "linear",
                repeat: Number.POSITIVE_INFINITY,
              }}
              viewBox="0 0 16 16"
            >
              <circle
                cx="8"
                cy="8"
                opacity="0.15"
                r="6.25"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M8 1.75a6.25 6.25 0 0 1 6.25 6.25"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </motion.svg>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

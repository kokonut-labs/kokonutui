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
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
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

export interface AITerminalProps
  extends Omit<ComponentProps<"div">, "children"> {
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

const APPLE = /Mac|iPhone|iPad/;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LINE = 19;
const AT_BOTTOM = 6;
const NEWLINE = /\r?\n/;
const LAST_NEWLINE = /\r?\n$/;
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
  const [elapsed, setElapsed] = useState<number | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the demo types its command again
  useEffect(() => {
    setElapsed(null);
  }, [key]);

  useEffect(() => {
    if (!running) {
      return;
    }
    const start = performance.now();
    setElapsed(null);
    const tick = setInterval(
      () => setElapsed((performance.now() - start) / 1000),
      100
    );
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
  ...props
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

  // Most commands end with a newline, which isn't a line of its own.
  const printed = output.replace(LAST_NEWLINE, "");
  const lines = printed ? printed.split(NEWLINE) : [];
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
        data-state={state}
        {...props}
        className={cn(
          "w-full max-w-lg rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] dark:bg-white/[0.035] dark:ring-white/[0.04]",
          className
        )}
      >
        <div className="relative overflow-hidden rounded-[18px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] dark:ring-white/[0.08]">
          <CommandRow
            command={command}
            cwd={cwd}
            failed={failed}
            state={state}
          />
          <Progress running={running} />
          <Output folded={folded} lines={lines} tailLines={tailLines} />
          <Footer
            command={command}
            elapsed={elapsed}
            exitCode={ended ? exitCode : null}
            expanded={expanded}
            failed={failed}
            foldable={ended && lines.length > tailLines}
            lineCount={lines.length}
            onToggle={() => setExpanded((e) => !e)}
            state={state}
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
}: {
  command: string;
  cwd: string;
  state: TerminalState;
  failed: boolean;
}) {
  const typing = state === "input-streaming";
  return (
    <div className="flex h-11 items-center gap-2.5 px-3.5">
      <StatusIcon failed={failed} state={state} />
      <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 font-mono text-[11px] text-zinc-600 leading-5 dark:bg-white/[0.06] dark:text-zinc-400">
        {cwd}
      </span>
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-zinc-900 dark:text-zinc-100">
        <span className="text-emerald-700 dark:text-emerald-400">❯ </span>
        {command}
        {typing ? (
          <span className="ml-px inline-block h-[14px] w-[7px] translate-y-[2px] bg-emerald-500 dark:bg-emerald-400" />
        ) : null}
      </code>
    </div>
  );
}

/** A thin emerald light that runs under the command while it works. */
function Progress({ running }: { running: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-px overflow-hidden bg-black/[0.06] transition-colors duration-300 dark:bg-white/[0.06]",
        running && "bg-emerald-500/15 dark:bg-emerald-400/15"
      )}
    >
      {running ? (
        <motion.span
          animate={{ x: "250%" }}
          className="absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent dark:via-emerald-400"
          initial={{ x: "-100%" }}
          transition={{
            duration: 1.3,
            ease: [0.65, 0, 0.35, 1],
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      ) : null}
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
    if (lines.length === 0) {
      following.current = true;
    }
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
          className="relative overflow-hidden bg-[radial-gradient(120%_80%_at_0%_0%,rgb(16_185_129/0.08),transparent_60%)] bg-zinc-950"
          exit={{ height: 0, opacity: 0 }}
          initial={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
        >
          <div
            className={cn(
              "h-full overflow-y-auto overscroll-contain py-2.5 pr-3.5 pl-1 [scrollbar-color:rgb(63_63_70)_transparent] [scrollbar-width:thin]",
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
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  className="flex"
                  initial={{ opacity: 0, transform: "translateY(3px)" }}
                  key={line.n}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  <span
                    aria-hidden="true"
                    className="w-7 shrink-0 select-none pr-3 text-right text-zinc-700 tabular-nums"
                  >
                    {line.n + 1}
                  </span>
                  <span className="min-w-0">
                    <Line text={line.text} />
                  </span>
                </motion.div>
              ))}
            </pre>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Sweeps a light across text while it runs; off for reduced motion. */
function Shimmer({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 1600, iterations: Number.POSITIVE_INFINITY, easing: "linear" }
    );
    return () => sweep.cancel();
  }, []);
  return (
    <span
      className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-transparent [--base:#71717a] [background-image:linear-gradient(90deg,var(--base)_38%,#10b981_50%,var(--base)_62%)] dark:[--base:#a1a1aa] dark:[background-image:linear-gradient(90deg,var(--base)_38%,#6ee7b7_50%,var(--base)_62%)]"
      ref={ref}
    >
      {children}
    </span>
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
      className="flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-white px-1 font-sans text-[10.5px] text-zinc-500 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_0_rgb(0_0_0/0.08)] dark:bg-white/[0.06] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.06)] [@media(pointer:coarse)]:hidden"
    >
      {children}
    </span>
  );
}

const action =
  "flex h-7 items-center gap-1.5 rounded-lg px-2 text-[12px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100";

/** The bar under the output: how the run went on the left, actions right. */
function Footer({
  state,
  failed,
  elapsed,
  exitCode,
  lineCount,
  foldable,
  expanded,
  command,
  onToggle,
}: {
  state: TerminalState;
  failed: boolean;
  elapsed: number | null;
  exitCode: number | null;
  lineCount: number;
  foldable: boolean;
  expanded: boolean;
  command: string;
  onToggle: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const mac = useIsMac();
  const bar = useRef<HTMLDivElement>(null);
  const copy = useRef<() => void>(() => undefined);
  copy.current = () => {
    navigator.clipboard?.writeText(command).then(
      () => setCopied(true),
      () => undefined
    );
  };
  useEffect(() => {
    if (!copied) {
      return;
    }
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  // ⌘C copies the command while focus is inside the card and nothing is selected.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const card = bar.current?.parentElement;
      const inside = card?.contains(document.activeElement);
      const selected = window.getSelection()?.toString();
      if (
        inside &&
        !selected &&
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "c"
      ) {
        event.preventDefault();
        copy.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  let status: ReactNode = "Writing the command";
  if (state === "input-available") {
    status = <Shimmer>Running</Shimmer>;
  } else if (exitCode !== null) {
    status = (
      <span
        className={cn(
          "font-mono tabular-nums",
          failed
            ? "text-rose-600 dark:text-rose-400"
            : "text-emerald-700 dark:text-emerald-400"
        )}
      >
        exit {exitCode}
      </span>
    );
  }

  return (
    <div
      className="flex h-10 items-center gap-2 border-black/[0.06] border-t pr-1.5 pl-3.5 text-[12px] dark:border-white/[0.06]"
      ref={bar}
    >
      <span className="flex min-w-0 items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
        {status}
        {elapsed === null ? null : (
          <span className="font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
            · {elapsed.toFixed(1)}s
          </span>
        )}
      </span>
      <span className="ml-auto flex items-center gap-0.5">
        {foldable ? (
          <button
            aria-expanded={expanded}
            className={action}
            onClick={onToggle}
            type="button"
          >
            {expanded ? "Show less" : `Show all ${lineCount}`}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-3 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                expanded && "rotate-180"
              )}
            />
          </button>
        ) : null}
        {foldable ? (
          <span className="mx-1 h-4 w-px bg-black/[0.08] dark:bg-white/[0.08]" />
        ) : null}
        <button
          aria-label={copied ? "Copied" : "Copy command"}
          className={action}
          onClick={() => copy.current()}
          type="button"
        >
          <span className="relative size-3.5">
            <Copy
              aria-hidden="true"
              className={cn(
                "absolute inset-0 size-3.5 transition-[opacity,filter] duration-200",
                copied && "opacity-0 blur-[2px]"
              )}
            />
            <Check
              aria-hidden="true"
              className={cn(
                "absolute inset-0 size-3.5 text-emerald-700 transition-[opacity,filter] duration-200 dark:text-emerald-400",
                !copied && "opacity-0 blur-[2px]"
              )}
              strokeWidth={2.5}
            />
          </span>
          {copied ? "Copied" : "Copy"}
          <Kbd>{mac ? "⌘C" : "Ctrl+C"}</Kbd>
        </button>
      </span>
    </div>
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
              "flex size-4 items-center justify-center rounded-full bg-gradient-to-b text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]",
              failed
                ? "from-rose-400 to-rose-600"
                : "from-emerald-400 to-emerald-600"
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
              className="size-3.5 text-emerald-700 dark:text-emerald-400"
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

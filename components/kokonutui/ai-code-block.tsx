"use client";

/**
 * @author: @kokonutui
 * @description: AI Code Block
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface CodeAction {
  id: string;
  label: string;
}

export interface AICodeBlockProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The code. Change it and what stays moves, what is new comes in. */
  code?: string;
  filename?: string;
  /** Changes offered under the code. */
  actions?: CodeAction[];
  /** The ids of the actions the code already has. */
  value?: string[];
  onValueChange?: (value: string[]) => void;
}

interface Token {
  text: string;
  tone: string;
}
interface Placed extends Token {
  key: number;
  line: number;
  col: number;
  fresh: boolean;
}

const ROW = 22; // px
const GLOW_MS = 1700;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const DEMO_ACTIONS: CodeAction[] = [
  { id: "errors", label: "Handle errors" },
  { id: "timeout", label: "Add a timeout" },
  { id: "retry", label: "Retry twice" },
];
const indent = (lines: string[], by: number) =>
  lines.map((line) => " ".repeat(by) + line);

/** Stands in for your model: every mix of the three demo actions. */
function demoCode(on: string[]) {
  const url = ["`/api/users/$", "{id}`"].join("");
  const body = [
    ...(on.includes("timeout")
      ? [
          `const res = await fetch(${url}, {`,
          "  signal: AbortSignal.timeout(5000),",
          "});",
        ]
      : [`const res = await fetch(${url});`]),
    ...(on.includes("errors")
      ? ["if (!res.ok) throw new Error(res.statusText);"]
      : []),
    "return res.json();",
  ];
  const whole = on.includes("retry")
    ? [
        "for (let left = 2; ; left--) {",
        "  try {",
        ...indent(body, 4),
        "  } catch (error) {",
        "    if (left === 0) throw error;",
        "  }",
        "}",
      ]
    : body;
  return [
    "export async function getUser(id: string) {",
    ...indent(whole, 2),
    "}",
  ].join("\n");
}

// A small highlighter for TypeScript and JSX, enough for a chat reply.
const RULES: [tone: string, rule: RegExp][] = [
  ["text-zinc-500 dark:text-zinc-400", /^(?:\/\/.*|\/\*.*?\*\/)/],
  [
    "text-emerald-700 dark:text-emerald-400",
    /^(?:`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/,
  ],
  [
    "text-rose-600 dark:text-rose-400",
    /^(?:import|from|export|default|const|let|return|async|await|function|for|while|if|else|throw|new|try|catch|finally|of|in|type|interface|as|typeof|extends|class|switch|case|break)\b/,
  ],
  [
    "text-orange-700 dark:text-orange-400",
    /^(?:\d[\d_.]*|(?:true|false|null|undefined)\b)/,
  ],
  ["text-blue-700 dark:text-blue-400", /^[A-Za-z_$][\w$]*(?=\()/],
  ["", /^[A-Za-z_$][\w$]*/],
  ["text-zinc-500 dark:text-zinc-400", /^\S/u],
];
const SPACE = /^\s+/;

/** Every visible token, with the row and column it sits on. */
function place(code: string) {
  return code.split("\n").flatMap((text, line) => {
    const tokens: (Token & { line: number; col: number })[] = [];
    let col = 0;
    while (col < text.length) {
      const rest = text.slice(col);
      const space = SPACE.exec(rest)?.[0].length;
      if (space) {
        col += space;
        continue;
      }
      for (const [tone, rule] of RULES) {
        const found = rule.exec(rest)?.[0];
        if (found) {
          tokens.push({ text: found, tone, line, col });
          col += found.length;
          break;
        }
      }
    }
    return tokens;
  });
}

/** How many tokens the two versions share at the end, in whole lines. */
function sharedTail(before: Placed[], after: { text: string; line: number }[]) {
  let tail = 0;
  for (let n = 1; n <= Math.min(before.length, after.length); n++) {
    const [old, now] = [before.at(-n), after.at(-n)];
    if (old?.text !== now?.text) {
      break;
    }
    if (
      before.at(-n - 1)?.line !== old?.line &&
      after.at(-n - 1)?.line !== now?.line
    ) {
      tail = n;
    }
  }
  return tail;
}

/** Tokens that survive a rewrite keep their key, so they move instead of redrawing. */
function carry(before: Placed[], code: string): Placed[] {
  const after = place(code);
  // The end is matched first, or the last brace would pair with an inner one.
  const tail = sharedTail(before, after);
  const rows = before.length - tail;
  const cols = after.length - tail;
  const grid = Array.from(
    { length: rows + 1 },
    () => new Uint16Array(cols + 1)
  );
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      grid[i][j] =
        before[i].text === after[j].text
          ? grid[i + 1][j + 1] + 1
          : Math.max(grid[i + 1][j], grid[i][j + 1]);
    }
  }

  let nextKey = before.reduce((max, t) => Math.max(max, t.key), 0) + 1;
  let i = 0;
  const from = (text: string, j: number) => {
    if (j >= cols) {
      return before[rows + j - cols];
    }
    while (
      i < rows &&
      before[i].text !== text &&
      grid[i + 1][j] >= grid[i][j + 1]
    ) {
      i++;
    }
    return i < rows && before[i].text === text ? before[i++] : null;
  };
  return after.map((token, j) => {
    const old = from(token.text, j);
    return {
      ...token,
      key: old?.key ?? nextKey++,
      fresh: !old && before.length > 0,
    };
  });
}

/** The rows that are mostly new. */
function freshRows(tokens: Placed[]) {
  const rows = new Map<number, number>();
  for (const t of tokens) {
    rows.set(t.line, (rows.get(t.line) ?? 0) + (t.fresh ? 1 : -1));
  }
  return [...rows].flatMap(([line, score]) => (score > 0 ? [line] : []));
}

export default function AICodeBlock({
  code: codeProp,
  filename,
  actions: actionsProp,
  value: valueProp,
  onValueChange,
  className,
  ...props
}: AICodeBlockProps) {
  const isDemo = codeProp === undefined;
  const [own, setOwn] = useState<string[]>([]);
  const value = valueProp ?? own;
  const actions = actionsProp ?? (isDemo ? DEMO_ACTIONS : []);
  const code = codeProp ?? demoCode(value);
  const name = filename ?? (isDemo ? "get-user.ts" : undefined);

  const toggle = (id: string) => {
    const next = value.includes(id)
      ? value.filter((v) => v !== id)
      : [...value, id];
    setOwn(next);
    onValueChange?.(next);
  };

  return (
    <div className={cn("mx-auto w-full max-w-[600px]", className)} {...props}>
      <figure className="overflow-hidden rounded-[24px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]">
        <figcaption className="flex h-12 items-center gap-2 pr-2.5 pl-5">
          <span className="min-w-0 truncate text-[13px] text-zinc-500 dark:text-zinc-400">
            {name}
          </span>
          <CopyButton text={code} />
        </figcaption>
        <Rewrite code={code} />
      </figure>
      {actions.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {actions.map((action) => (
            <button
              aria-pressed={value.includes(action.id)}
              className={cn(
                "group flex min-h-9 items-center rounded-full bg-white px-3.5 text-[14px] text-zinc-700 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] transition-[background-color,color,box-shadow] duration-150 hover:bg-zinc-50 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-900 aria-pressed:shadow-[inset_0_0_0_1px_rgb(5_150_105/0.28)] dark:bg-zinc-900 dark:text-zinc-300 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] dark:aria-pressed:bg-emerald-400/10 dark:aria-pressed:text-emerald-200 dark:aria-pressed:shadow-[inset_0_0_0_1px_rgb(52_211_153/0.3)] dark:hover:bg-zinc-800",
                FOCUS
              )}
              key={action.id}
              onClick={() => toggle(action.id)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="w-0 overflow-hidden transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-aria-pressed:w-[18px] motion-reduce:transition-none"
              >
                <svg
                  aria-hidden="true"
                  className="size-3"
                  fill="none"
                  viewBox="0 0 12 12"
                >
                  <path
                    className="transition-[stroke-dashoffset] duration-200 [stroke-dasharray:14] [stroke-dashoffset:14] group-aria-pressed:[stroke-dashoffset:0]"
                    d="M2 6.5 4.8 9.2 10 3"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.7"
                  />
                </svg>
              </span>
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Code that rearranges itself: what stays slides over, what is new comes in. */
function Rewrite({ code }: { code: string }) {
  const still = useReducedMotion() ?? false;
  const [state, setState] = useState(() => ({
    code,
    tokens: carry([], code),
    glow: false,
  }));
  if (state.code !== code) {
    setState({ code, tokens: carry(state.tokens, code), glow: true });
  }
  const { tokens, glow } = state;
  const lines = code.split("\n");
  const longest = Math.max(...lines.map((line) => line.length));
  const fresh = useMemo(() => freshRows(tokens), [tokens]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each rewrite starts the wait again
  useEffect(() => {
    if (!glow) {
      return;
    }
    const id = setTimeout(
      () => setState((s) => ({ ...s, glow: false })),
      GLOW_MS
    );
    return () => clearTimeout(id);
  }, [glow, code]);

  return (
    <section
      aria-label="Code"
      className="overflow-x-auto overflow-y-hidden text-zinc-900 outline-none transition-[height] duration-[520ms] ease-[cubic-bezier(0.32,0.72,0,1)] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-zinc-900/60 focus-visible:ring-inset motion-reduce:transition-none dark:text-zinc-100 dark:focus-visible:ring-white/60"
      style={{ height: lines.length * ROW + 24 }}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: long lines scroll sideways, and the keyboard has to reach them
      tabIndex={0}
    >
      <div
        className="relative mx-5 font-mono text-[13px] leading-[22px] [font-variant-ligatures:none]"
        style={{
          width: `max(${longest + 2}ch, calc(100% - 40px))`,
          height: lines.length * ROW,
        }}
      >
        {lines.map((_, i) => (
          <span
            aria-hidden="true"
            className={cn(
              "absolute -inset-x-5 h-[22px] bg-emerald-500/[0.12] transition-opacity dark:bg-emerald-400/[0.13]",
              glow && fresh.includes(i)
                ? "opacity-100 delay-200 duration-200"
                : "opacity-0 duration-700"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: rows in order
            key={i}
            style={{ top: i * ROW }}
          />
        ))}
        <div aria-hidden="true" className="absolute inset-0">
          <AnimatePresence initial={false}>
            {tokens.map((t) => (
              <motion.span
                animate={{ opacity: 1, filter: "blur(0px)" }}
                className={cn(
                  "absolute top-0 left-0 whitespace-pre transition-[translate] duration-[520ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
                  t.tone
                )}
                exit={{
                  opacity: 0,
                  filter: "blur(4px)",
                  transition: { duration: 0.16 },
                }}
                initial={{ opacity: 0, filter: "blur(4px)" }}
                key={t.key}
                style={{
                  translate: `${t.col}ch ${t.line * ROW}px`,
                }}
                transition={{ duration: 0.3, delay: still ? 0 : 0.24 }}
              >
                {t.text}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        {/* The real text, clear, on top: it selects, searches and reads as code. */}
        <pre className="absolute inset-0 text-transparent selection:bg-blue-500/25">
          <code>{code}</code>
        </pre>
      </div>
    </section>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (copied) {
      const id = setTimeout(() => setCopied(false), 1600);
      return () => clearTimeout(id);
    }
  }, [copied]);
  return (
    <button
      aria-label={copied ? "Copied" : "Copy code"}
      className={cn(
        "relative ml-auto flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
        FOCUS
      )}
      onClick={() => {
        navigator.clipboard?.writeText(text).then(
          () => setCopied(true),
          () => undefined
        );
      }}
      type="button"
    >
      <Swap
        off={<Copy className="size-4" />}
        on={<Check className="size-4" />}
        value={copied}
      />
    </button>
  );
}

/** Two icons in one slot. They crossfade, so the control reads as one thing. */
function Swap({
  value,
  on,
  off,
}: {
  value: boolean;
  on: ReactNode;
  off: ReactNode;
}) {
  const face =
    "absolute inset-0 transition-[opacity,filter,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity";
  const away = "scale-75 opacity-0 blur-[2px]";
  return (
    <span aria-hidden="true" className="relative block size-4">
      <span className={cn(face, value && away)}>{off}</span>
      <span className={cn(face, !value && away)}>{on}</span>
    </span>
  );
}

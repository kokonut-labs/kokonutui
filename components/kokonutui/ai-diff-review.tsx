"use client";

/**
 * @author: @kokonutui
 * @description: AI Diff Review
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, ChevronDown, Undo2, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface DiffLine {
  type: "add" | "remove" | "context";
  text: string;
}

export interface DiffHunk {
  /** First line number of the hunk in the new file. */
  start: number;
  lines: DiffLine[];
}

export type FileDecision = "pending" | "accepted" | "rejected";

export interface FileChange {
  path: string;
  /**
   * What changed, in plain words. Ask the agent for it with the edit. The
   * file's name stands in when it's left out.
   */
  summary?: string;
  hunks: DiffHunk[];
  /** True for a file the agent created. */
  created?: boolean;
}

interface AIDiffReviewProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * The agent's edits. When omitted, a demo edit is written in, line by
   * line, then waits for review.
   */
  files?: FileChange[];
  /** Called when a file is accepted, rejected or put back to pending. */
  onDecision?: (path: string, decision: FileDecision) => void;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DEMO_LINE_MS = 110;
const DEMO_START_MS = 500;
const SWAP = {
  initial: { opacity: 0, filter: "blur(2px)" },
  animate: { opacity: 1, filter: "blur(0px)" },
  exit: { opacity: 0, filter: "blur(2px)", transition: { duration: 0.1 } },
  transition: { duration: 0.2, ease: EASE_OUT },
} as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70";

const DEMO_FILES: FileChange[] = [
  {
    path: "app/checkout/form.tsx",
    summary: "Says what's wrong with a postcode",
    hunks: [
      {
        start: 18,
        lines: [
          { type: "context", text: "const onSubmit = (data: Address) => {" },
          { type: "remove", text: "  if (!data.postcode) {" },
          { type: "remove", text: '    return setError("Required");' },
          { type: "add", text: "  if (!isPostcode(data.postcode)) {" },
          {
            type: "add",
            text: '    return setError("Enter a full postcode");',
          },
          { type: "context", text: "  }" },
        ],
      },
    ],
  },
  {
    path: "lib/validate.ts",
    summary: "Adds a check for real postcodes",
    created: true,
    hunks: [
      {
        start: 1,
        lines: [
          {
            type: "add",
            text: "const POSTCODE = /^[A-Z]{1,2}\\d[A-Z\\d]? ?\\d[A-Z]{2}$/i;",
          },
          { type: "add", text: "" },
          { type: "add", text: "export function isPostcode(value: string) {" },
          { type: "add", text: "  return POSTCODE.test(value.trim());" },
          { type: "add", text: "}" },
        ],
      },
    ],
  },
  {
    path: "app/checkout/form.test.ts",
    summary: "Tests one that's empty and one with a space",
    hunks: [
      {
        start: 31,
        lines: [
          { type: "context", text: 'it("rejects an empty one", () => {' },
          { type: "remove", text: '  expect(errorFor("")).toBe("Required");' },
          { type: "add", text: '  expect(errorFor("")).toBe(FULL);' },
          { type: "add", text: "});" },
          { type: "add", text: "" },
          { type: "add", text: 'it("accepts a space", () => {' },
          { type: "add", text: '  expect(errorFor("SW1A 1AA")).toBeNull();' },
          { type: "context", text: "});" },
        ],
      },
    ],
  },
];

const countLines = (hunks: DiffHunk[]) => {
  let added = 0;
  let removed = 0;
  for (const hunk of hunks) {
    for (const line of hunk.lines) {
      if (line.type === "add") {
        added += 1;
      } else if (line.type === "remove") {
        removed += 1;
      }
    }
  }
  return { added, removed };
};

const linesIn = (file: FileChange) =>
  file.hunks.reduce((sum, hunk) => sum + hunk.lines.length, 0);

const DEMO_TOTAL = DEMO_FILES.reduce((sum, file) => sum + linesIn(file), 0);

/** The file cut to its first `count` lines, for counts that tick up. */
const written = (file: FileChange, count: number): DiffHunk[] => {
  let left = count;
  return file.hunks.map((hunk) => {
    const lines = hunk.lines.slice(0, Math.max(0, left));
    left -= hunk.lines.length;
    return { ...hunk, lines };
  });
};

/** How many of the demo's lines are written. Waits while it's offscreen. */
function useDemoLines(
  enabled: boolean,
  rootRef: RefObject<HTMLElement | null>
) {
  const [shown, setShown] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = rootRef.current;
    if (!(enabled && element)) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting)
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, rootRef]);

  const writing = enabled && shown < DEMO_TOTAL;
  useEffect(() => {
    if (!(writing && visible)) {
      return;
    }
    const id = setTimeout(
      () => setShown((n) => n + 1),
      shown === 0 ? DEMO_START_MS : DEMO_LINE_MS
    );
    return () => clearTimeout(id);
  }, [writing, visible, shown]);

  return { shown, writing, replay: () => setShown(0) };
}

const LINE_STYLES: Record<DiffLine["type"], string> = {
  add: "bg-emerald-500/[0.12] text-emerald-900 dark:text-emerald-200",
  remove: "bg-red-500/[0.1] text-red-900 dark:text-red-200",
  context: "text-zinc-600 dark:text-zinc-400",
};
const LINE_SIGNS: Record<DiffLine["type"], string> = {
  add: "+",
  remove: "−",
  context: " ",
};

/**
 * Every line has its place from the start and only fades in once `shown`
 * reaches it, so a diff being written never pushes the page.
 */
function Diff({ hunks, shown }: { hunks: DiffHunk[]; shown: number }) {
  let index = 0;
  return hunks.map((hunk) => {
    let number = hunk.start;
    return (
      <div className="min-w-max py-1.5" key={hunk.start}>
        {hunk.lines.map((line) => {
          const at = index;
          index += 1;
          const label = line.type === "remove" ? null : number;
          if (line.type !== "remove") {
            number += 1;
          }
          return (
            <div
              className={cn(
                "flex font-mono text-[13px] leading-[22px] transition-opacity duration-200",
                LINE_STYLES[line.type],
                at >= shown && "opacity-0"
              )}
              key={at}
            >
              <span className="w-10 shrink-0 select-none pr-2 text-right text-zinc-500 tabular-nums dark:text-zinc-400">
                {label}
              </span>
              <span className="w-6 shrink-0 select-none text-center opacity-70">
                {LINE_SIGNS[line.type]}
              </span>
              <span className="whitespace-pre pr-4">{line.text || " "}</span>
            </div>
          );
        })}
      </div>
    );
  });
}

function Counts({ hunks }: { hunks: DiffHunk[] }) {
  const { added, removed } = countLines(hunks);
  return (
    <span className="shrink-0 tabular-nums">
      <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>{" "}
      <span className="text-red-700 dark:text-red-400">−{removed}</span>
    </span>
  );
}

const ROUND = cn(
  "relative flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 after:absolute after:-inset-0.5",
  FOCUS
);

/** Undo and Keep for a file, or what was decided and a way back. */
function Decide({
  name,
  decision,
  hidden,
  onDecide,
}: {
  name: string;
  decision: FileDecision;
  hidden: boolean;
  onDecide: (decision: FileDecision) => void;
}) {
  // The pressed button leaves with its pair, so focus goes to the one that
  // takes its place.
  const next = useRef(false);
  const focus = (node: HTMLButtonElement | null) => {
    if (node && next.current) {
      next.current = false;
      node.focus();
    }
  };
  const decide = (to: FileDecision) => {
    next.current = true;
    onDecide(to);
  };

  return (
    <span
      className={cn(
        "relative flex h-9 w-[76px] shrink-0 items-center justify-end transition-opacity duration-200",
        hidden && "opacity-0"
      )}
      inert={hidden}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {decision === "pending" ? (
          <motion.span className="flex gap-1" key="pending" {...SWAP}>
            <button
              aria-label={`Discard: ${name}`}
              className={cn(
                ROUND,
                "bg-zinc-100 text-zinc-600 hover:bg-red-100 hover:text-red-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-red-500/20 dark:hover:text-red-300"
              )}
              onClick={() => decide("rejected")}
              title="Discard"
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
            <button
              aria-label={`Keep: ${name}`}
              className={cn(
                ROUND,
                "bg-zinc-100 text-zinc-600 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-300"
              )}
              onClick={() => decide("accepted")}
              ref={focus}
              title="Keep"
              type="button"
            >
              <Check aria-hidden="true" className="size-4" />
            </button>
          </motion.span>
        ) : (
          <motion.span className="flex items-center" key="decided" {...SWAP}>
            <button
              aria-label={`Undo for ${name}`}
              className={cn(
                ROUND,
                "text-zinc-500 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white"
              )}
              data-undo=""
              onClick={() => decide("pending")}
              ref={focus}
              title="Undo"
              type="button"
            >
              <Undo2 aria-hidden="true" className="size-4" />
            </button>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

type Stage = "waiting" | "writing" | "ready";

function FileRow({
  file,
  decision,
  open,
  stage,
  shown,
  onToggle,
  onDecide,
}: {
  file: FileChange;
  decision: FileDecision;
  open: boolean;
  stage: Stage;
  /** Lines of this file written so far. */
  shown: number;
  onToggle: () => void;
  onDecide: (decision: FileDecision) => void;
}) {
  const diffId = useId();
  const name = file.path.slice(file.path.lastIndexOf("/") + 1);
  const title = file.summary ?? name;
  const rejected = decision === "rejected";

  return (
    <li className="border-zinc-950/[0.06] border-t dark:border-white/[0.07]">
      <div className="flex items-center gap-2 py-3 pr-1 pl-3">
        <button
          aria-controls={diffId}
          aria-expanded={open}
          className={cn(
            "group/file -ml-2 flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] px-2 text-left transition-opacity duration-300",
            stage === "waiting" && "opacity-45",
            FOCUS
          )}
          onClick={onToggle}
          type="button"
        >
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-zinc-400 transition-[rotate,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/file:text-zinc-950 dark:text-zinc-500 dark:group-hover/file:text-white",
              !open && "-rotate-90"
            )}
          />
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                "block text-pretty font-medium text-[15px] leading-5 transition-colors duration-200",
                rejected
                  ? "text-zinc-500 line-through decoration-zinc-400 dark:text-zinc-400"
                  : "text-zinc-950 dark:text-white"
              )}
            >
              {title}
            </span>
            <span className="mt-0.5 flex min-w-0 gap-2 text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
              <span className="truncate" title={file.path}>
                {file.created ? `New file, ${name}` : name}
              </span>
              <DecisionNote decision={decision} hunks={written(file, shown)} />
            </span>
          </span>
        </button>
        <Decide
          decision={decision}
          hidden={stage !== "ready"}
          name={title}
          onDecide={onDecide}
        />
      </div>
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
        )}
        id={diffId}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="mb-3 overflow-x-auto rounded-[16px] bg-zinc-50 [scrollbar-width:thin] dark:bg-white/[0.04]">
            <Diff hunks={file.hunks} shown={shown} />
          </div>
        </div>
      </div>
    </li>
  );
}

function DecisionNote({
  decision,
  hunks,
}: {
  decision: FileDecision;
  hunks: DiffHunk[];
}) {
  if (decision === "pending") {
    return <Counts hunks={hunks} />;
  }
  return decision === "accepted" ? (
    <span className="shrink-0 text-emerald-700 dark:text-emerald-400">
      Kept
    </span>
  ) : (
    <span className="shrink-0">Discarded</span>
  );
}

const titleOf = (total: number, kept: number, state: Stage | "decided") => {
  if (state === "writing") {
    return "Making changes";
  }
  if (state === "decided") {
    return `${kept} of ${total} kept`;
  }
  return `${total} ${total === 1 ? "change" : "changes"}`;
};

export default function AIDiffReview({
  files: filesProp,
  onDecision,
  className,
  ref,
  ...props
}: AIDiffReviewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const isDemo = filesProp === undefined;
  const demo = useDemoLines(isDemo, rootRef);
  const files = filesProp ?? DEMO_FILES;
  const [decisions, setDecisions] = useState<Record<string, FileDecision>>({});
  // The demo starts with its first file open, to show what's inside.
  const [opened, setOpened] = useState<string | null>(
    isDemo ? DEMO_FILES[0].path : null
  );
  const actionRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);

  const decisionOf = (path: string) => decisions[path] ?? "pending";
  const pending = files.filter((file) => decisionOf(file.path) === "pending");
  const kept = files.filter((f) => decisionOf(f.path) === "accepted").length;
  const decided = files.length > 0 && pending.length === 0;

  const decide = (path: string, decision: FileDecision) => {
    setDecisions((current) => ({ ...current, [path]: decision }));
    onDecision?.(path, decision);
  };
  const decideAll = (decision: FileDecision) => {
    refocus.current = true;
    for (const file of pending) {
      decide(file.path, decision);
    }
  };

  // Keep all leaves once pressed; focus goes to what is left to press.
  useEffect(() => {
    if (decided && refocus.current) {
      refocus.current = false;
      (
        actionRef.current ??
        rootRef.current?.querySelector<HTMLButtonElement>("[data-undo]")
      )?.focus();
    }
  }, [decided]);

  // Lines written before each file, so the demo fills them in order.
  let before = 0;
  const rows = files.map((file) => {
    const total = linesIn(file);
    const shown = isDemo
      ? Math.min(total, Math.max(0, demo.shown - before))
      : total;
    before += total;
    let stage: Stage = "ready";
    if (demo.writing) {
      stage = shown === 0 && file !== files[0] ? "waiting" : "writing";
    }
    return { file, shown, stage };
  });

  let state: Stage | "decided" = decided ? "decided" : "ready";
  if (demo.writing) {
    state = "writing";
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "mx-auto w-full max-w-[540px] rounded-[28px] bg-white px-3 pt-2 pb-1 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
        ref={rootRef}
      >
        <div className="flex h-14 items-center gap-2 pr-1 pl-3">
          <output className="min-w-0 truncate text-[15px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {titleOf(files.length, kept, state)}
          </output>
          <span className="ml-auto flex shrink-0 items-center gap-1">
            {state === "ready" && files.length > 0 ? (
              <>
                <button
                  className={cn(
                    "relative h-9 whitespace-nowrap rounded-full px-3 text-[14px] text-zinc-600 transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-0.5 hover:bg-zinc-950/[0.05] hover:text-zinc-950 max-[359px]:hidden dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white",
                    FOCUS
                  )}
                  onClick={() => decideAll("rejected")}
                  type="button"
                >
                  Discard all
                </button>
                <button
                  className={cn(
                    "relative h-9 whitespace-nowrap rounded-full bg-zinc-900 px-4 font-medium text-[14px] text-white transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-0.5 hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
                    FOCUS
                  )}
                  onClick={() => decideAll("accepted")}
                  type="button"
                >
                  Keep all
                </button>
              </>
            ) : null}
            {state === "decided" && isDemo ? (
              <button
                className={cn(
                  "relative h-9 rounded-full px-3 text-[14px] text-zinc-600 transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-0.5 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white",
                  FOCUS
                )}
                onClick={() => {
                  setDecisions({});
                  setOpened(DEMO_FILES[0].path);
                  demo.replay();
                }}
                ref={actionRef}
                type="button"
              >
                Replay
              </button>
            ) : null}
          </span>
        </div>
        <ul>
          {rows.map(({ file, shown, stage }) => (
            <FileRow
              decision={decisionOf(file.path)}
              file={file}
              key={file.path}
              onDecide={(decision) => decide(file.path, decision)}
              onToggle={() =>
                setOpened((path) => (path === file.path ? null : file.path))
              }
              open={opened === file.path}
              shown={shown}
              stage={stage}
            />
          ))}
          {files.length === 0 ? (
            <li className="px-3 py-4 text-[15px] text-zinc-500 dark:text-zinc-400">
              Waiting for edits…
            </li>
          ) : null}
        </ul>
      </div>
    </MotionConfig>
  );
}

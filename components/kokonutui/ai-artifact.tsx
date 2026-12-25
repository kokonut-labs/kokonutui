"use client";

/**
 * @author: @kokonutui
 * @description: AI Artifact
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Check, Copy, FileText, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ArtifactBlock {
  id: string;
  title?: string;
  text: string;
}

export interface ArtifactVersion {
  /** The message this version answers. */
  prompt: string;
  /** The whole document at this version. Add to it while the model writes. */
  blocks: ArtifactBlock[];
}

export interface AIArtifactProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /** Every version, oldest first. A demo document runs when omitted. */
  versions?: ArtifactVersion[];
  /** True while the newest version is being written. */
  writing?: boolean;
  /** Called with a change to make, and the part it points at, if one is picked. */
  onSend?: (text: string, blockId: string | null) => void;
  /** Called when an older version is chosen to go on from. */
  onRestore?: (index: number) => void;
  placeholder?: string;
}

const DEMO_TITLE = "Two days in Busan";
const DEMO_BLOCKS: ArtifactBlock[] = [
  {
    id: "intro",
    text: "Take the 8:12 KTX from Seoul and you are at the sea before lunch. The plan keeps to the coast, with one long walk each day.",
  },
  {
    id: "sat",
    title: "Saturday",
    text: "Drop your bags in Jeonpo and walk to the café street. In the afternoon take the coastal path from Songjeong to Cheongsapo, then dinner at a sashimi place by the harbour.",
  },
  {
    id: "sun",
    title: "Sunday",
    text: "Start early at Gamcheon village, before the buses. Lunch in Nampo, then the 17:00 train home.",
  },
  {
    id: "bring",
    title: "Bring",
    text: "Flat shoes, a wind layer and a T-money card with ₩20,000 on it.",
  },
];
const DEMO_EDITS: Record<string, { ask: string; text: string }> = {
  intro: {
    ask: "Leave a bit later",
    text: "Take the 10:27 KTX from Seoul and you are at the sea in time for lunch. The plan keeps to the coast, with one long walk each day.",
  },
  sat: {
    ask: "I don’t eat fish",
    text: "Drop your bags in Jeonpo and walk to the café street. In the afternoon take the coastal path from Songjeong to Cheongsapo, then dinner at a charcoal pork neck place in Haeundae.",
  },
  sun: {
    ask: "Make it slower",
    text: "Sleep in, then one long breakfast in Huinnyeoul village above the water. Lunch in Nampo, then the 19:00 train home.",
  },
  bring: {
    ask: "It might rain",
    text: "Shoes that dry fast, a rain shell and a T-money card with ₩20,000 on it.",
  },
};
const DEMO_VERSIONS: ArtifactVersion[] = [
  { prompt: "Plan two slow days in Busan, by the sea.", blocks: DEMO_BLOCKS },
];
const DEMO_WORDS = DEMO_BLOCKS.reduce(
  (n, b) => n + b.text.split(" ").length,
  0
);
const WORD_MS = 24;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_MOVE = [0.32, 0.72, 0, 1] as const;
const WIDE = 580; // px, from here the chat and the document stand side by side

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";
const INK =
  "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] transition-colors duration-150 hover:bg-zinc-800 active:bg-zinc-700 disabled:bg-zinc-200/70 disabled:text-zinc-400 disabled:shadow-none dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 dark:active:bg-zinc-300 dark:disabled:bg-white/[0.07] dark:disabled:text-zinc-500";
// 32px to look at, 40px to hit.
const ICON_BUTTON = cn(
  "relative flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
  FOCUS
);

/** The first `count` words of the demo, block by block. */
function firstWords(count: number) {
  let left = count;
  return DEMO_BLOCKS.flatMap((block) => {
    const words = block.text.split(" ");
    const text = words.slice(0, Math.max(0, left)).join(" ");
    left -= words.length;
    return text ? [{ ...block, text }] : [];
  });
}

/** Stands in for your model until you pass `versions`. */
function useDemo(active: boolean, still: boolean) {
  const [written, setWritten] = useState(0);
  const [versions, setVersions] = useState(DEMO_VERSIONS);
  const writing = active && written < DEMO_WORDS;

  useEffect(() => {
    if (!writing) {
      return;
    }
    const id = setTimeout(
      () => setWritten((n) => (still ? DEMO_WORDS : n + 1)),
      written === 0 ? 700 : WORD_MS
    );
    return () => clearTimeout(id);
  }, [writing, written, still]);

  return {
    writing: written < DEMO_WORDS,
    versions:
      written < DEMO_WORDS
        ? [{ ...DEMO_VERSIONS[0], blocks: firstWords(written) }]
        : versions,
    send: (prompt: string, blockId: string | null) => {
      const id = blockId ?? "sat";
      const first = DEMO_BLOCKS.find((b) => b.id === id)?.text ?? "";
      const change = DEMO_EDITS[id].text;
      setVersions((all) => {
        const blocks = (all.at(-1)?.blocks ?? DEMO_BLOCKS).map((b) =>
          b.id === id ? { ...b, text: b.text === change ? first : change } : b
        );
        return [...all, { prompt, blocks }];
      });
    },
    restore: (index: number) =>
      setVersions((all) => [
        ...all,
        {
          prompt: `Go back to version ${index + 1}`,
          blocks: all[index].blocks,
        },
      ]),
  };
}

/** The new text word by word, marking the words the old one didn't have. */
function compare(before: string | undefined, after: string) {
  const b = after.split(" ");
  if (before === undefined || before === after) {
    return b.map((text) => ({ text, fresh: false }));
  }
  const a = before.split(" ");
  const grid = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      grid[i][j] =
        a[i] === b[j]
          ? grid[i + 1][j + 1] + 1
          : Math.max(grid[i + 1][j], grid[i][j + 1]);
    }
  }
  let i = 0;
  return b.map((text, j) => {
    while (i < a.length && a[i] !== text && grid[i + 1][j] >= grid[i][j + 1]) {
      i++;
    }
    const kept = i < a.length && a[i] === text;
    if (kept) {
      i++;
    }
    return { text, fresh: !kept };
  });
}

export default function AIArtifact({
  title,
  versions: versionsProp,
  writing: writingProp = false,
  onSend,
  onRestore,
  placeholder = "Ask for a change",
  className,
  ...props
}: AIArtifactProps) {
  const still = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { once: true, amount: 0.3 });
  const isDemo = versionsProp === undefined;
  const demo = useDemo(isDemo && inView, still);
  const { versions, writing, name, send, restore } = isDemo
    ? { ...demo, name: title ?? DEMO_TITLE }
    : {
        versions: versionsProp,
        writing: writingProp,
        name: title ?? "Document",
        send: onSend,
        restore: onRestore,
      };

  // The version on show. Null follows the newest one.
  const [chosen, setChosen] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(true);
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const newest = versions.length - 1;
  const at = Math.min(chosen ?? newest, newest);
  const blocks = versions[at]?.blocks ?? [];
  const before = versions[at - 1]?.blocks;
  const pickedBlock = blocks.find((b) => b.id === picked);
  const part = pickedBlock ? (pickedBlock.title ?? "Opening") : null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: follows new messages
  useEffect(() => {
    log.current?.scrollTo({
      top: log.current.scrollHeight,
      behavior: still ? "auto" : "smooth",
    });
  }, [versions.length, still]);

  const show = (index: number) => {
    setChosen(index === newest ? null : index);
    setPicked(null);
    setOpen(true);
  };

  const pick = (id: string) => {
    if (writing) {
      return;
    }
    const next = picked === id ? null : id;
    setPicked(next);
    if (isDemo) {
      setDraft(next ? DEMO_EDITS[id].ask : "");
    }
    // Beside the document the field is in view, so it takes the focus. On a
    // phone the keyboard would cover what you just picked.
    if (next && (box.current?.clientWidth ?? 0) >= WIDE) {
      requestAnimationFrame(() =>
        field.current?.focus({ preventScroll: true })
      );
    }
  };

  const submit = () => {
    const text = draft.trim();
    if (!text || writing) {
      return;
    }
    send?.(text, picked);
    setDraft("");
    setPicked(null);
    setChosen(null);
    setOpen(true);
  };

  return (
    <div
      className={cn(
        "mx-auto h-[600px] w-full max-w-[940px] overflow-hidden rounded-[28px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      {...props}
    >
      <div className="@container relative flex h-full" ref={box}>
        <section
          aria-label="Chat"
          className={cn(
            "flex min-w-0 flex-col",
            open
              ? "@max-[580px]:hidden @min-[760px]:w-[320px] w-[236px] shrink-0"
              : "flex-1"
          )}
        >
          <div
            className="flex-1 space-y-4 overflow-y-auto px-5 pt-5 [scrollbar-width:thin]"
            ref={log}
          >
            {versions.map((v, i) => (
              <motion.div
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                className="space-y-3"
                initial={
                  i ? { opacity: 0, transform: "translateY(10px)" } : false
                }
                // biome-ignore lint/suspicious/noArrayIndexKey: versions only grow
                key={i}
                transition={{ duration: still ? 0 : 0.28, ease: EASE_OUT }}
              >
                <p className="ml-auto w-fit max-w-[85%] text-pretty rounded-[20px] rounded-br-md bg-zinc-100 px-4 py-2.5 text-[15px] leading-[22px] dark:bg-zinc-800">
                  {v.prompt}
                </p>
                <button
                  aria-pressed={i === at && open}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl p-3 text-left shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] transition-[background-color,box-shadow] duration-150 hover:bg-zinc-50 aria-pressed:bg-teal-50 aria-pressed:shadow-[inset_0_0_0_1px_rgb(13_148_136/0.22)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] dark:aria-pressed:bg-teal-400/10 dark:aria-pressed:shadow-[inset_0_0_0_1px_rgb(45_212_191/0.25)] dark:hover:bg-white/[0.04]",
                    FOCUS
                  )}
                  onClick={() => show(i)}
                  type="button"
                >
                  <FileText
                    aria-hidden="true"
                    className="size-5 shrink-0 text-teal-700 dark:text-teal-400"
                    strokeWidth={1.6}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px]">{name}</span>
                    <span className="block text-[13px] text-zinc-500 dark:text-zinc-400">
                      {i === newest && writing ? "Writing" : `Version ${i + 1}`}
                    </span>
                  </span>
                </button>
              </motion.div>
            ))}
          </div>
          <form
            className="p-3"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <Composer
              disabled={writing}
              draft={draft}
              field={field}
              onChange={setDraft}
              onUnpick={() => {
                setPicked(null);
                setDraft("");
                field.current?.focus({ preventScroll: true });
              }}
              part={part}
              placeholder={placeholder}
              still={still}
            />
          </form>
        </section>

        <AnimatePresence initial={false}>
          {open ? (
            <motion.section
              animate={{ opacity: 1, transform: "translateX(0px)" }}
              aria-label={name}
              className="@min-[580px]:m-2 @min-[580px]:ml-0 flex min-w-0 flex-1 flex-col @min-[580px]:rounded-[20px] @min-[580px]:bg-zinc-50 @min-[580px]:dark:bg-black/30"
              exit={{
                opacity: 0,
                transform: "translateX(24px)",
                transition: { duration: still ? 0 : 0.16 },
              }}
              initial={{ opacity: 0, transform: "translateX(24px)" }}
              transition={{ duration: still ? 0 : 0.3, ease: EASE_MOVE }}
            >
              <header className="flex h-14 shrink-0 items-center gap-1 pr-2.5 pl-4">
                <VersionTicks
                  at={at}
                  count={versions.length}
                  onValueChange={show}
                />
                <span className="ml-auto" />
                {at === newest || writing ? null : (
                  <button
                    className={cn(
                      "mr-1 h-8 whitespace-nowrap rounded-full px-3 text-[13px]",
                      INK,
                      FOCUS
                    )}
                    onClick={() => {
                      restore?.(at);
                      setChosen(null);
                    }}
                    type="button"
                  >
                    Use this one
                  </button>
                )}
                <CopyButton
                  text={[
                    name,
                    ...blocks.map((b) =>
                      [b.title, b.text].filter(Boolean).join("\n")
                    ),
                  ].join("\n\n")}
                />
                <button
                  aria-label="Close document"
                  className={ICON_BUTTON}
                  onClick={() => setOpen(false)}
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </header>
              <div className="flex-1 overflow-y-auto px-3 pb-8 [scrollbar-width:thin] sm:px-7">
                <h2 className="px-3 pt-3 pb-3 font-semibold text-[27px] leading-8 tracking-[-0.025em]">
                  {name}
                </h2>
                {blocks.map((block) => (
                  <Part
                    before={before?.find((b) => b.id === block.id)?.text}
                    block={block}
                    disabled={writing}
                    key={block.id}
                    onPick={() => pick(block.id)}
                    picked={picked === block.id}
                    still={still}
                    version={at}
                  />
                ))}
              </div>
              {/* On a phone the chat is behind the document, so the picked
                  part brings its own field. */}
              {part ? (
                <form
                  className="@min-[580px]:hidden p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                >
                  <Composer
                    disabled={writing}
                    draft={draft}
                    onChange={setDraft}
                    onUnpick={() => {
                      setPicked(null);
                      setDraft("");
                    }}
                    part={part}
                    placeholder={placeholder}
                    still={still}
                  />
                </form>
              ) : null}
            </motion.section>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** One part of the document. Pick it and the next change is about it. */
function Part({
  block,
  before,
  version,
  picked,
  disabled,
  still,
  onPick,
}: {
  block: ArtifactBlock;
  before?: string;
  version: number;
  picked: boolean;
  disabled: boolean;
  still: boolean;
  onPick: () => void;
}) {
  const words = useMemo(
    () => compare(before, block.text),
    [before, block.text]
  );
  return (
    <button
      aria-disabled={disabled}
      aria-pressed={picked}
      className={cn(
        "block w-full rounded-2xl px-3 py-2.5 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-teal-600/60 aria-pressed:bg-teal-100/70 dark:aria-pressed:bg-teal-400/10",
        disabled
          ? "cursor-default"
          : "hover:bg-zinc-950/[0.035] dark:hover:bg-white/[0.04]"
      )}
      onClick={onPick}
      type="button"
    >
      {block.title ? (
        <span className="mb-1 block font-medium text-[16px]">
          {block.title}
        </span>
      ) : null}
      <span className="block text-pretty text-[16px] text-zinc-600 leading-[26px] dark:text-zinc-300">
        {words.map((word, i) =>
          word.fresh ? (
            // Changed words arrive one after another, and keep a tint for as
            // long as this version is on show.
            // biome-ignore lint/suspicious/noArrayIndexKey: words in order
            <span key={`${version}-${i}`}>
              <motion.mark
                animate={{ opacity: 1, filter: "blur(0px)" }}
                className="rounded-[4px] bg-teal-200/60 px-px text-teal-950 dark:bg-teal-400/20 dark:text-teal-100"
                initial={still ? false : { opacity: 0, filter: "blur(4px)" }}
                transition={{ duration: 0.3, delay: Math.min(i, 40) * 0.022 }}
              >
                {word.text}
              </motion.mark>{" "}
            </span>
          ) : (
            `${word.text} `
          )
        )}
      </span>
    </button>
  );
}

function Composer({
  draft,
  part,
  placeholder,
  disabled,
  still,
  field,
  onChange,
  onUnpick,
}: {
  draft: string;
  part: string | null;
  placeholder: string;
  disabled: boolean;
  still: boolean;
  field?: ComponentProps<"input">["ref"];
  onChange: (text: string) => void;
  onUnpick: () => void;
}) {
  return (
    <div className="rounded-[22px] bg-zinc-100 p-1.5 dark:bg-white/[0.06]">
      <AnimatePresence initial={false}>
        {part ? (
          <motion.div
            animate={{ opacity: 1, height: "auto" }}
            className="overflow-hidden"
            exit={{ opacity: 0, height: 0 }}
            initial={{ opacity: 0, height: 0 }}
            transition={{ duration: still ? 0 : 0.18, ease: EASE_OUT }}
          >
            <span className="mb-1.5 ml-1 inline-flex h-7 max-w-[calc(100%-8px)] items-center gap-1 rounded-full bg-teal-100 pr-1 pl-2.5 text-[13px] text-teal-900 dark:bg-teal-400/15 dark:text-teal-200">
              <span className="truncate">{part}</span>
              <button
                aria-label={`Stop pointing at ${part}`}
                className="relative flex size-5 shrink-0 items-center justify-center rounded-full outline-none after:absolute after:-inset-2 hover:bg-teal-900/10 focus-visible:ring-2 focus-visible:ring-teal-600 dark:hover:bg-white/10"
                onClick={onUnpick}
                type="button"
              >
                <X className="size-3" />
              </button>
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="flex items-center gap-2">
        <input
          aria-label={placeholder}
          className="h-9 min-w-0 flex-1 bg-transparent pl-3 pointer-coarse:text-base text-[15px] caret-teal-600 outline-none placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          ref={field}
          value={draft}
        />
        <button
          aria-label="Send"
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            INK,
            FOCUS
          )}
          disabled={!draft.trim() || disabled}
          type="submit"
        >
          <ArrowUp className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** A tick for each version. Drag across them, or use the arrow keys. */
function VersionTicks({
  count,
  at,
  onValueChange,
}: {
  count: number;
  at: number;
  onValueChange: (at: number) => void;
}) {
  return (
    <div className="flex h-9 min-w-0 items-center gap-2.5 text-[14px]">
      <span className="whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-300">
        Version {at + 1}
        <span className="text-zinc-500 dark:text-zinc-400"> of {count}</span>
      </span>
      {count > 1 ? (
        <span className="relative flex h-9 min-w-0 items-center">
          <input
            aria-label="Version"
            aria-valuetext={`Version ${at + 1} of ${count}`}
            className="peer absolute inset-0 z-10 w-full cursor-ew-resize opacity-0"
            max={count - 1}
            min={0}
            onChange={(e) => onValueChange(Number(e.target.value))}
            step={1}
            type="range"
            value={at}
          />
          <span
            aria-hidden="true"
            className="flex min-w-0 items-center rounded-full px-1 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600"
          >
            {Array.from({ length: count }, (_, i) => (
              <span
                className="flex h-9 w-4 min-w-1 items-center justify-center"
                // biome-ignore lint/suspicious/noArrayIndexKey: ticks in order
                key={i}
              >
                <span
                  className={cn(
                    "w-[3px] rounded-full transition-[height,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                    i === at
                      ? "h-5 bg-teal-600 dark:bg-teal-400"
                      : "h-2.5 bg-zinc-300 dark:bg-zinc-600"
                  )}
                />
              </span>
            ))}
          </span>
        </span>
      ) : null}
    </div>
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
      aria-label={copied ? "Copied" : "Copy document"}
      className={ICON_BUTTON}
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

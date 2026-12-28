"use client";

/**
 * @author: @kokonutui
 * @description: AI Memory
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Check, X } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface MemoryItem {
  id: string;
  text: string;
  group: string;
  /** When it was saved, in words, e.g. "Today" or "Sep 12". */
  saved: string;
}

export interface MemoryChange {
  reply: string;
  /** A fact to save. With `replaces`, it takes the place of an older one. */
  memory?: { text: string; group: string; replaces?: string };
}

export interface AIMemoryProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /** Your saved memories, read once on mount. */
  initialMemories?: MemoryItem[];
  /** Messages offered as one-tap replies. */
  suggestions?: string[];
  /**
   * Answers a message and decides what to remember, from the memories in
   * the list. Return the change or a Promise of it; the line shows it
   * thinking until it resolves. Throw and it shows the error's message.
   * Demo when omitted.
   */
  remember?: (
    text: string,
    memories: MemoryItem[]
  ) => MemoryChange | Promise<MemoryChange>;
  /** A memory was saved. With `replaced`, it took that one's place. */
  onSave?: (memory: MemoryItem, replaced?: MemoryItem) => void;
  /** A memory was edited by hand. */
  onEdit?: (memory: MemoryItem) => void;
  /** A memory was forgotten, once its Undo has passed. */
  onForget?: (memory: MemoryItem) => void;
  className?: string;
}

interface Row extends MemoryItem {
  /** The fact this one just took the place of, struck out for a moment. */
  was?: string;
  fresh?: boolean;
}

type Note =
  | { kind: "thinking" }
  | { kind: "reply"; text: string; saved: boolean }
  | { kind: "error"; text: string }
  | { kind: "undo"; row: Row; index: number };

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FRESH_MS = 2600;
const STRIKE_MS = 900;
const UNDO_MS = 5000;
const REPLY_MS = 4200;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70";

const DEMO_MEMORIES: MemoryItem[] = [
  { id: "name", text: "Goes by Samantha", group: "About you", saved: "Aug 3" },
  { id: "city", text: "Lives in Berlin", group: "About you", saved: "Aug 3" },
  { id: "diet", text: "Eats fish, no meat", group: "Food", saved: "Sep 12" },
  { id: "spice", text: "Likes it very spicy", group: "Food", saved: "Sep 12" },
  { id: "run", text: "Runs on Sunday mornings", group: "Life", saved: "Oct 2" },
];

const DEMO_REPLIES: Record<string, MemoryChange> = {
  "I just moved to Lisbon": {
    reply: "Congrats! I'll plan around Lisbon from now on.",
    memory: { text: "Lives in Lisbon", group: "About you", replaces: "city" },
  },
  "I'm vegetarian now": {
    reply: "Noted. Vegetarian from here on, still spicy.",
    memory: { text: "Is vegetarian", group: "Food", replaces: "diet" },
  },
  "Please call me Sam": {
    reply: "Sure thing, Sam.",
    memory: { text: "Goes by Sam", group: "About you", replaces: "name" },
  },
  "My daughter starts school in September": {
    reply: "Exciting! I'll keep it in mind when we plan the autumn.",
    memory: {
      text: "Has a daughter starting school in September",
      group: "Life",
    },
  },
};

const demoRemember = (text: string): MemoryChange =>
  DEMO_REPLIES[text] ?? { reply: "Got it. Nothing in that to remember." };

const uid = () => `mem-${Math.random().toString(36).slice(2)}`;

const toItem = ({ was: _, fresh: __, ...item }: Row): MemoryItem => item;

const reasonOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Try again.";

/** Puts a fact in the list: over the one it replaces, or at the end. */
const place = (rows: Row[], next: Row, replaces?: string) => {
  const at = rows.findIndex((r) => r.id === replaces);
  if (at < 0) {
    return [...rows, next];
  }
  return rows.map((r, i) => (i === at ? { ...next, was: r.text } : r));
};

export default function AIMemory({
  title = "What I remember",
  initialMemories = DEMO_MEMORIES,
  suggestions = Object.keys(DEMO_REPLIES),
  remember = demoRemember,
  onSave,
  onEdit,
  onForget,
  className,
  ...props
}: AIMemoryProps) {
  const reduceMotion = useReducedMotion();
  const isDemo = remember === demoRemember;
  const [rows, setRows] = useState<Row[]>(initialMemories);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<Note | null>(null);
  const [used, setUsed] = useState<string[]>([]);
  const [enabled, setEnabled] = useState(true);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const forgetRef = useRef(onForget);
  forgetRef.current = onForget;
  /** Set once the person does something, so the demo stops typing for them. */
  const touched = useRef(false);

  const left = suggestions.filter((s) => !used.includes(s));
  const thinking = note?.kind === "thinking";

  // The line goes back to the suggestions once it has been read.
  useEffect(() => {
    if (note?.kind === "undo") {
      const id = setTimeout(() => {
        forgetRef.current?.(toItem(note.row));
        setNote(null);
      }, UNDO_MS);
      return () => clearTimeout(id);
    }
    if (note?.kind === "reply" && left.length > 0) {
      const id = setTimeout(() => setNote(null), REPLY_MS);
      return () => clearTimeout(id);
    }
  }, [note, left.length]);

  // Leaving before Undo does still forgets it.
  const noteRef = useRef(note);
  noteRef.current = note;
  useEffect(
    () => () => {
      const last = noteRef.current;
      if (last?.kind === "undo") {
        forgetRef.current?.(toItem(last.row));
      }
    },
    []
  );

  const freshId = rows.find((r) => r.fresh)?.id;
  useEffect(() => {
    if (!freshId) {
      return;
    }
    // Moves the list alone: scrollIntoView would scroll the page too.
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(
      `[data-memory="${CSS.escape(freshId)}"]`
    );
    if (list && row) {
      const box = list.getBoundingClientRect();
      const at = row.getBoundingClientRect();
      list.scrollTop +=
        Math.max(0, at.bottom - box.bottom) + Math.min(0, at.top - box.top);
    }
    const settle = (change: Partial<Row>) =>
      setRows((list) =>
        list.map((r) => (r.id === freshId ? { ...r, ...change } : r))
      );
    const strike = setTimeout(() => settle({ was: undefined }), STRIKE_MS);
    const cool = setTimeout(() => settle({ fresh: false }), FRESH_MS);
    return () => {
      clearTimeout(strike);
      clearTimeout(cool);
    };
  }, [freshId]);

  const land = ({ reply, memory }: MemoryChange) => {
    setNote({ kind: "reply", text: reply, saved: Boolean(memory) });
    if (!memory) {
      return;
    }
    const { text, group, replaces } = memory;
    const next: Row = { id: uid(), text, group, saved: "Today", fresh: true };
    const old = rows.find((r) => r.id === replaces);
    setRows((list) =>
      place(
        list.map((r) => ({ ...r, fresh: false, was: undefined })),
        next,
        replaces
      )
    );
    onSave?.(toItem(next), old && toItem(old));
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || thinking) {
      return;
    }
    if (note?.kind === "undo") {
      onForget?.(toItem(note.row));
    }
    setDraft("");
    setUsed((list) => [...list, text]);
    if (!enabled) {
      setNote({
        kind: "reply",
        text: "Memory is off, so I won't keep that.",
        saved: false,
      });
      return;
    }
    try {
      const change = remember(text, rows.map(toItem));
      if ("then" in change) {
        setNote({ kind: "thinking" });
        change.then(land, (e: unknown) =>
          setNote({ kind: "error", text: reasonOf(e) })
        );
      } else {
        land(change);
      }
    } catch (e) {
      setNote({ kind: "error", text: reasonOf(e) });
    }
  };

  useTypedDemo({
    active: isDemo && !reduceMotion,
    text: suggestions[0],
    touched,
    onType: setDraft,
    onSend: send,
  });

  const forget = (row: Row) => {
    if (note?.kind === "undo") {
      onForget?.(toItem(note.row));
    }
    const index = rows.findIndex((r) => r.id === row.id);
    setRows((list) => list.filter((r) => r.id !== row.id));
    setNote({ kind: "undo", row, index });
    // The pressed button left with its row, so focus goes to Undo.
    if (document.activeElement?.matches(":focus-visible")) {
      requestAnimationFrame(() => undoRef.current?.focus());
    }
  };

  const restore = () => {
    if (note?.kind !== "undo") {
      return;
    }
    const { row, index } = note;
    setRows((list) => list.toSpliced(index, 0, { ...row, fresh: false }));
    setNote(null);
    inputRef.current?.focus({ preventScroll: true });
  };

  const edit = (row: Row, text: string) => {
    const next = { ...row, text, saved: "Today" };
    setRows((list) => list.map((r) => (r.id === row.id ? next : r)));
    onEdit?.(toItem(next));
  };

  const stopDemo = () => {
    touched.current = true;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "mx-auto w-full max-w-[440px] rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
        onKeyDownCapture={stopDemo}
        onPointerDownCapture={stopDemo}
      >
        <header className="flex h-12 items-center gap-2 pr-3 pl-4">
          <h2 className="font-medium text-[15px] text-zinc-950 dark:text-white">
            {title}
          </h2>
          <Switch on={enabled} onToggle={() => setEnabled((on) => !on)} />
        </header>

        {/* A fixed height, so the card never moves as facts come and go. */}
        <ul
          className={cn(
            "h-[264px] overflow-y-auto overscroll-contain transition-opacity duration-200 [scrollbar-width:none]",
            !enabled && "opacity-45"
          )}
          ref={listRef}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {rows.map((row) => (
              <MemoryRow
                key={row.id}
                onEdit={(text) => edit(row, text)}
                onForget={() => forget(row)}
                row={row}
              />
            ))}
          </AnimatePresence>
        </ul>

        <div className="relative mt-1 h-11">
          <AnimatePresence initial={false}>
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-0 flex items-center"
              exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
              initial={{ opacity: 0, y: 4 }}
              key={note?.kind ?? "suggestions"}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              {note ? (
                <NoteLine note={note} onUndo={restore} undoRef={undoRef} />
              ) : (
                <Suggestions items={left} onPick={send} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <form
          className="mt-1 flex items-center gap-2 rounded-full bg-zinc-100 py-1.5 pr-1.5 pl-4 transition-shadow duration-150 focus-within:shadow-[0_0_0_1.5px_rgb(0_0_0/0.5)] dark:bg-zinc-800 dark:focus-within:shadow-[0_0_0_1.5px_rgb(255_255_255/0.5)]"
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
        >
          <input
            aria-label="Tell it something about you"
            className="h-9 min-w-0 flex-1 bg-transparent text-[15px] text-zinc-950 outline-none placeholder:text-zinc-500 dark:text-white dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Tell it something about you"
            ref={inputRef}
            value={draft}
          />
          <button
            aria-label="Send"
            className={cn(
              "relative flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-opacity duration-150 after:absolute after:-inset-1 disabled:opacity-25 dark:bg-white dark:text-zinc-900",
              FOCUS
            )}
            disabled={!draft.trim() || thinking}
            type="submit"
          >
            <ArrowUp aria-hidden="true" className="size-4" />
          </button>
        </form>
      </div>
    </MotionConfig>
  );
}

/** Types the first suggestion and sends it, once, unless someone steps in. */
function useTypedDemo({
  active,
  text,
  touched,
  onType,
  onSend,
}: {
  active: boolean;
  text: string | undefined;
  touched: React.RefObject<boolean>;
  onType: (text: string) => void;
  onSend: (text: string) => void;
}) {
  const [typed, setTyped] = useState(0);
  const sendRef = useRef(onSend);
  sendRef.current = onSend;

  useEffect(() => {
    if (!(active && text) || touched.current || typed > text.length) {
      return;
    }
    const waits = { first: 1400, last: 500, next: 45 };
    let wait = waits.next;
    if (typed === 0) {
      wait = waits.first;
    } else if (typed === text.length) {
      wait = waits.last;
    }
    const id = setTimeout(() => {
      if (touched.current) {
        return;
      }
      if (typed === text.length) {
        sendRef.current(text);
      } else {
        onType(text.slice(0, typed + 1));
      }
      setTyped((n) => n + 1);
    }, wait);
    return () => clearTimeout(id);
  }, [active, text, typed, touched, onType]);
}

function Suggestions({
  items,
  onPick,
}: {
  items: string[];
  onPick: (text: string) => void;
}) {
  return (
    <div className="flex w-full gap-1.5 overflow-x-auto px-2 py-1 [mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)] [scrollbar-width:none]">
      {items.map((text) => (
        <button
          className={cn(
            "relative h-8 shrink-0 rounded-full px-3 text-[13px] text-zinc-600 ring-1 ring-zinc-950/10 ring-inset transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1 last:mr-8 hover:bg-zinc-950/[0.04] hover:text-zinc-950 dark:text-zinc-300 dark:ring-white/10 dark:hover:bg-white/[0.06] dark:hover:text-white",
            FOCUS
          )}
          key={text}
          onClick={() => onPick(text)}
          type="button"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function NoteLine({
  note,
  undoRef,
  onUndo,
}: {
  note: Note;
  undoRef: React.RefObject<HTMLButtonElement | null>;
  onUndo: () => void;
}) {
  if (note.kind === "thinking") {
    return (
      <output className="flex items-center gap-1 px-4">
        <span className="sr-only">Thinking</span>
        {[0, 1, 2].map((i) => (
          <motion.span
            animate={{ opacity: [0.25, 1, 0.25] }}
            className="size-1.5 rounded-full bg-zinc-400"
            key={i}
            transition={{
              duration: 1,
              repeat: Number.POSITIVE_INFINITY,
              delay: i * 0.15,
            }}
          />
        ))}
      </output>
    );
  }
  if (note.kind === "undo") {
    return (
      <output className="flex w-full items-center gap-2 pr-2 pl-4 text-[14px] text-zinc-600 dark:text-zinc-300">
        <span className="min-w-0 flex-1 truncate">
          Forgot “{note.row.text}”
        </span>
        <button
          className={cn(
            "relative h-8 shrink-0 rounded-full px-3 font-medium text-zinc-950 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-950/[0.05] dark:text-white dark:hover:bg-white/[0.08]",
            FOCUS
          )}
          onClick={onUndo}
          ref={undoRef}
          type="button"
        >
          Undo
        </button>
      </output>
    );
  }
  const failed = note.kind === "error";
  return (
    <output
      className={cn(
        "line-clamp-2 text-pretty px-4 text-[14px] leading-5",
        failed
          ? "text-red-600 dark:text-red-400"
          : "text-zinc-700 dark:text-zinc-200"
      )}
    >
      {note.text}
    </output>
  );
}

function MemoryRow({
  row,
  onEdit,
  onForget,
  ref,
}: {
  row: Row;
  onEdit: (text: string) => void;
  onForget: () => void;
  ref?: React.Ref<HTMLLIElement>;
}) {
  const [value, setValue] = useState<string | null>(null);
  const textRef = useRef<HTMLButtonElement>(null);
  const editing = value !== null;

  const finish = (save: boolean, refocus: boolean) => {
    const text = value?.trim();
    setValue(null);
    if (save && text && text !== row.text) {
      onEdit(text);
    }
    if (refocus) {
      requestAnimationFrame(() => textRef.current?.focus());
    }
  };

  return (
    <motion.li
      animate={{ opacity: 1 }}
      className="group/mem relative"
      data-memory={row.id}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      initial={{ opacity: row.was ? 1 : 0 }}
      layout="position"
      ref={ref}
      transition={{ duration: 0.26, ease: EASE_OUT }}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-[18px] bg-emerald-500/[0.12] transition-opacity dark:bg-emerald-400/[0.14]",
          row.fresh ? "opacity-100 duration-200" : "opacity-0 duration-700"
        )}
      />
      <div className="relative flex min-h-[52px] items-center gap-2 pr-2 pl-4">
        {editing ? (
          <input
            aria-label="Edit memory"
            autoFocus
            className="-mx-2 h-9 min-w-0 flex-1 rounded-[12px] bg-zinc-100 px-2 text-[15px] text-zinc-950 outline-none ring-2 ring-zinc-900/70 dark:bg-zinc-800 dark:text-white dark:ring-white/70 [@media(pointer:coarse)]:text-base"
            onBlur={() => finish(true, false)}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) {
                return;
              }
              if (event.key === "Enter") {
                event.preventDefault();
                finish(true, true);
              } else if (event.key === "Escape") {
                finish(false, true);
              }
            }}
            value={value}
          />
        ) : (
          <button
            aria-label={`${row.text}. Edit`}
            className={cn(
              "-mx-2 grid min-h-10 min-w-0 flex-1 cursor-text items-center rounded-[12px] px-2 py-1 text-left text-[15px] text-zinc-950 leading-5 dark:text-white",
              FOCUS
            )}
            onClick={() => setValue(row.text)}
            ref={textRef}
            type="button"
          >
            <AnimatePresence initial={Boolean(row.was)}>
              {row.was ? (
                <Struck key="was" text={row.was} />
              ) : (
                <motion.span
                  animate={{ opacity: 1, y: 0 }}
                  className="text-pretty [grid-area:1/1]"
                  initial={row.fresh ? { opacity: 0, y: 8 } : false}
                  key={row.text}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                >
                  {row.text}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        )}
        <span className="relative flex h-9 w-14 shrink-0 items-center justify-end">
          {row.fresh ? (
            <Check
              aria-label="Just saved"
              className="mr-2 size-4 text-emerald-700 dark:text-emerald-400"
            />
          ) : (
            <span className="pr-2 text-[13px] text-zinc-500 transition-opacity duration-150 group-focus-within/mem:opacity-0 group-hover/mem:opacity-0 dark:text-zinc-400 [@media(hover:none)]:hidden">
              {row.saved}
            </span>
          )}
          <button
            aria-label={`Forget “${row.text}”`}
            className={cn(
              "absolute right-0 flex size-9 items-center justify-center rounded-full text-zinc-500 opacity-0 transition-[opacity,background-color,color] duration-150 after:absolute after:-inset-0.5 hover:bg-zinc-950/[0.06] hover:text-zinc-950 focus-visible:opacity-100 group-hover/mem:opacity-100 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white [@media(hover:none)]:opacity-100",
              row.fresh && "pointer-events-none invisible",
              FOCUS
            )}
            onClick={onForget}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </span>
      </div>
    </motion.li>
  );
}

/** The old fact, struck out from left to right before the new one lands. */
function Struck({ text }: { text: string }) {
  return (
    <motion.span
      animate={{ opacity: 1 }}
      className="[grid-area:1/1]"
      exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
      initial={{ opacity: 1 }}
    >
      <motion.span
        animate={{ backgroundSize: "100% 1.5px" }}
        className="bg-[linear-gradient(currentColor,currentColor)] bg-[position:0_55%] bg-no-repeat text-zinc-500 dark:text-zinc-400"
        initial={{ backgroundSize: "0% 1.5px" }}
        transition={{ duration: 0.38, ease: EASE_OUT, delay: 0.12 }}
      >
        {text}
      </motion.span>
    </motion.span>
  );
}

function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      aria-checked={on}
      aria-label="Remember things about you"
      className={cn(
        "relative ml-auto h-6 w-10 rounded-full transition-colors duration-200 after:absolute after:-inset-2",
        on ? "bg-emerald-600" : "bg-zinc-300 dark:bg-zinc-600",
        FOCUS
      )}
      onClick={onToggle}
      role="switch"
      type="button"
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          on && "translate-x-4"
        )}
      />
    </button>
  );
}

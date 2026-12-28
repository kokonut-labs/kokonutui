"use client";

import { Check, Pencil } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationControls,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface EditableTitleProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onInput"> {
  value?: string;
  defaultValue?: string;
  /** Called once, when the new name is kept. */
  onValueChange?: (name: string) => void;
  /** Called on every keystroke, and with the old name when it is put back. */
  onDraftChange?: (name: string) => void;
  /** Shown while the field is empty. An empty name is never kept. */
  placeholder?: string;
  /** What is being named, for screen readers: "Rename page". */
  thing?: string;
  as?: "h1" | "h2" | "h3";
  maxLength?: number;
}

const EASE = [0.23, 1, 0.32, 1] as const;
const SPACES = /(\s+)/;
const LINE_BREAKS = /\s*\n\s*/g;
/** The words and the field share this, so nothing moves when one becomes the other. */
const BOX =
  "col-start-1 row-start-1 min-w-0 whitespace-pre-wrap break-words py-[0.08em] pr-[1.15em] pl-[0.28em] text-left";

/** Where in the text a click landed, so the caret goes there. */
function offsetAt(x: number, y: number, within: Node) {
  const doc = document as Document & {
    caretPositionFromPoint?: (
      x: number,
      y: number
    ) => { offsetNode: Node; offset: number } | null;
  };
  const spot = doc.caretPositionFromPoint?.(x, y);
  if (spot) {
    return within.contains(spot.offsetNode) ? spot.offset : null;
  }
  const range = document.caretRangeFromPoint?.(x, y);
  return range && within.contains(range.startContainer)
    ? range.startOffset
    : null;
}

/** The old name coming back: what never changed stays, the rest drops in. */
function PutBack({ name, keep }: { name: string; keep: number }) {
  let at = 0;
  return name.split(SPACES).map((word) => {
    const start = at;
    at += word.length;
    if (at <= keep || !word.trim()) {
      return <span key={start}>{word}</span>;
    }
    return (
      <span className="whitespace-nowrap" key={start}>
        {Array.from(word).map((letter, i) => {
          const index = start + i;
          return (
            <motion.span
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className="inline-block"
              initial={
                index < keep
                  ? false
                  : { opacity: 0, y: "-0.35em", filter: "blur(4px)" }
              }
              key={index}
              transition={{
                duration: 0.32,
                ease: EASE,
                delay: Math.min(index - keep, 24) * 0.014,
              }}
            >
              {letter}
            </motion.span>
          );
        })}
      </span>
    );
  });
}

function sharedStart(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) {
    i += 1;
  }
  return i;
}

/** A name you rename by clicking it. Enter keeps it, Escape brings the old one back. */
export default function EditableTitle({
  value,
  defaultValue = "Summer in Lisbon",
  onValueChange,
  onDraftChange,
  placeholder = "Untitled",
  thing = "page",
  as: Heading = "h2",
  maxLength = 80,
  className,
  ...props
}: EditableTitleProps) {
  const [own, setOwn] = useState(defaultValue);
  const name = value ?? own;
  const [draft, setDraft] = useState<string | null>(null);
  const [back, setBack] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const caret = useRef<number | null>(null);
  /** Set by a key, so focus goes back to the title and not to wherever a click went. */
  const byKey = useRef(false);
  const closing = useRef(false);
  const pencil = useAnimationControls();
  const editing = draft !== null;

  useLayoutEffect(() => {
    if (editing) {
      closing.current = false;
      const input = field.current;
      input?.focus({ preventScroll: true });
      if (caret.current === null) {
        input?.select();
      } else {
        input?.setSelectionRange(caret.current, caret.current);
      }
    } else if (byKey.current) {
      byKey.current = false;
      button.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  useEffect(() => {
    if (saved) {
      const timer = setTimeout(() => setSaved(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [saved]);
  useEffect(() => {
    if (back !== null) {
      const timer = setTimeout(() => setBack(null), 750);
      return () => clearTimeout(timer);
    }
  }, [back]);

  const open = (event: MouseEvent) => {
    // A key press has no position: select the whole name instead.
    caret.current =
      event.detail > 0 && words.current && back === null
        ? offsetAt(event.clientX, event.clientY, words.current)
        : null;
    setBack(null);
    setSaved(false);
    setDraft(name);
  };

  const close = (keep: boolean) => {
    if (draft === null || closing.current) {
      return;
    }
    closing.current = true;
    const next = draft.trim();
    if (keep && next && next !== name) {
      setOwn(next);
      setSaved(true);
      onValueChange?.(next);
    } else if (draft !== name) {
      setBack(sharedStart(draft, name));
      onDraftChange?.(name);
    }
    setDraft(null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      byKey.current = true;
      close(event.key === "Enter");
    }
  };

  const mark = (
    <span className="relative inline-block h-0 w-0">
      <span className="absolute bottom-[-0.02em] left-[0.24em] block size-[0.62em]">
        <AnimatePresence initial={false}>
          {saved ? (
            <motion.span
              animate={{ opacity: 1 }}
              className="absolute inset-0 text-emerald-600 dark:text-emerald-400"
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              initial={{ opacity: 1 }}
              key="saved"
            >
              <motion.span
                animate={{ clipPath: "inset(-10% -10% -10% 0%)" }}
                className="block size-full"
                initial={{ clipPath: "inset(-10% 100% -10% 0%)" }}
                transition={{ duration: 0.3, ease: EASE, delay: 0.05 }}
              >
                <Check
                  absoluteStrokeWidth
                  className="size-full"
                  strokeWidth={3}
                />
              </motion.span>
            </motion.span>
          ) : (
            <motion.span
              animate={{ opacity: 1 }}
              className={cn(
                "absolute inset-0 transition-colors duration-150",
                editing
                  ? "text-orange-600 dark:text-orange-400"
                  : "text-zinc-300 group-hover:text-zinc-500 dark:text-zinc-600 dark:group-hover:text-zinc-400"
              )}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ opacity: 0 }}
              key="pencil"
            >
              {/* The tip stays on the line while the pencil writes. */}
              <motion.span
                animate={pencil}
                className="block size-full origin-bottom-left"
              >
                <Pencil className="size-full" strokeWidth={2.2} />
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </span>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div {...props} className={cn("-ml-[0.28em] max-w-full", className)}>
        <Heading className="m-0 grid w-fit max-w-full text-[length:inherit] leading-[inherit]">
          {editing ? (
            <>
              <span
                aria-hidden
                className={cn(
                  BOX,
                  "rounded-[0.32em] bg-orange-50 shadow-[0_0_0_2px_var(--color-orange-300)] dark:bg-orange-400/10 dark:shadow-[0_0_0_2px_var(--color-orange-400)]"
                )}
              >
                <span className="text-transparent">{draft || placeholder}</span>
                {mark}
              </span>
              <textarea
                aria-label={`Name of this ${thing}`}
                autoComplete="off"
                className={cn(
                  BOX,
                  "w-0 min-w-full resize-none overflow-hidden bg-transparent text-[length:inherit] text-inherit leading-[inherit] tracking-[inherit] caret-orange-600 outline-none [font:inherit] selection:bg-orange-200 placeholder:text-zinc-400 dark:caret-orange-400 dark:placeholder:text-zinc-500 dark:selection:bg-orange-400/40"
                )}
                enterKeyHint="done"
                maxLength={maxLength}
                onBlur={() => close(true)}
                onChange={(event) => {
                  const next = event.target.value.replace(LINE_BREAKS, " ");
                  setDraft(next);
                  onDraftChange?.(next);
                  pencil.stop();
                  pencil.start({
                    rotate: [0, next.length % 2 ? 14 : -10, 0],
                    y: [0, "-6%", 0],
                    transition: { duration: 0.18, ease: "easeOut" },
                  });
                }}
                onKeyDown={onKeyDown}
                placeholder={placeholder}
                ref={field}
                rows={1}
                spellCheck={false}
                value={draft}
              />
            </>
          ) : (
            <button
              className={cn(
                BOX,
                "group cursor-text rounded-[0.32em] outline-none transition-[background-color] duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 dark:hover:bg-white/[0.07]"
              )}
              onClick={open}
              ref={button}
              type="button"
            >
              <span className="sr-only">Rename {thing}: </span>
              <span className="select-text" ref={words}>
                {back === null ? name : <PutBack keep={back} name={name} />}
              </span>
              {mark}
            </button>
          )}
        </Heading>
        <span aria-live="polite" className="sr-only">
          {saved ? "Renamed" : ""}
        </span>
      </div>
    </MotionConfig>
  );
}

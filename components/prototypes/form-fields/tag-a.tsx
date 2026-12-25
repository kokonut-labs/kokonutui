"use client";

import { Check, CornerDownLeft, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ClipboardEvent,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SPLIT = /[,;\n\t]+/;

export interface Tag {
  label: string;
  color: string;
}

const COLORS = [
  "#f97316",
  "#8b5cf6",
  "#10b981",
  "#0ea5e9",
  "#f43f5e",
  "#64748b",
  "#14b8a6",
  "#d946ef",
];

const LIBRARY: Tag[] = [
  { label: "Bug", color: "#f43f5e" },
  { label: "Onboarding", color: "#8b5cf6" },
  { label: "Billing", color: "#10b981" },
  { label: "Mobile", color: "#0ea5e9" },
  { label: "Design", color: "#d946ef" },
  { label: "Performance", color: "#f97316" },
  { label: "Documentation", color: "#64748b" },
  { label: "Security", color: "#14b8a6" },
];

export interface TagInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  defaultValue?: Tag[];
  /** Tags that already exist, offered while typing. */
  suggestions?: Tag[];
  onValueChange?: (tags: Tag[]) => void;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Labels you type. The text is already a tag while you write it, drawn in
 * outline; Enter fills it in, and Backspace melts the last one back to text.
 */
export default function TagInput({
  label = "Labels",
  defaultValue = LIBRARY.slice(0, 3),
  suggestions = LIBRARY,
  onValueChange,
  className,
  ...props
}: TagInputProps) {
  const [tags, setTags] = useState(defaultValue);
  const [known, setKnown] = useState(suggestions);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  // The tag someone typed twice: it nods instead of being added again.
  const [twice, setTwice] = useState<{ label: string; n: number } | null>(null);
  const reduceMotion = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const query = text.trim();
  const matches = known
    .filter(
      (tag) =>
        !tags.some((item) => same(item.label, tag.label)) &&
        tag.label.toLowerCase().includes(query.toLowerCase())
    )
    .slice(0, 4);
  const exact = known.find((tag) => same(tag.label, query));
  const fresh: Tag = {
    label: query,
    color: COLORS[known.length % COLORS.length],
  };
  const options = query && !exact ? [...matches, fresh] : matches;
  const draftColor = (options[at] ?? exact ?? fresh).color;

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const save = (next: Tag[]) => {
    setTags(next);
    onValueChange?.(next);
  };

  const add = (incoming: Tag[]) => {
    const next = [...tags];
    const library = [...known];
    for (const tag of incoming) {
      if (!tag.label) {
        continue;
      }
      if (next.some((item) => same(item.label, tag.label))) {
        setTwice({ label: tag.label, n: (twice?.n ?? 0) + 1 });
        continue;
      }
      let kept = library.find((item) => same(item.label, tag.label));
      if (!kept) {
        kept = {
          label: tag.label,
          color: COLORS[library.length % COLORS.length],
        };
        library.push(kept);
      }
      next.push(kept);
    }
    setKnown(library);
    save(next);
    setText("");
    setAt(0);
  };

  const commit = (key: string) => {
    const choice = key === "," ? (exact ?? fresh) : options[at];
    const tag = tags.find((item) => same(item.label, query)) ?? choice;
    if (tag) {
      add([tag]);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if ((event.key === "Enter" || event.key === ",") && (query || open)) {
      event.preventDefault();
      commit(event.key);
    } else if (event.key === "Backspace" && text === "" && tags.length > 0) {
      event.preventDefault();
      const last = tags.at(-1) as Tag;
      save(tags.slice(0, -1));
      setText(last.label);
      setAt(0);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setAt((at + step + options.length) % Math.max(1, options.length));
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const parts = event.clipboardData.getData("text").split(SPLIT);
    if (parts.length > 1) {
      event.preventDefault();
      add(parts.map((part) => ({ label: part.trim(), color: "" })));
    }
  };

  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.35, bounce: 0.15 } as const);

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <label
        className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
        htmlFor={id}
      >
        {label}
      </label>
      <div
        className="mt-2.5 overflow-hidden rounded-[22px] border border-zinc-200 bg-white transition-[border-color,box-shadow] duration-150 focus-within:border-zinc-400 focus-within:ring-4 focus-within:ring-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-within:border-zinc-600 dark:focus-within:ring-white/5"
        ref={rootRef}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: clicking the empty part of the field focuses its input */}
        <div
          className="flex min-h-[104px] cursor-text flex-wrap content-start gap-2 p-3"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              event.preventDefault();
              inputRef.current?.focus();
            }
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((tag) => {
              const nod = twice && same(twice.label, tag.label) ? twice.n : 0;
              return (
                <motion.span
                  animate={{
                    opacity: 1,
                    scale: 1,
                    x: nod && !reduceMotion ? [0, -4, 4, -2, 0] : 0,
                  }}
                  className="flex h-9 items-center gap-2 rounded-xl bg-zinc-100 pr-1 pl-3 font-medium text-[14px] text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                  exit={{ opacity: 0, transition: { duration: 0.08 } }}
                  initial={{ opacity: 1, scale: 1 }}
                  key={tag.label}
                  layout={reduceMotion ? false : "position"}
                  transition={{ layout: spring, x: { duration: 0.3 } }}
                >
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  />
                  {tag.label}
                  <button
                    aria-label={`Remove ${tag.label}`}
                    className="relative flex size-7 items-center justify-center rounded-lg text-zinc-500 outline-none transition-colors duration-150 after:absolute after:-inset-1 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-50"
                    onClick={() => {
                      save(tags.filter((item) => item !== tag));
                      inputRef.current?.focus();
                    }}
                    type="button"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                </motion.span>
              );
            })}
          </AnimatePresence>
          {/* The tag being written: same shape, only outlined. */}
          <span
            className={cn(
              "relative flex h-9 min-w-24 items-center gap-2 rounded-xl border border-dashed pr-3 pl-3 font-medium pointer-fine:text-[14px] text-[16px]",
              query ? "border-(--draft)" : "border-transparent"
            )}
            style={{ "--draft": draftColor } as CSSProperties}
          >
            {query && (
              <span className="size-2.5 rounded-full border-(--draft) border-2" />
            )}
            <span className="relative">
              <span className="invisible whitespace-pre">
                {text || (tags.length > 0 ? "Add another" : "Add a label")}
              </span>
              <input
                aria-activedescendant={
                  open && options[at] ? `${id}-option-${at}` : undefined
                }
                aria-autocomplete="list"
                aria-controls={`${id}-list`}
                aria-expanded={open}
                autoComplete="off"
                className="absolute inset-0 w-full bg-transparent font-medium text-zinc-900 outline-none placeholder:font-normal placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400"
                data-1p-ignore
                id={id}
                onChange={(event) => {
                  setText(event.target.value);
                  setOpen(true);
                  setAt(0);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
                onPaste={onPaste}
                placeholder={tags.length > 0 ? "Add another" : "Add a label"}
                ref={inputRef}
                role="combobox"
                spellCheck={false}
                value={text}
              />
            </span>
          </span>
        </div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              animate={{
                height: Math.max(1, options.length) * 44 + 17,
                opacity: 1,
              }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.22, ease: EASE_OUT }}
            >
              <div
                aria-label="Labels"
                className="border-zinc-200 border-t p-2 dark:border-zinc-800"
                id={`${id}-list`}
                role="listbox"
              >
                {options.map((tag, i) => {
                  const isNew = tag === fresh;
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the input above handles the keys
                    <div
                      aria-selected={i === at}
                      className={cn(
                        "flex h-11 cursor-pointer items-center gap-3 rounded-[14px] px-3 text-[15px] text-zinc-900 dark:text-zinc-100",
                        i === at && "bg-zinc-100 dark:bg-zinc-800"
                      )}
                      id={`${id}-option-${i}`}
                      key={isNew ? "new" : tag.label}
                      onClick={() => {
                        add([tag]);
                        inputRef.current?.focus();
                      }}
                      onMouseDown={(event) => event.preventDefault()}
                      onPointerMove={() => i !== at && setAt(i)}
                      role="option"
                      tabIndex={-1}
                    >
                      <span
                        className={cn(
                          "size-2.5 rounded-full",
                          isNew && "border-2 bg-transparent"
                        )}
                        style={
                          isNew
                            ? { borderColor: tag.color }
                            : { backgroundColor: tag.color }
                        }
                      />
                      <span className="flex-1 truncate">
                        {isNew ? `Create “${tag.label}”` : tag.label}
                      </span>
                      {i === at && (
                        <CornerDownLeft
                          aria-hidden
                          className="size-4 text-zinc-400"
                        />
                      )}
                    </div>
                  );
                })}
                {options.length === 0 && (
                  <p className="flex h-11 items-center gap-2 px-3 text-[15px] text-zinc-500 dark:text-zinc-400">
                    <Check aria-hidden className="size-4" />
                    {query ? "Already added" : "Every label is on"}
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <span aria-live="polite" className="sr-only">
        {tags.length} labels
      </span>
    </div>
  );
}

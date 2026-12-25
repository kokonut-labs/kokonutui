"use client";

/**
 * @author: @dorianbaffier
 * @description: Editable Breadcrumb
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Copy, CornerDownLeft, Folder } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** Folder names; a folder with nothing inside is an empty object. */
export interface PathTree {
  [name: string]: PathTree;
}

export interface EditableBreadcrumbProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  tree?: PathTree;
  /** The current folder, such as "assets/icons". */
  value?: string;
  defaultValue?: string;
  onValueChange?: (path: string) => void;
}

const DEFAULT_TREE: PathTree = {
  assets: {
    brand: { logos: {}, colors: {} },
    icons: { app: {}, social: {} },
    photos: { 2025: {}, 2026: { lisbon: {}, seoul: {} } },
  },
  invoices: { paid: {}, pending: {} },
  exports: {},
  uploads: { avatars: {}, documents: {} },
};

const split = (path: string) => path.split("/").filter(Boolean);

function find(tree: PathTree, names: string[]) {
  let at: PathTree | undefined = tree;
  for (const name of names) {
    at = at?.[name];
  }
  return at;
}

/** What the text after the last slash could become. */
function complete(tree: PathTree, text: string) {
  const cut = text.lastIndexOf("/") + 1;
  const parent = text.slice(0, cut);
  const typed = text.slice(cut);
  const folder = find(tree, split(parent)) ?? {};
  const partial = typed.toLowerCase();
  return {
    parent,
    typed,
    options: Object.keys(folder).filter((name) =>
      name.toLowerCase().startsWith(partial)
    ),
  };
}

const TEXT = "font-mono text-[16px] tracking-normal sm:text-[13px]";
const ICON_BUTTON =
  "relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 outline-none transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 dark:focus-visible:ring-zinc-500";

/** The path at rest: folders to click, on a field that opens for typing. */
function Crumbs({
  names,
  editRef,
  onEdit,
  onOpen,
}: {
  names: string[];
  editRef: RefObject<HTMLButtonElement | null>;
  onEdit: () => void;
  onOpen: (path: string) => void;
}) {
  return (
    <div
      className={cn("relative flex h-full min-w-0 flex-1 items-center", TEXT)}
    >
      <button
        aria-label="Edit path"
        className="absolute -inset-y-0 -right-1 -left-9 cursor-text rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset dark:focus-visible:ring-zinc-500"
        onClick={onEdit}
        ref={editRef}
        type="button"
      />
      {/* The names sit where the field's text will be, letter for letter. */}
      <ol className="pointer-events-none relative flex min-w-0 items-center">
        {names.map((name, i) => {
          const to = names.slice(0, i + 1).join("/");
          const last = i === names.length - 1;
          return (
            <li className="flex min-w-0 items-center" key={to}>
              <button
                aria-current={last ? "page" : undefined}
                className={cn(
                  "pointer-events-auto relative min-w-0 cursor-pointer truncate rounded-md outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400",
                  last
                    ? "text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 underline decoration-transparent underline-offset-4 hover:text-zinc-900 hover:decoration-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-50"
                )}
                onClick={() => (last ? onEdit() : onOpen(to))}
                type="button"
              >
                {name}
              </button>
              <span className="text-zinc-400 dark:text-zinc-600">/</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The path as text, with the rest of the likely folder in grey after it. */
function PathField({
  draft,
  ghost,
  listId,
  activeId,
  expanded,
  missing,
  onBlur,
  onChange,
  onComplete,
  onMove,
  onSubmit,
  onClose,
}: {
  draft: string;
  ghost: string;
  listId: string;
  activeId?: string;
  expanded: boolean;
  missing: boolean;
  onBlur: () => void;
  onChange: (text: string) => void;
  /** Takes the suggestion, when there is one. */
  onComplete?: () => void;
  onMove: (step: 1 | -1) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) {
      return;
    }
    const atEnd = e.currentTarget.selectionStart === draft.length;
    const completes =
      (e.key === "Tab" && !e.shiftKey) || (e.key === "ArrowRight" && atEnd);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      onMove(e.key === "ArrowDown" ? 1 : -1);
    } else if (onComplete && completes) {
      e.preventDefault();
      onComplete();
    } else if (e.key === "Enter") {
      e.preventDefault();
      onSubmit();
    } else if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    }
  };

  return (
    <div className={cn("relative h-full min-w-0 flex-1", TEXT)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre"
      >
        <span className="invisible">{draft}</span>
        <span className="text-zinc-400 dark:text-zinc-500">{ghost}</span>
      </div>
      <input
        aria-activedescendant={activeId}
        aria-autocomplete="both"
        aria-controls={listId}
        aria-expanded={expanded}
        aria-invalid={missing || undefined}
        aria-label="Path"
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        autoFocus
        className={cn(
          "absolute inset-0 w-full bg-transparent text-zinc-900 outline-none dark:text-zinc-50",
          TEXT
        )}
        enterKeyHint="go"
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => {
          const end = e.currentTarget.value.length;
          e.currentTarget.setSelectionRange(end, end);
        }}
        onKeyDown={onKeyDown}
        role="combobox"
        spellCheck={false}
        value={draft}
      />
    </div>
  );
}

function CopyPath({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      aria-label={copied ? "Copied" : "Copy path"}
      className={ICON_BUTTON}
      onClick={() => {
        navigator.clipboard
          .writeText(path)
          .then(() => setCopied(true))
          .catch(() => undefined);
      }}
      type="button"
    >
      {copied ? (
        <Check
          aria-hidden
          className="size-4 text-emerald-600 dark:text-emerald-400"
          strokeWidth={2}
        />
      ) : (
        <Copy aria-hidden className="size-4" strokeWidth={1.75} />
      )}
    </button>
  );
}

/** The folders the text could still become. */
function Suggestions({
  tree,
  parent,
  typed,
  options,
  pick,
  missing,
  listId,
  onAccept,
  onPoint,
}: {
  tree: PathTree;
  parent: string;
  typed: string;
  options: string[];
  pick?: string;
  missing: boolean;
  listId: string;
  onAccept: (name: string) => void;
  onPoint: (index: number) => void;
}) {
  return (
    <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-2xl bg-white p-1 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04),0_16px_40px_-12px_rgba(0,0,0,0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_16px_40px_-12px_rgba(0,0,0,0.8)]">
      <div id={listId} role="listbox">
        {options.map((name, i) => {
          const inside = Object.keys(
            find(tree, [...split(parent), name]) ?? {}
          ).length;
          return (
            <div
              aria-selected={name === pick}
              className={cn(
                "flex h-9 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-[13px]",
                name === pick
                  ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-600 dark:text-zinc-400"
              )}
              id={`${listId}-${i}`}
              key={name}
              onPointerDown={(e) => {
                // Keeps the caret in the field.
                e.preventDefault();
                onAccept(name);
              }}
              onPointerMove={() => onPoint(i)}
              role="option"
              tabIndex={-1}
            >
              <Folder aria-hidden className="size-4" strokeWidth={1.75} />
              <span className="flex-1 truncate font-mono">
                <span className="font-semibold">
                  {name.slice(0, typed.length)}
                </span>
                {name.slice(typed.length)}
              </span>
              <span className="text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
                {inside ? `${inside} inside` : "Empty"}
              </span>
            </div>
          );
        })}
      </div>
      {options.length === 0 ? (
        <p className="px-2.5 py-2 text-[13px] text-zinc-500 dark:text-zinc-400">
          {missing
            ? `No folder starts with “${typed}”`
            : "Nothing inside. Press Enter to open it."}
        </p>
      ) : null}
    </div>
  );
}

/**
 * A breadcrumb you can type in. Click a folder to go up, or click the empty
 * space and the same text becomes a path field that completes as you type.
 */
export default function EditableBreadcrumb({
  tree = DEFAULT_TREE,
  value,
  defaultValue = "assets/photos/2026",
  onValueChange,
  className,
  ...props
}: EditableBreadcrumbProps) {
  const [inner, setInner] = useState(defaultValue);
  const path = value ?? inner;
  const names = split(path);
  const [draft, setDraft] = useState<string | null>(null);
  /** The highlighted folder, or -1 before anything is typed or arrowed to. */
  const [active, setActive] = useState(-1);
  const editing = draft !== null;
  const fieldRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const listId = useId();

  const { parent, typed, options } = useMemo(
    () => complete(tree, draft ?? ""),
    [draft, tree]
  );
  const pick = options[typed === "" ? active : Math.max(active, 0)];
  const ghost = editing && pick ? pick.slice(typed.length) : "";
  const missing = editing && options.length === 0 && typed !== "";

  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false;
      fieldRef.current?.focus();
    }
  }, [editing]);

  const go = (to: string) => {
    const next = split(to).join("/");
    if (next !== path) {
      setInner(next);
      onValueChange?.(next);
    }
  };

  const edit = () => {
    setActive(-1);
    setDraft(path ? `${path}/` : "");
  };

  const close = () => {
    refocus.current = true;
    setDraft(null);
  };

  const move = (step: 1 | -1) => {
    const n = options.length;
    if (n) {
      const from = typed === "" ? active : Math.max(active, 0);
      setActive(from < 0 && step < 0 ? n - 1 : (from + step + n) % n);
    }
  };

  const accept = (name: string) => {
    setDraft(`${parent}${name}/`);
    setActive(-1);
  };

  const submit = () => {
    if (!missing) {
      // An empty last part means "stay in this folder".
      go(pick ? `${parent}${pick}` : parent);
      close();
    }
  };

  return (
    <nav
      aria-label="Breadcrumb"
      {...props}
      className={cn("relative w-full max-w-lg", className)}
    >
      <div
        className={cn(
          "flex h-11 items-center gap-1 rounded-2xl bg-white pr-2 pl-3.5 transition-shadow duration-150 dark:bg-zinc-900",
          editing
            ? "shadow-[0_0_0_1.5px_var(--color-zinc-900)] dark:shadow-[0_0_0_1.5px_var(--color-zinc-300)]"
            : "shadow-[0_0_0_1px_rgba(0,0,0,0.1)] hover:shadow-[0_0_0_1px_rgba(0,0,0,0.2)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)] dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.24)]",
          missing &&
            "shadow-[0_0_0_1.5px_var(--color-red-600)] dark:shadow-[0_0_0_1.5px_var(--color-red-500)]"
        )}
      >
        <Folder
          aria-hidden
          className="mr-1.5 size-4 shrink-0 text-zinc-500 dark:text-zinc-400"
          strokeWidth={1.75}
        />
        {editing ? (
          <PathField
            activeId={pick ? `${listId}-${options.indexOf(pick)}` : undefined}
            draft={draft}
            expanded={options.length > 0}
            ghost={ghost}
            listId={listId}
            missing={missing}
            onBlur={() => setDraft(null)}
            onChange={(text) => {
              setDraft(text);
              setActive(-1);
            }}
            onClose={close}
            onComplete={pick ? () => accept(pick) : undefined}
            onMove={move}
            onSubmit={submit}
          />
        ) : (
          <Crumbs editRef={fieldRef} names={names} onEdit={edit} onOpen={go} />
        )}
        {editing ? (
          <span className="flex size-7 items-center justify-center text-zinc-400 dark:text-zinc-500">
            <CornerDownLeft aria-hidden className="size-4" strokeWidth={1.75} />
          </span>
        ) : (
          <CopyPath path={path} />
        )}
      </div>
      {editing ? (
        <Suggestions
          listId={listId}
          missing={missing}
          onAccept={accept}
          onPoint={setActive}
          options={options}
          parent={parent}
          pick={pick}
          tree={tree}
          typed={typed}
        />
      ) : null}
    </nav>
  );
}

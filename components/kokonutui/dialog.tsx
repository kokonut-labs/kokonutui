"use client";

/**
 * @author: @dorianbaffier
 * @description: Dialog
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, Redo2, Undo2, X } from "lucide-react";
import { motion } from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FieldChange {
  id: string;
  label: string;
  from: string;
  to: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const STEP_MS = 90;
const SETTLE_MS = 380;

export interface UnsavedChangesDialogProps
  extends Omit<ComponentProps<typeof Dialog.Popup>, "children" | "title"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  changes: FieldChange[];
  title?: string;
  /** Called with the changes to keep. An empty list means nothing was kept. */
  onLeave?: (kept: FieldChange[]) => void;
}

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  changes,
  title = "Save before you go?",
  onLeave,
  className,
  ...props
}: UnsavedChangesDialogProps) {
  const [dropped, setDropped] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const timers = useRef<number[]>([]);
  const saveRef = useRef<HTMLButtonElement>(null);
  const kept = changes.filter((change) => !dropped.includes(change.id));

  useEffect(() => {
    if (open) {
      setDropped([]);
      setLeaving(false);
    }
    return () => {
      for (const timer of timers.current) {
        window.clearTimeout(timer);
      }
      timers.current = [];
    };
  }, [open]);

  const toggle = (id: string) =>
    setDropped((list) =>
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id]
    );

  // Each line goes back to its old value in turn, then the dialog closes.
  const discard = () => {
    setLeaving(true);
    kept.forEach((change, index) => {
      timers.current.push(
        window.setTimeout(
          () => setDropped((list) => [...list, change.id]),
          index * STEP_MS
        )
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          onLeave?.([]);
          onOpenChange(false);
        },
        kept.length * STEP_MS + SETTLE_MS
      )
    );
  };

  let saveLabel = "Leave";
  if (kept.length > 0 && !leaving) {
    saveLabel = `Save ${kept.length} ${kept.length === 1 ? "change" : "changes"}`;
  }

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/60" />
        <Dialog.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_24px_56px_-16px_rgb(0_0_0/0.3)] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_24px_56px_-16px_rgb(0_0_0/0.8)]",
            className
          )}
          initialFocus={saveRef}
          {...props}
        >
          <div className="px-4 pt-4 pb-4">
            <Dialog.Title className="font-semibold text-base tracking-[-0.01em]">
              {title}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              You edited {changes.length}{" "}
              {changes.length === 1 ? "field" : "fields"} on this page.
            </Dialog.Description>
          </div>

          <ul className="rounded-2xl bg-zinc-50 px-4 dark:bg-zinc-800/50">
            {changes.map((change) => {
              const off = dropped.includes(change.id);
              return (
                <li
                  className="flex items-center gap-3 border-zinc-200/70 border-b py-3 last:border-b-0 dark:border-zinc-700/50"
                  key={change.id}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {change.label}
                    </p>
                    <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm">
                      <span
                        className={cn(
                          "relative min-w-0 max-w-full shrink truncate transition-colors duration-200",
                          off
                            ? "text-zinc-900 dark:text-zinc-100"
                            : "text-zinc-500 dark:text-zinc-400"
                        )}
                      >
                        {change.from}
                        <motion.span
                          animate={{ scaleX: off ? 0 : 1 }}
                          aria-hidden="true"
                          className="absolute inset-x-0 top-1/2 h-px origin-left bg-current"
                          initial={false}
                          transition={{ duration: 0.25, ease: EASE_OUT }}
                        />
                      </span>
                      <motion.span
                        animate={
                          off
                            ? { opacity: 0, x: -10, filter: "blur(3px)" }
                            : { opacity: 1, x: 0, filter: "blur(0px)" }
                        }
                        aria-hidden={off}
                        className="flex min-w-0 shrink items-center gap-1.5"
                        initial={false}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      >
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3 shrink-0 text-zinc-400 dark:text-zinc-500"
                        />
                        <span className="truncate font-medium">
                          {change.to}
                        </span>
                      </motion.span>
                    </p>
                  </div>
                  <button
                    aria-label={
                      off
                        ? `Keep the new ${change.label.toLowerCase()}`
                        : `Undo ${change.label.toLowerCase()}`
                    }
                    className="relative grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-200/70 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                    disabled={leaving}
                    onClick={() => toggle(change.id)}
                    type="button"
                  >
                    {off ? (
                      <Redo2 aria-hidden="true" className="size-4" />
                    ) : (
                      <Undo2 aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2 p-2 pt-4 max-[400px]:gap-1">
            <button
              className="mr-auto h-9 rounded-xl px-3 font-medium text-red-600 text-sm transition-colors duration-150 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50 disabled:hover:bg-transparent max-[400px]:px-2 dark:text-red-400 dark:hover:bg-red-500/10"
              disabled={leaving || kept.length === 0}
              onClick={discard}
              type="button"
            >
              Discard<span className="max-[400px]:sr-only"> all</span>
            </button>
            <Dialog.Close className="h-9 whitespace-nowrap rounded-xl px-3 font-medium text-sm text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 max-[400px]:px-2 dark:text-zinc-300 dark:hover:bg-zinc-800">
              Keep editing
            </Dialog.Close>
            <button
              className="h-9 whitespace-nowrap rounded-xl bg-zinc-900 px-3.5 font-medium text-sm text-white tabular-nums transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 disabled:opacity-60 max-[400px]:px-3 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
              disabled={leaving}
              onClick={() => {
                onLeave?.(kept);
                onOpenChange(false);
              }}
              ref={saveRef}
              type="button"
            >
              {saveLabel}
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const LABELS = { name: "Workspace name", url: "Address", zone: "Time zone" };
type Field = keyof typeof LABELS;
const FIELDS = Object.keys(LABELS) as Field[];
const SAVED = { name: "Fieldwork", url: "fieldwork", zone: "Seoul, GMT+9" };
const EDITED = {
  name: "Fieldwork Studio",
  url: "fieldwork-studio",
  zone: "Bangkok, GMT+7",
};

/** A settings card that asks before it closes with edits in it. */
export default function DialogDemo({
  className,
  ...props
}: Omit<ComponentProps<"div">, "children">) {
  const [saved, setSaved] = useState(SAVED);
  const [draft, setDraft] = useState(EDITED);
  const [open, setOpen] = useState(false);
  const changes = FIELDS.filter((field) => saved[field] !== draft[field]).map(
    (field) => ({
      id: field,
      label: LABELS[field],
      from: saved[field],
      to: draft[field],
    })
  );

  return (
    <div
      className={cn(
        "w-full max-w-sm rounded-3xl bg-white p-5 text-left text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.06)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between">
        <p className="font-semibold text-sm">Workspace settings</p>
        <button
          aria-label="Close settings"
          className="relative -m-1 grid size-8 place-items-center rounded-lg text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          onClick={() => (changes.length ? setOpen(true) : setDraft(EDITED))}
          type="button"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {FIELDS.map((field) => (
          <label className="block" key={field}>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {LABELS[field]}
            </span>
            <input
              className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-transparent px-3 text-base outline-none transition-colors duration-150 focus:border-zinc-400 sm:text-sm dark:border-zinc-700 dark:focus:border-zinc-500"
              onChange={(event) =>
                setDraft({ ...draft, [field]: event.target.value })
              }
              value={draft[field]}
            />
          </label>
        ))}
      </div>
      <UnsavedChangesDialog
        changes={changes}
        onLeave={(kept) => {
          const next = { ...saved };
          for (const change of kept) {
            next[change.id as Field] = change.to;
          }
          setSaved(next);
          setDraft(next);
        }}
        onOpenChange={setOpen}
        open={open}
      />
    </div>
  );
}

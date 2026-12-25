"use client";

import { Menu } from "@base-ui/react/menu";
import {
  Check,
  ChevronRight,
  Copy,
  Ellipsis,
  FileText,
  Folder,
  Link2,
  type LucideIcon,
  Trash2,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface MenuAction {
  id: string;
  label: string;
  icon?: LucideIcon;
  shortcut?: string;
  /** Said by the row itself once it's done, before the menu closes. */
  done?: string;
  /** Asks this in the same row first. A second press goes ahead. */
  confirm?: string;
  /** Opens a second menu. */
  items?: { id: string; label: string }[];
  /** Draws a line above the row. */
  separated?: boolean;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DONE_FOR = 850;
const POPUP =
  "origin-(--transform-origin) rounded-2xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] outline-none transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]";
const ITEM =
  "relative flex h-9 cursor-default select-none items-center gap-2.5 rounded-[10px] px-2.5 text-sm outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-800";

function Row({
  action,
  state,
}: {
  action: MenuAction;
  state: "idle" | "armed" | "done";
}) {
  const Icon = state === "done" ? Check : action.icon;
  let label = action.label;
  if (state === "armed") {
    label = action.confirm ?? label;
  } else if (state === "done") {
    label = action.done ?? label;
  }
  return (
    <>
      <span className="relative grid size-4 shrink-0 place-items-center">
        <AnimatePresence initial={false}>
          <motion.span
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            className={cn(
              "absolute inset-0",
              state === "idle" && !action.confirm
                ? "text-zinc-500 dark:text-zinc-400"
                : "text-current"
            )}
            exit={{ opacity: 0, scale: 0.7, filter: "blur(2px)" }}
            initial={{ opacity: 0, scale: 0.7, filter: "blur(2px)" }}
            key={state === "done" ? "done" : "icon"}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            {Icon && <Icon aria-hidden="true" className="size-4" />}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="relative h-5 min-w-0 flex-1 overflow-hidden leading-5">
        <AnimatePresence initial={false}>
          <motion.span
            animate={{ y: 0, opacity: 1 }}
            className="absolute inset-0 truncate"
            exit={{ y: -16, opacity: 0 }}
            initial={{ y: 16, opacity: 0 }}
            key={label}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {label}
          </motion.span>
        </AnimatePresence>
      </span>
      {action.shortcut && state === "idle" && (
        <span className="text-xs text-zinc-400 dark:text-zinc-500">
          {action.shortcut}
        </span>
      )}
      {state === "armed" && (
        <span className="font-medium text-xs">Press again</span>
      )}
      {action.items && state === "idle" && (
        <ChevronRight
          aria-hidden="true"
          className="-mr-0.5 size-4 text-zinc-400 dark:text-zinc-500"
        />
      )}
    </>
  );
}

export interface DropdownMenuProps {
  actions: MenuAction[];
  /** Names the trigger for screen readers. */
  label: string;
  /** Called with the action, and the item picked in its second menu. */
  onAction?: (id: string, item?: string) => void;
}

export function DropdownMenu({ actions, label, onAction }: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const finish = (action: MenuAction, item?: string) => {
    onAction?.(action.id, item);
    if (!action.done) {
      setOpen(false);
      return;
    }
    setDone(action.id);
    timer.current = window.setTimeout(() => setOpen(false), DONE_FOR);
  };

  const press = (action: MenuAction) => {
    if (done) {
      return;
    }
    if (action.confirm && armed !== action.id) {
      setArmed(action.id);
      return;
    }
    finish(action);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Menu.Root
        onOpenChange={setOpen}
        onOpenChangeComplete={(next) => {
          if (!next) {
            window.clearTimeout(timer.current);
            setArmed(null);
            setDone(null);
          }
        }}
        open={open}
      >
        <Menu.Trigger
          aria-label={label}
          className="relative grid size-8 place-items-center rounded-[10px] text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 data-popup-open:bg-zinc-100 data-popup-open:text-zinc-900 dark:text-zinc-400 dark:data-popup-open:bg-zinc-800 dark:data-popup-open:text-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end" className="z-50" sideOffset={6}>
            <Menu.Popup className={cn(POPUP, "w-60")}>
              {actions.map((action) => {
                let state: "idle" | "armed" | "done" = "idle";
                if (done === action.id) {
                  state = "done";
                } else if (armed === action.id) {
                  state = "armed";
                }
                const line = action.separated && (
                  <Menu.Separator className="mx-2.5 my-1.5 h-px bg-zinc-100 dark:bg-zinc-800" />
                );
                if (action.items) {
                  return (
                    <div key={action.id}>
                      {line}
                      <Menu.SubmenuRoot>
                        <Menu.SubmenuTrigger
                          className={cn(
                            ITEM,
                            "data-popup-open:bg-zinc-100 dark:data-popup-open:bg-zinc-800"
                          )}
                        >
                          <Row action={action} state={state} />
                        </Menu.SubmenuTrigger>
                        <Menu.Portal>
                          <Menu.Positioner
                            alignOffset={-6}
                            className="z-50"
                            sideOffset={8}
                          >
                            <Menu.Popup className={cn(POPUP, "w-44")}>
                              {action.items.map((item) => (
                                <Menu.Item
                                  className={ITEM}
                                  key={item.id}
                                  onClick={() => onAction?.(action.id, item.id)}
                                >
                                  <Folder
                                    aria-hidden="true"
                                    className="size-4 text-zinc-500 dark:text-zinc-400"
                                  />
                                  {item.label}
                                </Menu.Item>
                              ))}
                            </Menu.Popup>
                          </Menu.Positioner>
                        </Menu.Portal>
                      </Menu.SubmenuRoot>
                    </div>
                  );
                }
                return (
                  <div key={action.id}>
                    {line}
                    <Menu.Item
                      className={cn(
                        ITEM,
                        action.confirm &&
                          "text-red-600 data-highlighted:bg-red-50 dark:text-red-400 dark:data-highlighted:bg-red-500/10",
                        state === "armed" &&
                          "bg-red-600 text-white data-highlighted:bg-red-600 dark:bg-red-600 dark:text-white dark:data-highlighted:bg-red-600",
                        "transition-[background-color,color] duration-0 data-armed:duration-150"
                      )}
                      closeOnClick={false}
                      data-armed={state === "armed" || undefined}
                      onBlur={() => setArmed(null)}
                      onClick={() => press(action)}
                    >
                      <Row action={action} state={state} />
                    </Menu.Item>
                  </div>
                );
              })}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </MotionConfig>
  );
}

const ACTIONS: MenuAction[] = [
  {
    id: "link",
    label: "Copy link",
    icon: Link2,
    shortcut: "⌘L",
    done: "Link copied",
  },
  { id: "duplicate", label: "Duplicate", icon: Copy, shortcut: "⌘D" },
  {
    id: "move",
    label: "Move to",
    icon: Folder,
    items: [
      { id: "Clients", label: "Clients" },
      { id: "Archive", label: "Archive" },
      { id: "Personal", label: "Personal" },
    ],
  },
  {
    id: "delete",
    label: "Delete",
    icon: Trash2,
    confirm: "Delete it?",
    separated: true,
  },
];

const FILES = [
  { id: "a", name: "Lease renewal", where: "Studio" },
  { id: "b", name: "Spring lookbook", where: "Clients" },
  { id: "c", name: "Invoice 0142", where: "Clients" },
];

export function MenuAnswersDemo() {
  const [files, setFiles] = useState(FILES);
  const act = (file: (typeof FILES)[number], id: string, item?: string) => {
    if (id === "delete") {
      setFiles((list) => list.filter((entry) => entry.id !== file.id));
    } else if (id === "move" && item) {
      setFiles((list) =>
        list.map((entry) =>
          entry.id === file.id ? { ...entry, where: item } : entry
        )
      );
    } else if (id === "duplicate") {
      setFiles((list) =>
        list.flatMap((entry) =>
          entry.id === file.id
            ? [
                entry,
                { ...entry, id: `${entry.id}+`, name: `${entry.name} copy` },
              ]
            : [entry]
        )
      );
    }
  };
  return (
    <ul className="w-full max-w-sm rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.06)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
      <AnimatePresence initial={false}>
        {files.map((file) => (
          <motion.li
            animate={{ height: 56, opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            key={file.id}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            <div className="flex h-14 items-center gap-3 pr-2 pl-3">
              <FileText
                aria-hidden="true"
                className="size-4 shrink-0 text-zinc-400"
              />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate font-medium text-sm">{file.name}</p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {file.where}
                </p>
              </div>
              <DropdownMenu
                actions={ACTIONS}
                label={`Actions for ${file.name}`}
                onAction={(id, item) => act(file, id, item)}
              />
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
      {files.length < FILES.length && (
        <li className="px-3 py-2">
          <button
            className="rounded text-xs text-zinc-500 underline underline-offset-4 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
            onClick={() => setFiles(FILES)}
            type="button"
          >
            Bring the files back
          </button>
        </li>
      )}
    </ul>
  );
}

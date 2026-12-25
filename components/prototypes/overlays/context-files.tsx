"use client";

import { ContextMenu } from "@base-ui/react/context-menu";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Tag = "red" | "orange" | "green" | "blue" | "violet";

export interface DeskFile {
  id: string;
  name: string;
  kind: "folder" | "doc" | "image";
  tags: Tag[];
}

const TAGS: { id: Tag; label: string; dot: string }[] = [
  { id: "red", label: "Red", dot: "bg-red-500" },
  { id: "orange", label: "Orange", dot: "bg-orange-500" },
  { id: "green", label: "Green", dot: "bg-emerald-500" },
  { id: "blue", label: "Blue", dot: "bg-sky-500" },
  { id: "violet", label: "Violet", dot: "bg-violet-500" },
];

const FILES: DeskFile[] = [
  { id: "1", name: "Lookbook", kind: "folder", tags: ["orange"] },
  { id: "2", name: "Lease", kind: "doc", tags: [] },
  { id: "3", name: "Storefront", kind: "image", tags: ["green", "blue"] },
  { id: "4", name: "Budget", kind: "doc", tags: [] },
];

const SPRING = { type: "spring", duration: 0.4, bounce: 0.15 } as const;
const ITEM =
  "flex h-8 cursor-default select-none items-center justify-between rounded-[10px] px-2.5 text-sm outline-none data-highlighted:bg-zinc-100 data-disabled:text-zinc-400 dark:data-disabled:text-zinc-600 dark:data-highlighted:bg-zinc-800";
const LINE = "mx-2.5 my-1.5 h-px bg-zinc-100 dark:bg-zinc-800";

function Icon({ kind }: { kind: DeskFile["kind"] }) {
  if (kind === "folder") {
    return (
      <svg aria-hidden="true" className="h-12 w-14" viewBox="0 0 56 48">
        <path
          d="M4 11a5 5 0 0 1 5-5h11.2a5 5 0 0 1 3.6 1.5l2 2A5 5 0 0 0 29.4 11H47a5 5 0 0 1 5 5v4H4z"
          fill="#4ba3dc"
        />
        <rect fill="#6fc0f2" height="27" rx="5" width="48" x="4" y="15" />
        <path d="M9 15.500h38" stroke="#fff" strokeOpacity=".45" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" className="h-12 w-14" viewBox="0 0 56 48">
      <path
        d="M14 6a3 3 0 0 1 3-3h15l10 10v29a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z"
        fill="#fff"
        stroke="#000"
        strokeOpacity=".14"
      />
      <path d="M32 3v7a3 3 0 0 0 3 3h7z" fill="#e4e4e7" />
      {kind === "image" ? (
        <>
          <rect fill="#fde7d3" height="18" rx="2" width="20" x="18" y="20" />
          <circle cx="32.5" cy="25.5" fill="#f97316" r="2.5" />
          <path
            d="m18 36 6-7 5 5 3-3 6 5v0a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2z"
            fill="#b45326"
          />
        </>
      ) : (
        <path
          d="M19 21h18M19 26h18M19 31h11"
          stroke="#a1a1aa"
          strokeLinecap="round"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

export function ContextFilesDemo() {
  const [files, setFiles] = useState(FILES);
  const [target, setTarget] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ file: DeskFile; at: number } | null>(
    null
  );
  const count = useRef(10);
  const pending = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const file = files.find((entry) => entry.id === target);

  useEffect(() => {
    if (renaming) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [renaming]);

  const aim = (event: MouseEvent<HTMLElement>) => {
    const tile = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-file]"
    );
    setTarget(tile?.dataset.file ?? null);
  };

  const add = (from: DeskFile, name: string) => {
    count.current += 1;
    return { ...from, id: String(count.current), name };
  };

  const duplicate = () => {
    if (!file) {
      return;
    }
    setFiles((list) =>
      list.flatMap((entry) =>
        entry.id === file.id ? [entry, add(entry, `${entry.name} 2`)] : [entry]
      )
    );
  };

  const remove = () => {
    if (!file) {
      return;
    }
    setRemoved({ file, at: files.indexOf(file) });
    setFiles((list) => list.filter((entry) => entry.id !== file.id));
  };

  const putBack = () => {
    if (!removed) {
      return;
    }
    setFiles((list) => list.toSpliced(removed.at, 0, removed.file));
    setRemoved(null);
  };

  const finishRename = (name: string) => {
    const next = name.trim();
    if (next) {
      setFiles((list) =>
        list.map((entry) =>
          entry.id === renaming ? { ...entry, name: next } : entry
        )
      );
    }
    setRenaming(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <ContextMenu.Root
        onOpenChange={(next) => {
          setOpen(next);
          setHint(null);
        }}
        onOpenChangeComplete={(next) => {
          if (!next && pending.current) {
            const id = pending.current;
            pending.current = null;
            // The menu hands focus back first; the field takes it after that.
            requestAnimationFrame(() => setRenaming(id));
          }
        }}
      >
        <ContextMenu.Trigger
          className="block min-h-64 w-full max-w-md select-none rounded-3xl bg-white p-4 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.06)] [-webkit-touch-callout:none] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
          onContextMenuCapture={aim}
          onTouchStartCapture={(event) =>
            aim(event as unknown as MouseEvent<HTMLElement>)
          }
        >
          <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4">
            <AnimatePresence initial={false} mode="popLayout">
              {files.map((entry) => {
                const active = open && entry.id === target;
                return (
                  <motion.li
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.8,
                      transition: { duration: 0.15 },
                    }}
                    initial={{ opacity: 0, scale: 0.8 }}
                    key={entry.id}
                    layout="position"
                    transition={SPRING}
                  >
                    <div
                      className="flex flex-col items-center rounded-2xl px-1 pt-3 pb-2"
                      data-file={entry.id}
                    >
                      <button
                        aria-haspopup="menu"
                        aria-label={`${entry.name}, ${entry.kind}`}
                        className={cn(
                          "rounded-xl p-1.5 transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-500",
                          active && "bg-zinc-100 dark:bg-zinc-800"
                        )}
                        onDoubleClick={() => setRenaming(entry.id)}
                        type="button"
                      >
                        <Icon kind={entry.kind} />
                      </button>
                      <span className="mt-1 flex h-6 max-w-full items-center gap-1 text-xs">
                        <span className="flex -space-x-1">
                          <AnimatePresence initial={false}>
                            {TAGS.filter((tag) =>
                              entry.tags.includes(tag.id)
                            ).map((tag) => (
                              <motion.span
                                animate={{ scale: 1, opacity: 1 }}
                                className={cn(
                                  "size-2 rounded-full shadow-[0_0_0_1px_white] dark:shadow-[0_0_0_1px_#18181b]",
                                  tag.dot
                                )}
                                exit={{ scale: 0, opacity: 0 }}
                                initial={{ scale: 0, opacity: 0 }}
                                key={tag.id}
                                layout
                                transition={SPRING}
                              />
                            ))}
                          </AnimatePresence>
                        </span>
                        {renaming === entry.id ? (
                          <input
                            aria-label="File name"
                            className="h-6 w-20 rounded-md bg-white px-1.5 text-center text-base shadow-[0_0_0_2px_#0ea5e9] outline-none sm:text-xs dark:bg-zinc-950"
                            defaultValue={entry.name}
                            onBlur={(event) => finishRename(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.currentTarget.blur();
                              } else if (event.key === "Escape") {
                                event.currentTarget.value = entry.name;
                                event.currentTarget.blur();
                              }
                            }}
                            ref={inputRef}
                          />
                        ) : (
                          <span
                            className={cn(
                              "truncate rounded-md px-1 py-0.5",
                              active && "bg-sky-600 text-white"
                            )}
                          >
                            {entry.name}
                          </span>
                        )}
                      </span>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner className="z-50">
            <ContextMenu.Popup className="w-52 origin-(--transform-origin) rounded-2xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] outline-none transition-opacity duration-100 data-ending-style:opacity-0 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]">
              {file ? (
                <>
                  <ContextMenu.Item className={ITEM}>Open</ContextMenu.Item>
                  <ContextMenu.Item
                    className={ITEM}
                    onClick={() => {
                      pending.current = file.id;
                    }}
                  >
                    Rename
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                      ↵
                    </span>
                  </ContextMenu.Item>
                  <ContextMenu.Item className={ITEM} onClick={duplicate}>
                    Duplicate
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                      ⌘D
                    </span>
                  </ContextMenu.Item>
                  <ContextMenu.Separator className={LINE} />
                  <ContextMenu.Group
                    className="px-1 pb-0.5"
                    onMouseLeave={() => setHint(null)}
                  >
                    <div className="flex justify-between">
                      {TAGS.map((tag) => {
                        const on = file.tags.includes(tag.id);
                        return (
                          <ContextMenu.CheckboxItem
                            aria-label={`Tag ${tag.label}`}
                            checked={on}
                            className="group grid size-9 place-items-center rounded-full outline-none"
                            closeOnClick={false}
                            key={tag.id}
                            onCheckedChange={() =>
                              setFiles((list) =>
                                list.map((entry) =>
                                  entry.id === file.id
                                    ? {
                                        ...entry,
                                        tags: on
                                          ? entry.tags.filter(
                                              (id) => id !== tag.id
                                            )
                                          : [...entry.tags, tag.id],
                                      }
                                    : entry
                                )
                              )
                            }
                            onFocus={() => setHint(tag.label)}
                            onMouseEnter={() => setHint(tag.label)}
                          >
                            <span
                              className={cn(
                                "grid size-[18px] place-items-center rounded-full transition-[scale] duration-150 ease-out group-data-highlighted:scale-[1.3]",
                                tag.dot
                              )}
                            >
                              <motion.svg
                                animate={{ opacity: on ? 1 : 0 }}
                                aria-hidden="true"
                                className="size-3"
                                fill="none"
                                initial={false}
                                transition={{ duration: 0.12 }}
                                viewBox="0 0 12 12"
                              >
                                <path
                                  d="m3 6.3 2 2 4-4.4"
                                  stroke="#fff"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="1.8"
                                />
                              </motion.svg>
                            </span>
                          </ContextMenu.CheckboxItem>
                        );
                      })}
                    </div>
                    <p
                      aria-hidden="true"
                      className="px-1.5 text-xs text-zinc-500 dark:text-zinc-400"
                    >
                      {hint ? `Tag ${hint.toLowerCase()}` : "Tags"}
                    </p>
                  </ContextMenu.Group>
                  <ContextMenu.Separator className={LINE} />
                  <ContextMenu.Item
                    className={cn(
                      ITEM,
                      "text-red-600 data-highlighted:bg-red-50 dark:text-red-400 dark:data-highlighted:bg-red-500/10"
                    )}
                    onClick={remove}
                  >
                    Move to bin
                  </ContextMenu.Item>
                </>
              ) : (
                <>
                  <ContextMenu.Item
                    className={ITEM}
                    onClick={() => {
                      const folder = add(
                        { id: "", name: "", kind: "folder", tags: [] },
                        "New folder"
                      );
                      setFiles((list) => [...list, folder]);
                      pending.current = folder.id;
                    }}
                  >
                    New folder
                  </ContextMenu.Item>
                  <ContextMenu.Item
                    className={ITEM}
                    onClick={() =>
                      setFiles((list) =>
                        list.toSorted((a, b) => a.name.localeCompare(b.name))
                      )
                    }
                  >
                    Sort by name
                  </ContextMenu.Item>
                  <ContextMenu.Separator className={LINE} />
                  <ContextMenu.Item
                    className={ITEM}
                    disabled={!removed}
                    onClick={putBack}
                  >
                    {removed ? `Put back ${removed.file.name}` : "Put back"}
                  </ContextMenu.Item>
                </>
              )}
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    </MotionConfig>
  );
}

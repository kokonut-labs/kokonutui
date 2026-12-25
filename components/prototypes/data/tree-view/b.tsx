"use client";

import {
  Banknote,
  BookOpen,
  ChevronRight,
  FileText,
  Heart,
  type LucideIcon,
  Map as MapIcon,
  Megaphone,
  Palette,
  Plane,
  Plus,
  Rocket,
  Users,
} from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const ROW = 36;
const INDENT = 20;

export interface PageItem {
  id: string;
  title: string;
  icon?: LucideIcon;
  /** 0 for the top level. A page belongs to the nearest one above that is less deep. */
  depth: number;
  folded?: boolean;
}

export interface TreeViewProps
  extends Omit<ComponentProps<"div">, "children" | "onChange" | "onSelect"> {
  title?: string;
  /** The pages in reading order. */
  defaultItems?: PageItem[];
  defaultSelected?: string;
  onItemsChange?: (items: PageItem[]) => void;
  onSelect?: (id: string) => void;
}

const DEMO: PageItem[] = [
  { id: "welcome", title: "Welcome", icon: Heart, depth: 0 },
  { id: "handbook", title: "Handbook", icon: BookOpen, depth: 0 },
  { id: "people", title: "People", icon: Users, depth: 1 },
  { id: "travel", title: "Travel", icon: Plane, depth: 1 },
  { id: "booking", title: "Booking a trip", icon: FileText, depth: 2 },
  { id: "expenses", title: "Expenses", icon: Banknote, depth: 2 },
  { id: "product", title: "Product", icon: Rocket, depth: 0 },
  { id: "roadmap", title: "Roadmap", icon: MapIcon, depth: 1 },
  { id: "brand", title: "Brand", icon: Palette, depth: 1, folded: true },
  { id: "logo", title: "Logo", icon: FileText, depth: 2 },
  { id: "voice", title: "Voice and tone", icon: FileText, depth: 2 },
  { id: "launches", title: "Launches", icon: Megaphone, depth: 0 },
];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Where a page's own branch ends. */
const endOf = (items: PageItem[], i: number) => {
  let e = i + 1;
  while (e < items.length && items[e].depth > items[i].depth) {
    e++;
  }
  return e;
};

/** Ids hidden inside a folded page. */
const hiddenIn = (items: PageItem[]) => {
  const out = new Set<string>();
  let under = Number.POSITIVE_INFINITY;
  for (const it of items) {
    if (it.depth > under) {
      out.add(it.id);
      continue;
    }
    under = it.folded ? it.depth : Number.POSITIVE_INFINITY;
  }
  return out;
};

const parentOf = (items: PageItem[], i: number) => {
  for (let k = i - 1; k >= 0; k--) {
    if (items[k].depth < items[i].depth) {
      return items[k];
    }
  }
};

interface Drag {
  id: string;
  /** The list as it would be if dropped now. */
  items: PageItem[];
}

export default function TreeView({
  title = "Team docs",
  defaultItems = DEMO,
  defaultSelected = "expenses",
  onItemsChange,
  onSelect,
  className,
  ...props
}: TreeViewProps) {
  const [items, setItems] = useState(defaultItems);
  const [selected, setSelected] = useState(defaultSelected);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const tree = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const count = useRef(0);
  const wasDrag = useRef(false);

  useEffect(() => () => stop.current?.(), []);

  const now = drag?.items ?? items;
  const hidden = hiddenIn(now);
  const shown = now.filter((i) => !hidden.has(i.id));
  const at = new Map(shown.map((i, k) => [i.id, k]));
  const held = drag ? now.findIndex((i) => i.id === drag.id) : -1;
  const heldIds = new Set(
    held >= 0 ? now.slice(held, endOf(now, held)).map((i) => i.id) : []
  );
  const home = held >= 0 ? parentOf(now, held)?.id : undefined;

  const save = (next: PageItem[]) => {
    setItems(next);
    onItemsChange?.(next);
  };

  /** Puts a branch at `index` among the others, at `depth`. */
  const put = (list: PageItem[], id: string, index: number, depth: number) => {
    const i = list.findIndex((p) => p.id === id);
    const branch = list.slice(i, endOf(list, i));
    const rest = [...list.slice(0, i), ...list.slice(i + branch.length)];
    const by = depth - branch[0].depth;
    return [
      ...rest.slice(0, index),
      ...branch.map((b) => ({ ...b, depth: b.depth + by })),
      ...rest.slice(index),
    ];
  };

  const begin = (id: string, x0: number, y0: number, pointer: number) => {
    const i = items.findIndex((p) => p.id === id);
    const branch = items.slice(i, endOf(items, i));
    const rest = items.filter((p) => !branch.includes(p));
    const restHidden = hiddenIn(rest);
    const restShown = rest.filter((p) => !restHidden.has(p.id));
    const topRow = at.get(id) ?? 0;
    const depth0 = branch[0].depth;
    wasDrag.current = true;
    setDrag({ id, items });

    const follow = (x: number, y: number) => {
      if (ghost.current) {
        ghost.current.style.transform = `translate(${x}px, ${y}px)`;
      }
    };
    requestAnimationFrame(() => follow(depth0 * INDENT, topRow * ROW));

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) {
        return;
      }
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      follow(depth0 * INDENT + dx, topRow * ROW + dy);
      const slot = clamp(Math.round(topRow + dy / ROW), 0, restShown.length);
      const above = restShown[slot - 1];
      const below = restShown[slot];
      // It can go as deep as a child of the page above, and no shallower than
      // the page below, or it would steal that page's place.
      const depth = clamp(
        depth0 + Math.round(dx / INDENT),
        below?.depth ?? 0,
        above ? above.depth + 1 : 0
      );
      const index = below ? rest.indexOf(below) : rest.length;
      let next = put(
        [...rest.slice(0, index), ...branch, ...rest.slice(index)],
        id,
        index,
        depth
      );
      // A folded page opens for what is dropped in it.
      if (above?.folded && depth > above.depth) {
        next = next.map((p) =>
          p.id === above.id ? { ...p, folded: false } : p
        );
        const from = next.findIndex((p) => p.id === above.id);
        const kids = endOf(next, from);
        next = put(next, id, kids - branch.length, depth);
      }
      setDrag({ id, items: next });
      last = next;
    };
    let last = items;
    const end = (cancelled: boolean) => {
      quit();
      setDrag(null);
      if (!cancelled) {
        save(last);
        const k = last.findIndex((p) => p.id === id);
        setSaid(
          `${branch[0].title} moved ${parentOf(last, k) ? `into ${parentOf(last, k)?.title}` : "to the top level"}.`
        );
      }
      setTimeout(() => {
        wasDrag.current = false;
      });
    };
    const up = (e: PointerEvent) => e.pointerId === pointer && end(false);
    const cancel = () => end(true);
    const esc = (e: globalThis.KeyboardEvent) =>
      e.key === "Escape" && end(true);
    const quit = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", esc);
      stop.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", esc);
    stop.current = quit;
  };

  /** A mouse drags after 4px, a finger after a short press. */
  const onDown = (id: string) => (e: ReactPointerEvent) => {
    if (
      e.button !== 0 ||
      drag ||
      renaming ||
      (e.target as HTMLElement).closest("button")
    ) {
      return;
    }
    const { clientX: x, clientY: y, pointerId, pointerType } = e;
    const touch = pointerType !== "mouse";
    let dragging = false;
    const start = () => {
      quit();
      dragging = true;
      begin(id, x, y, pointerId);
    };
    if (touch) {
      // On the card itself: it leaves the page when it changes place, and from
      // then on its touches no longer reach the window.
      const card = e.currentTarget;
      const hold = (t: Event) => dragging && t.preventDefault();
      const done = () => {
        card.removeEventListener("touchmove", hold);
        card.removeEventListener("touchend", done);
        card.removeEventListener("touchcancel", done);
      };
      card.addEventListener("touchmove", hold, { passive: false });
      card.addEventListener("touchend", done);
      card.addEventListener("touchcancel", done);
    }
    const timer = touch ? setTimeout(start, 240) : undefined;
    const move = (m: PointerEvent) => {
      const far = Math.hypot(m.clientX - x, m.clientY - y);
      if (touch && far > 10) {
        quit();
      } else if (!touch && far > 4) {
        start();
      }
    };
    const quit = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", quit);
      window.removeEventListener("pointercancel", quit);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", quit);
    window.addEventListener("pointercancel", quit);
  };

  const fold = (id: string, folded?: boolean) =>
    save(
      items.map((p) =>
        p.id === id ? { ...p, folded: folded ?? !p.folded } : p
      )
    );

  const pick = (id: string) => {
    setSelected(id);
    onSelect?.(id);
  };
  const focus = (id?: string) => {
    if (id) {
      pick(id);
      requestAnimationFrame(() =>
        tree.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus()
      );
    }
  };

  const add = (parent: PageItem) => {
    const id = `new-${count.current++}`;
    const i = items.findIndex((p) => p.id === parent.id);
    const next = items.map((p) =>
      p.id === parent.id ? { ...p, folded: false } : p
    );
    next.splice(endOf(items, i), 0, {
      id,
      title: "",
      icon: FileText,
      depth: parent.depth + 1,
    });
    save(next);
    pick(id);
    setRenaming(id);
  };

  const onKey = (e: KeyboardEvent) => {
    if (renaming || (e.target as HTMLElement).closest("button")) {
      return;
    }
    const k = at.get(selected) ?? 0;
    const it = shown[k];
    const i = items.indexOf(it);
    if (!it || i < 0) {
      return;
    }
    const kids = endOf(items, i) > i + 1;
    if (e.altKey && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const end = endOf(items, i);
      let next: PageItem[] | null = null;
      if (e.key === "ArrowRight" && i > 0 && items[i - 1].depth >= it.depth) {
        next = put(items, it.id, i, it.depth + 1);
      } else if (e.key === "ArrowLeft" && it.depth > 0) {
        // Out of its parent: it lands right after the parent's branch.
        const p = parentOf(items, i);
        const after = p ? endOf(items, items.indexOf(p)) : end;
        next = put(items, it.id, after - (end - i), it.depth - 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        const parent = parentOf(items, i);
        const siblings = items.filter(
          (p, n) => p.depth === it.depth && parentOf(items, n) === parent
        );
        const s = siblings.indexOf(it) + (e.key === "ArrowUp" ? -1 : 1);
        const other = siblings[s];
        if (other) {
          const o = items.indexOf(other);
          next = put(
            items,
            it.id,
            e.key === "ArrowUp" ? o : endOf(items, o) - (end - i),
            it.depth
          );
        }
      }
      if (next) {
        save(next);
        const n = next.findIndex((p) => p.id === it.id);
        const parent = parentOf(next, n);
        setSaid(`${it.title}, ${parent ? `in ${parent.title}` : "top level"}.`);
      }
      return;
    }
    const moves: Record<string, () => void> = {
      ArrowDown: () => focus(shown[k + 1]?.id),
      ArrowUp: () => focus(shown[k - 1]?.id),
      Home: () => focus(shown[0]?.id),
      End: () => focus(shown.at(-1)?.id),
      ArrowRight: () => {
        if (kids) {
          if (it.folded) {
            fold(it.id, false);
          } else {
            focus(shown[k + 1]?.id);
          }
        }
      },
      ArrowLeft: () =>
        kids && !it.folded ? fold(it.id, true) : focus(parentOf(items, i)?.id),
      F2: () => setRenaming(it.id),
      Enter: () => setRenaming(it.id),
    };
    if (moves[e.key]) {
      e.preventDefault();
      moves[e.key]();
    }
  };

  const face = (it: PageItem) => {
    const Icon = it.icon ?? FileText;
    return (
      <Icon
        aria-hidden
        className="mr-0.5 ml-1 size-4 shrink-0 text-zinc-500 dark:text-zinc-400"
      />
    );
  };

  const dragged = drag ? items.find((p) => p.id === drag.id) : undefined;
  const extra = heldIds.size - 1;

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-xs rounded-3xl bg-zinc-100 p-2 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100",
        className
      )}
      {...props}
    >
      <h3 className="px-3 pt-2.5 pb-2 text-[13px] text-zinc-500 dark:text-zinc-400">
        {title}
      </h3>
      <div
        aria-label={title}
        className="relative transition-[height] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        onKeyDown={onKey}
        ref={tree}
        role="tree"
        style={{ height: shown.length * ROW }}
      >
        {now.map((it, i) => {
          const isHidden = hidden.has(it.id);
          let y = at.get(it.id);
          if (y === undefined) {
            // Folded rows wait under the page that hides them.
            let k = i;
            while (k > 0 && hidden.has(now[k].id)) {
              k--;
            }
            y = at.get(now[k].id) ?? 0;
          }
          const kids = endOf(now, i) > i + 1;
          const on = selected === it.id;
          const lifted = heldIds.has(it.id);
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles the keys
            <div
              aria-expanded={kids ? !it.folded : undefined}
              aria-hidden={isHidden || undefined}
              aria-level={it.depth + 1}
              aria-selected={on}
              className={cn(
                "group/row absolute inset-x-0 top-0 flex cursor-pointer touch-manipulation select-none items-center gap-1 rounded-xl pr-1 text-sm outline-none transition-[translate,opacity,background-color] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-zinc-900/50 motion-reduce:duration-0 dark:focus-visible:ring-white/60",
                isHidden && "pointer-events-none opacity-0",
                on &&
                  !drag &&
                  "bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.06)] dark:bg-zinc-800 dark:shadow-none",
                !(on || drag) &&
                  "hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60",
                home === it.id && "bg-sky-500/15 dark:bg-sky-400/20",
                lifted && "opacity-0"
              )}
              data-id={it.id}
              key={it.id}
              onClick={() => {
                if (!wasDrag.current) {
                  pick(it.id);
                }
              }}
              onDoubleClick={() => setRenaming(it.id)}
              onPointerDown={onDown(it.id)}
              role="treeitem"
              style={{
                height: ROW,
                translate: `0 ${y * ROW}px`,
                paddingLeft: 8 + it.depth * INDENT,
              }}
              tabIndex={on && !isHidden ? 0 : -1}
            >
              {kids ? (
                <button
                  aria-label={
                    it.folded ? `Unfold ${it.title}` : `Fold ${it.title}`
                  }
                  className="relative -mr-1 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors duration-150 after:absolute after:-inset-y-2 after:right-0 after:-left-2 hover:bg-zinc-300/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-white"
                  onClick={(e) => {
                    e.stopPropagation();
                    fold(it.id);
                  }}
                  tabIndex={-1}
                  type="button"
                >
                  <ChevronRight
                    aria-hidden
                    className={cn(
                      "size-3.5 transition-[rotate] duration-150",
                      !it.folded && "rotate-90"
                    )}
                  />
                </button>
              ) : (
                <span aria-hidden className="-mr-1 size-5 shrink-0" />
              )}
              {face(it)}
              {renaming === it.id ? (
                <input
                  aria-label="Page title"
                  // biome-ignore lint/a11y/noAutofocus: the page they just chose to rename
                  autoFocus
                  className="h-7 min-w-0 flex-1 rounded-md bg-white px-1.5 pointer-coarse:text-base text-sm outline-2 outline-sky-500 dark:bg-zinc-950"
                  defaultValue={it.title}
                  onBlur={(e) => {
                    const name =
                      e.target.value.trim() || it.title || "Untitled";
                    save(
                      items.map((p) =>
                        p.id === it.id ? { ...p, title: name } : p
                      )
                    );
                    setRenaming(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) {
                      return;
                    }
                    if (e.key === "Escape") {
                      e.currentTarget.value = it.title;
                    }
                    if (e.key === "Enter" || e.key === "Escape") {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      focus(it.id);
                    }
                  }}
                  placeholder="Untitled"
                />
              ) : (
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate px-1.5",
                    on && "font-medium"
                  )}
                >
                  {it.title}
                </span>
              )}
              <button
                aria-label={`Add a page in ${it.title}`}
                className="relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 opacity-0 pointer-coarse:opacity-100 transition-[opacity,background-color] duration-150 hover:bg-zinc-300/60 hover:text-zinc-900 focus-visible:opacity-100 group-hover/row:opacity-100 group-focus-visible/row:opacity-100 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  add(it);
                }}
                tabIndex={on ? 0 : -1}
                type="button"
              >
                <Plus className="size-4" />
              </button>
            </div>
          );
        })}
        {drag && held >= 0 ? (
          <>
            {/* The slot: how deep it goes shows in where the line starts. */}
            <div
              aria-hidden
              className="pointer-events-none absolute top-0 right-1 rounded-xl border-2 border-sky-500/70 border-dashed bg-sky-500/5 transition-[translate,left] duration-150 ease-out motion-reduce:transition-none"
              style={{
                height: ROW - 4,
                left: 6 + now[held].depth * INDENT,
                translate: `0 ${(at.get(drag.id) ?? 0) * ROW + 2}px`,
              }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute top-0 left-0 z-20"
              ref={ghost}
            >
              <div className="flex h-9 -rotate-1 items-center gap-1 rounded-xl bg-white pr-3 pl-2 font-medium text-sm shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_12px_28px_-8px_rgb(0_0_0/0.3)] dark:bg-zinc-700 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_12px_28px_-8px_rgb(0_0_0/0.8)]">
                {dragged ? face(dragged) : null}
                <span className="px-1.5">{dragged?.title}</span>
                {extra > 0 ? (
                  <span className="rounded-full bg-sky-600 px-1.5 text-white text-xs tabular-nums leading-5">
                    +{extra}
                  </span>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}

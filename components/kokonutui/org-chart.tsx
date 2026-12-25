"use client";

/**
 * @author: @dorianbaffier
 * @description: Org Chart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const NODE_W = 184;
const NODE_H = 56;
const GAP_X = 52;
const GAP_Y = 10;
const SPRING = { type: "spring", visualDuration: 0.38, bounce: 0.12 } as const;

/** A Notionists portrait by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string, image?: string) =>
  image
    ? `url(${image})`
    : `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

export interface Person {
  id: string;
  name: string;
  role: string;
  /** URL of a photo. Without one a portrait is drawn from the name. */
  image?: string;
  reports?: Person[];
}

export interface OrgChartProps
  extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  root?: Person;
  /** Ids from the first level down, open at first. */
  defaultPath?: string[];
  onSelect?: (person: Person) => void;
}

const DEMO: Person = {
  id: "maya",
  name: "Maya Chen",
  role: "Founder",
  reports: [
    {
      id: "ines",
      name: "Ines Okafor",
      role: "Design",
      reports: [
        { id: "yuna", name: "Yuna Seo", role: "Product design" },
        {
          id: "clara",
          name: "Clara Weber",
          role: "Brand",
          reports: [{ id: "ben", name: "Ben Achebe", role: "Illustration" }],
        },
      ],
    },
    {
      id: "theo",
      name: "Theo Laurent",
      role: "Engineering",
      reports: [
        {
          id: "sara",
          name: "Sara Lind",
          role: "Web",
          reports: [
            { id: "omar", name: "Omar Haddad", role: "Frontend" },
            { id: "nina", name: "Nina Rossi", role: "Frontend" },
            { id: "jae", name: "Jae Park", role: "Accessibility" },
          ],
        },
        {
          id: "marc",
          name: "Marc Dubois",
          role: "Mobile",
          reports: [
            { id: "lina", name: "Lina Costa", role: "iOS" },
            { id: "hugo", name: "Hugo Silva", role: "Android" },
          ],
        },
        { id: "ava", name: "Ava Novak", role: "Infrastructure" },
      ],
    },
    {
      id: "jonas",
      name: "Jonas Reiter",
      role: "Sales",
      reports: [
        { id: "leo", name: "Leo Tanaka", role: "Partners" },
        { id: "elif", name: "Elif Demir", role: "Accounts" },
      ],
    },
    { id: "noah", name: "Noah Klein", role: "Finance" },
  ],
};

interface Spot {
  person: Person;
  level: number;
  x: number;
  y: number;
  parent?: Spot;
  open: boolean;
}

const everyone = (p: Person): number =>
  (p.reports ?? []).reduce((s, r) => s + 1 + everyone(r), 0);

/** One open person per level: their reports sit in the next column, centred on them. */
function layout(root: Person, path: string[]) {
  const spots: Spot[] = [];
  const first: Spot = {
    person: root,
    level: 0,
    x: 0,
    y: 0,
    open: path[0] === root.id,
  };
  spots.push(first);
  let parent: Spot | undefined = first.open ? first : undefined;
  let level = 1;
  while (parent?.person.reports?.length) {
    const list = parent.person.reports;
    const tall = list.length * NODE_H + (list.length - 1) * GAP_Y;
    const top: number = parent.y + NODE_H / 2 - tall / 2;
    const from: Spot = parent;
    parent = undefined;
    for (const [i, person] of list.entries()) {
      const spot: Spot = {
        person,
        level,
        x: level * (NODE_W + GAP_X),
        y: top + i * (NODE_H + GAP_Y),
        parent: from,
        open: path[level] === person.id,
      };
      spots.push(spot);
      if (spot.open) {
        parent = spot;
      }
    }
    level++;
  }
  const min = Math.min(...spots.map((s) => s.y));
  const max = Math.max(...spots.map((s) => s.y + NODE_H));
  return {
    spots,
    min,
    height: max - min,
    width: Math.max(...spots.map((s) => s.x)) + NODE_W,
  };
}

const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const x1 = a.x + NODE_W;
  const y1 = a.y + NODE_H / 2;
  const x2 = b.x;
  const y2 = b.y + NODE_H / 2;
  const mid = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`;
};

export default function OrgChart({
  root = DEMO,
  defaultPath = ["maya", "theo"],
  onSelect,
  className,
  ...props
}: OrgChartProps) {
  const [path, setPath] = useState(defaultPath);
  const [focus, setFocus] = useState(defaultPath.at(-1) ?? root.id);
  const scroller = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const { spots, min, height, width } = useMemo(
    () => layout(root, path),
    [root, path]
  );
  const box = Math.max(height, 340);
  const lift = -min + (box - height) / 2;
  const byId = new Map(spots.map((s) => [s.person.id, s]));

  // biome-ignore lint/correctness/useExhaustiveDependencies: follows the chart as it grows
  useEffect(() => {
    const el = scroller.current;
    if (el) {
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      el.scrollTo({
        left: el.scrollWidth,
        behavior: moved.current && !still ? "smooth" : "auto",
      });
      moved.current = true;
    }
  }, [width]);

  const press = (s: Spot) => {
    setFocus(s.person.id);
    onSelect?.(s.person);
    if (s.person.reports?.length) {
      setPath((p) =>
        s.open ? p.slice(0, s.level) : [...p.slice(0, s.level), s.person.id]
      );
    }
  };

  const go = (id?: string) => {
    if (id) {
      setFocus(id);
      requestAnimationFrame(() =>
        scroller.current
          ?.querySelector<HTMLElement>(`[data-id="${id}"]`)
          ?.focus({ preventScroll: true })
      );
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const s = byId.get(focus);
    if (!s) {
      return;
    }
    const level = spots.filter((o) => o.level === s.level);
    const i = level.indexOf(s);
    switch (e.key) {
      case "ArrowDown":
        go(level[i + 1]?.person.id);
        break;
      case "ArrowUp":
        go(level[i - 1]?.person.id);
        break;
      case "ArrowLeft":
        go(s.parent?.person.id);
        break;
      case "ArrowRight":
        // Opens the team if it is closed, then goes to its first person.
        if (s.person.reports?.length && !s.open) {
          press(s);
        }
        go(s.person.reports?.[0]?.id);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        className={cn(
          "w-full overflow-hidden rounded-3xl bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100",
          className
        )}
        {...props}
      >
        <div
          className="overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
          ref={scroller}
        >
          <motion.div
            animate={{ height: box + 56 }}
            aria-label={`People under ${root.name}`}
            className="relative"
            initial={false}
            onKeyDown={onKey}
            role="tree"
            style={{ width: width + 56 }}
          >
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-7 left-7 overflow-visible"
              fill="none"
              height="1"
              width="1"
            >
              <AnimatePresence initial={false}>
                {spots
                  .filter((s) => s.parent)
                  // The open branch is drawn last, over the grey ones.
                  .sort((a, b) => Number(a.open) - Number(b.open))
                  .map((s) => {
                    const from = s.parent as Spot;
                    const d = curve(
                      { x: from.x, y: from.y + lift },
                      { x: s.x, y: s.y + lift }
                    );
                    return (
                      <motion.path
                        animate={{ d, pathLength: 1, opacity: 1 }}
                        className={cn(
                          "transition-[stroke] duration-200",
                          s.open
                            ? "stroke-orange-500"
                            : "stroke-zinc-300 dark:stroke-zinc-600"
                        )}
                        exit={{ opacity: 0, transition: { duration: 0.12 } }}
                        initial={{ d, pathLength: 0, opacity: 1 }}
                        key={s.person.id}
                        strokeLinecap="round"
                        strokeWidth={2}
                      />
                    );
                  })}
              </AnimatePresence>
            </svg>
            <AnimatePresence initial={false}>
              {spots.map((s) => {
                const kids = s.person.reports?.length ?? 0;
                const start = s.parent ?? s;
                return (
                  <motion.button
                    animate={{ x: s.x, y: s.y + lift, opacity: 1 }}
                    aria-expanded={kids ? s.open : undefined}
                    aria-level={s.level + 1}
                    aria-selected={focus === s.person.id}
                    className={cn(
                      "group/node absolute top-7 left-7 flex cursor-pointer items-center gap-2.5 rounded-[18px] bg-white pr-2.5 pl-2 text-left outline-none transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-100 dark:bg-zinc-800 dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900",
                      s.open && kids
                        ? "shadow-[0_0_0_2px_var(--color-orange-500)]"
                        : "shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.06)] hover:shadow-[0_0_0_1px_rgb(0_0_0/0.09),0_3px_8px_-2px_rgb(0_0_0/0.14)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)] dark:hover:shadow-[0_0_0_1px_rgb(255_255_255/0.18)]"
                    )}
                    data-id={s.person.id}
                    exit={{
                      opacity: 0,
                      x: s.x - 20,
                      transition: { duration: 0.14 },
                    }}
                    initial={{
                      x: s.x - 28,
                      y: start.y + lift + (s.y - start.y) * 0.6,
                      opacity: 0,
                    }}
                    key={s.person.id}
                    onClick={() => press(s)}
                    role="treeitem"
                    style={{ width: NODE_W, height: NODE_H }}
                    tabIndex={focus === s.person.id ? 0 : -1}
                    type="button"
                  >
                    <span
                      aria-hidden
                      className="size-10 shrink-0 rounded-[12px] bg-cover bg-zinc-200 outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
                      style={{
                        backgroundImage: face(s.person.name, s.person.image),
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-sm leading-5">
                        {s.person.name}
                      </span>
                      <span className="block truncate text-[13px] text-zinc-500 leading-4.5 dark:text-zinc-400">
                        {s.person.role}
                      </span>
                    </span>
                    {kids ? (
                      <span
                        className={cn(
                          "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-medium text-xs tabular-nums transition-colors duration-150",
                          s.open
                            ? "bg-orange-600 text-white"
                            : "bg-zinc-100 text-zinc-600 group-hover/node:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:group-hover/node:bg-zinc-600"
                        )}
                        title={`${everyone(s.person)} people in all`}
                      >
                        {kids}
                      </span>
                    ) : null}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  );
}

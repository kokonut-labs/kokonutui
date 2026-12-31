"use client";

/**
 * @author: @dorianbaffier
 * @description: Breadcrumb
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  Fragment,
  type MouseEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export interface BreadcrumbProps
  extends Omit<ComponentProps<"nav">, "children"> {
  items?: Crumb[];
  /** Called with the crumb's place in the path. Return nothing to follow `href`. */
  onNavigate?: (index: number, event: MouseEvent) => void;
}

const DEFAULT_ITEMS: Crumb[] = [
  { label: "Projects" },
  { label: "Juniper Row" },
  { label: "Brand refresh" },
  { label: "2026" },
  { label: "Photography" },
  { label: "Lisbon shoot" },
  { label: "Final selects" },
];

/** A folded folder: a slim spine you can still point at. */
const SPINE = 16;
const CHEVRON = 18;
const PAD = 16;
const MOVE = { type: "spring", stiffness: 520, damping: 42 } as const;

/**
 * Which crumbs fold so the rest fit, starting next to the root. Opening a
 * spine folds the ones after it, so it never moves from under the pointer.
 */
function foldFor(widths: number[], room: number, open: number | null) {
  const folded = new Set<number>();
  const last = widths.length - 1;
  const fits = () => {
    let sum = 0;
    widths.forEach((w, i) => {
      const shut = folded.has(i);
      sum += shut ? SPINE : w;
      // No chevron between two spines.
      if (i < last && !(shut && folded.has(i + 1))) {
        sum += CHEVRON;
      }
    });
    return sum <= room;
  };
  for (let i = 1; i < last && !fits(); i++) {
    folded.add(i);
  }
  const spines = new Set(folded);
  if (open !== null && folded.delete(open)) {
    for (let i = open + 1; i < last && !fits(); i++) {
      folded.add(i);
    }
  }
  return { spines, folded };
}

function Item({
  item,
  last,
  spine,
  isOpen,
  width,
  reduced,
  onPeek,
  onLeave,
  onNavigate,
}: {
  item: Crumb;
  last: boolean;
  /** Folded, with only its spine showing. */
  spine: boolean;
  /** A spine opened by the pointer or the keyboard. */
  isOpen: boolean;
  /** Width of the label, once measured. */
  width?: number;
  reduced: boolean;
  onPeek: () => void;
  onLeave: () => void;
  onNavigate: (event: MouseEvent) => void;
}) {
  const Tag = item.href ? "a" : "button";
  return (
    <motion.li
      animate={width ? { width: spine ? SPINE : width } : undefined}
      className={cn("relative h-8 min-w-0", last ? "shrink" : "shrink-0")}
      initial={false}
      transition={reduced ? { duration: 0 } : MOVE}
    >
      <Tag
        aria-current={last ? "page" : undefined}
        aria-label={item.label}
        className={cn(
          "group relative flex size-full items-center overflow-hidden rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500",
          last ? "cursor-default" : "cursor-pointer",
          isOpen && "bg-zinc-100 dark:bg-zinc-800"
        )}
        href={item.href}
        onBlur={onLeave}
        onClick={(e) => {
          // The first tap on a spine opens it, the second one goes.
          if (spine) {
            e.preventDefault();
            onPeek();
            return;
          }
          if (!last) {
            onNavigate(e);
          }
        }}
        onFocus={(e) => {
          if (spine && e.currentTarget.matches(":focus-visible")) {
            onPeek();
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            if (spine || isOpen) {
              onPeek();
            } else {
              onLeave();
            }
          }
        }}
        type={item.href ? undefined : "button"}
      >
        <motion.span
          animate={{ opacity: spine ? 1 : 0 }}
          className="absolute left-1/2 -ml-[3px] h-[18px] w-1.5 rounded-[3px] bg-zinc-300 dark:bg-zinc-600"
          initial={false}
          transition={{ duration: 0.12 }}
        />
        <motion.span
          animate={{ opacity: spine ? 0 : 1 }}
          className={cn(
            "w-full truncate whitespace-nowrap text-center transition-colors duration-150",
            last
              ? "font-medium text-zinc-900 dark:text-zinc-50"
              : "text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-50",
            isOpen && "text-zinc-900 dark:text-zinc-50"
          )}
          initial={false}
          transition={{ duration: 0.15 }}
        >
          {item.label}
        </motion.span>
      </Tag>
    </motion.li>
  );
}

/**
 * A breadcrumb for deep paths. When it runs out of room the middle folders
 * fold to spines, like books on a shelf; point at one and it opens in place.
 */
export default function Breadcrumb({
  items = DEFAULT_ITEMS,
  onNavigate,
  className,
  ref,
  ...props
}: BreadcrumbProps) {
  const reduced = useReducedMotion() ?? false;
  const navRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => navRef.current as HTMLElement, []);
  const rulerRef = useRef<HTMLDivElement>(null);
  const [widths, setWidths] = useState<number[]>([]);
  const [room, setRoom] = useState(Number.POSITIVE_INFINITY);
  const [open, setOpen] = useState<number | null>(null);
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const key = items.map((item) => item.label).join("/");

  // biome-ignore lint/correctness/useExhaustiveDependencies: measures again when the labels change
  useLayoutEffect(() => {
    const nav = navRef.current;
    const ruler = rulerRef.current;
    if (!(nav && ruler)) {
      return;
    }
    const measure = () => {
      setRoom(nav.clientWidth);
      setWidths(
        Array.from(ruler.children, (el) =>
          Math.ceil(el.getBoundingClientRect().width + PAD)
        )
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    observer.observe(ruler);
    return () => {
      observer.disconnect();
      clearTimeout(closing.current);
    };
  }, [key]);

  const fit =
    widths.length === items.length ? foldFor(widths, room, open) : null;
  const last = items.length - 1;
  const spring = reduced ? { duration: 0 } : MOVE;

  const peek = (i: number) => {
    clearTimeout(closing.current);
    setOpen(i);
  };
  const shut = () => {
    clearTimeout(closing.current);
    closing.current = setTimeout(() => setOpen(null), 250);
  };

  return (
    <nav
      aria-label="Breadcrumb"
      {...props}
      className={cn("relative w-full min-w-0 text-[14px]", className)}
      ref={navRef}
    >
      <div
        aria-hidden
        className="pointer-events-none invisible absolute flex h-0 overflow-hidden"
      >
        <div className="flex w-max" ref={rulerRef}>
          {items.map((item) => (
            <span
              className="shrink-0 whitespace-nowrap font-medium"
              key={item.label}
            >
              {item.label}
            </span>
          ))}
        </div>
      </div>
      <ol
        className="flex h-9 items-center"
        // Starts over once measured, so the first fit is not animated.
        key={fit ? "fit" : "raw"}
        onPointerLeave={shut}
      >
        {items.map((item, i) => {
          const spine = fit?.folded.has(i) ?? false;
          const isOpen = open === i && (fit?.spines.has(i) ?? false);
          const nextSpine = fit?.folded.has(i + 1) ?? false;
          const current = i === last;
          return (
            <Fragment key={item.label}>
              <Item
                isOpen={isOpen}
                item={item}
                last={current}
                onLeave={shut}
                onNavigate={(e) => onNavigate?.(i, e)}
                onPeek={() => peek(i)}
                reduced={reduced}
                spine={spine}
                width={fit ? widths[i] : undefined}
              />
              {current ? null : (
                <motion.li
                  animate={{
                    width: spine && nextSpine ? 0 : CHEVRON,
                    opacity: spine && nextSpine ? 0 : 1,
                  }}
                  aria-hidden
                  className="flex shrink-0 justify-center overflow-hidden text-zinc-400 dark:text-zinc-600"
                  initial={false}
                  transition={spring}
                >
                  <ChevronRight className="size-3.5 shrink-0" strokeWidth={2} />
                </motion.li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

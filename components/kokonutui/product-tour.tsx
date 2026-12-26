"use client";

/**
 * @author: @kokonutui
 * @description: Product Tour
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  ArrowLeft,
  ChevronDown,
  CircleDashed,
  LayoutGrid,
  List,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Spotlight: the page dims and one light moves from control to control. It
 * takes the shape of whatever it lands on, stretches while it travels, and
 * the card follows it. Wrap your page, point each step at a selector.
 */

export interface TourStep {
  /** CSS selector inside the wrapped page. */
  target: string;
  title: string;
  body: string;
}

export interface ProductTourProps extends ComponentProps<"div"> {
  steps?: TourStep[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The last button. */
  doneLabel?: string;
}

const CARD_W = 292;
const EDGE = 12;
const ROOM = 6;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MOVE = [0.65, 0, 0.2, 1] as const;

/** With no children, it shows a demo page and starts the tour by itself. */
export default function ProductTour(props: ProductTourProps) {
  return props.children === undefined ? (
    <DemoTour {...props} />
  ) : (
    <Tour {...props} />
  );
}

function Tour({
  steps = STEPS,
  open = false,
  onOpenChange,
  doneLabel = "Start working",
  children,
  className,
  ref,
  ...props
}: ProductTourProps) {
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [step, setStep] = useState(0);
  const [place, setPlace] = useState({ x: 0, y: 0, above: false, arrow: 0 });
  const still = useReducedMotion();
  const placed = useRef(false);

  // The four edges move on their own, so the light stretches as it goes.
  const l = useMotionValue(0);
  const t = useMotionValue(0);
  const r = useMotionValue(0);
  const b = useMotionValue(0);
  const radius = useMotionValue(12);
  const width = useTransform(() => Math.max(r.get() - l.get(), 0));
  const height = useTransform(() => Math.max(b.get() - t.get(), 0));

  const locate = useCallback(
    (smooth: boolean) => {
      const base = root.current?.getBoundingClientRect();
      const el = page.current?.querySelector<HTMLElement>(steps[step].target);
      if (!(base && el)) {
        return;
      }
      const at = el.getBoundingClientRect();
      const to = {
        l: at.left - base.left - ROOM,
        t: at.top - base.top - ROOM,
        r: at.right - base.left + ROOM,
        b: at.bottom - base.top + ROOM,
      };
      const round =
        Math.min(
          Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8,
          at.height / 2
        ) + ROOM;
      const go = smooth && placed.current && !still;
      const lead = { duration: go ? 0.36 : 0, ease: MOVE };
      const trail = { duration: go ? 0.52 : 0, ease: MOVE };
      const right = to.l + to.r > l.get() + r.get();
      const down = to.t + to.b > t.get() + b.get();
      animate(l, to.l, right ? trail : lead);
      animate(r, to.r, right ? lead : trail);
      animate(t, to.t, down ? trail : lead);
      animate(b, to.b, down ? lead : trail);
      animate(radius, round, trail);
      placed.current = true;

      const w = Math.min(CARD_W, base.width - EDGE * 2);
      const h = card.current?.offsetHeight ?? 160;
      const center = (to.l + to.r) / 2;
      const x = Math.min(Math.max(center - w / 2, EDGE), base.width - w - EDGE);
      const above = to.b + EDGE + h > base.height - EDGE;
      setPlace({
        x,
        y: above ? to.t - h - EDGE : to.b + EDGE,
        above,
        arrow: Math.min(Math.max(center - x, 20), w - 20),
      });
    },
    [b, l, r, radius, step, steps, still, t]
  );

  useLayoutEffect(() => {
    if (open) {
      locate(true);
    }
  }, [open, locate]);

  useEffect(() => {
    if (!(open && root.current)) {
      return;
    }
    const observer = new ResizeObserver(() => locate(false));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [open, locate]);

  useEffect(() => {
    if (open) {
      opener.current = document.activeElement as HTMLElement | null;
      setStep(0);
      placed.current = false;
      card.current?.focus({ preventScroll: true });
    }
  }, [open]);

  const close = () => {
    onOpenChange?.(false);
    opener.current?.focus({ preventScroll: true });
  };
  const go = (to: number) => {
    if (to >= steps.length) {
      close();
    } else if (to >= 0) {
      setStep(to);
      if (to === 0) {
        // Back hides itself on the first step, so keep the keys working.
        card.current?.focus({ preventScroll: true });
      }
    }
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      close();
    } else if (e.key === "ArrowRight") {
      go(step + 1);
    } else if (e.key === "ArrowLeft") {
      go(step - 1);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn("relative isolate", className)}
        ref={(el) => {
          root.current = el;
          if (typeof ref === "function") {
            ref(el);
          } else if (ref) {
            ref.current = el;
          }
        }}
      >
        <div inert={open} ref={page}>
          {children}
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              initial={{ opacity: 0 }}
              key="light"
              transition={{ duration: 0.3, ease: EASE_OUT }}
            >
              <motion.span
                aria-hidden="true"
                className="absolute top-0 left-0 shadow-[0_0_0_2000px_rgb(9_9_11/0.58)] dark:shadow-[0_0_0_2000px_rgb(0_0_0/0.68)]"
                style={{ x: l, y: t, width, height, borderRadius: radius }}
              />
            </motion.div>
          )}
          {open && (
            <motion.div
              animate={{ opacity: 1, x: place.x, y: place.y }}
              aria-label="Product tour"
              className="absolute top-0 left-0 z-20 rounded-[20px] bg-white p-4 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_16px_40px_-12px_rgb(0_0_0/0.35)] outline-hidden dark:bg-zinc-800 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              initial={{ opacity: 0, x: place.x, y: place.y + 6 }}
              key="card"
              onKeyDown={keys}
              ref={card}
              role="dialog"
              style={{ width: `min(${CARD_W}px, calc(100% - ${EDGE * 2}px))` }}
              tabIndex={-1}
              transition={{
                duration: 0.46,
                ease: MOVE,
                opacity: { duration: 0.25 },
              }}
            >
              <motion.span
                animate={{ x: place.arrow - 7 }}
                aria-hidden="true"
                className={cn(
                  "absolute left-0 size-3.5 rounded-[3px] bg-white dark:bg-zinc-800",
                  place.above ? "-bottom-1.5" : "-top-1.5"
                )}
                initial={false}
                style={{ rotate: 45 }}
                transition={{ duration: 0.46, ease: MOVE }}
              />
              <div aria-live="polite" className="relative">
                <motion.div
                  animate={{ opacity: 1 }}
                  initial={{ opacity: 0 }}
                  key={step}
                  transition={{ duration: 0.3, delay: 0.12 }}
                >
                  <p className="pr-8 font-semibold text-[15.5px] leading-[22px] tracking-[-0.01em]">
                    {steps[step].title}
                  </p>
                  <p className="mt-1 min-h-[63px] text-[14px] text-zinc-600 leading-[21px] dark:text-zinc-300">
                    {steps[step].body}
                  </p>
                </motion.div>
                <button
                  aria-label="End tour"
                  className="absolute -top-1 -right-1 flex size-8 items-center justify-center rounded-full text-zinc-500 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50"
                  onClick={close}
                  type="button"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <div
                  aria-label={`Step ${step + 1} of ${steps.length}`}
                  className="flex gap-1"
                  role="img"
                >
                  {steps.map((s, i) => (
                    <motion.span
                      animate={{ width: i === step ? 18 : 6 }}
                      className={cn(
                        "h-1.5 rounded-full transition-colors duration-300",
                        i <= step
                          ? "bg-zinc-900 dark:bg-white"
                          : "bg-zinc-200 dark:bg-zinc-600"
                      )}
                      initial={false}
                      key={s.target}
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                    />
                  ))}
                </div>
                <button
                  aria-label="Back"
                  className="ml-auto flex size-9 items-center justify-center rounded-full text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:invisible dark:text-zinc-300 dark:hover:bg-zinc-700"
                  disabled={step === 0}
                  onClick={() => go(step - 1)}
                  type="button"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                </button>
                <button
                  className="h-9 rounded-full bg-zinc-900 px-4 font-medium text-[13.5px] text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-800 dark:hover:bg-zinc-200"
                  onClick={() => go(step + 1)}
                  type="button"
                >
                  {step === steps.length - 1 ? doneLabel : "Next"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* ---------- Demo ---------- */

const STEPS: TourStep[] = [
  {
    target: "[data-tour=search]",
    title: "Find anything in one place",
    body: "Search looks through tasks, files and comments. Press / from any page to jump here.",
  },
  {
    target: "[data-tour=view]",
    title: "Two ways to see the work",
    body: "A list to plan, a board to move things along. Your team keeps its own choice.",
  },
  {
    target: "[data-tour=faces]",
    title: "See who is around",
    body: "Click a face to see only their tasks. Click it again to go back to everyone.",
  },
  {
    target: "[data-tour=new]",
    title: "Your first task",
    body: "Give it a name now. The date, the owner and the rest can wait.",
  },
];

const face = (name: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${name}&size=96`;

const PEOPLE = [
  { name: "Ines", tint: "bg-orange-200" },
  { name: "Theo", tint: "bg-sky-200" },
  { name: "Rosa", tint: "bg-emerald-200" },
];

const TASKS = [
  { name: "Book the venue for the offsite", owner: 0, due: "Today", now: true },
  { name: "Send contracts to the two caterers", owner: 1, due: "Tomorrow" },
  {
    name: "Collect passport details for the visa letters",
    owner: 2,
    due: "9 Jan",
  },
  { name: "Print the badges", owner: 0, due: "14 Jan" },
];

function DemoTour({ className, onOpenChange, ...props }: ProductTourProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), 700);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <Tour
      open={open}
      {...props}
      className={cn("w-full max-w-[640px] rounded-[26px]", className)}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      <div className="rounded-[26px] bg-white p-4 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_12px_32px_-12px_rgb(0_0_0/0.14)] sm:p-5 dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-zinc-100 px-3.5 text-[14px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
            data-tour="search"
          >
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">Search the workspace</span>
            <kbd className="ml-auto font-sans text-[12.5px]">/</kbd>
          </div>
          <div
            className="flex h-10 items-center rounded-full bg-zinc-100 p-1 dark:bg-zinc-800"
            data-tour="view"
          >
            <span className="flex h-8 w-10 items-center justify-center rounded-full bg-white shadow-sm dark:bg-zinc-600">
              <List aria-hidden="true" className="size-4" />
            </span>
            <span className="flex h-8 w-10 items-center justify-center text-zinc-500 dark:text-zinc-400">
              <LayoutGrid aria-hidden="true" className="size-4" />
            </span>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-1 font-semibold text-[20px] tracking-[-0.02em]">
            Winter offsite
            <ChevronDown
              aria-hidden="true"
              className="mt-0.5 size-4 text-zinc-400"
            />
          </h3>
          <div className="flex rounded-full" data-tour="faces">
            {PEOPLE.map((p, i) => (
              // biome-ignore lint/performance/noImgElement: works with any avatar host.
              <img
                alt={p.name}
                className={cn(
                  "size-8 rounded-full object-cover ring-2 ring-white dark:ring-zinc-900",
                  p.tint,
                  i > 0 && "-ml-1.5"
                )}
                height={96}
                key={p.name}
                src={face(p.name)}
                width={96}
              />
            ))}
          </div>
        </div>
        <ul className="mt-3">
          {TASKS.map((task) => (
            <li
              className="flex h-[52px] items-center gap-3 border-zinc-100 border-b text-[14.5px] dark:border-zinc-800"
              key={task.name}
            >
              <CircleDashed
                aria-hidden="true"
                className="size-[18px] shrink-0 text-zinc-400"
              />
              <span className="min-w-0 flex-1 truncate">{task.name}</span>
              <span
                className={cn(
                  "shrink-0 text-[13px]",
                  task.now
                    ? "text-orange-700 dark:text-orange-400"
                    : "text-zinc-500 dark:text-zinc-400"
                )}
              >
                {task.due}
              </span>
              {/* biome-ignore lint/performance/noImgElement: works with any avatar host. */}
              <img
                alt=""
                className={cn(
                  "size-6 rounded-full object-cover",
                  PEOPLE[task.owner].tint
                )}
                height={96}
                src={face(PEOPLE[task.owner].name)}
                width={96}
              />
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between">
          <button
            className="flex h-10 items-center gap-1.5 rounded-full bg-[#CF3B18] pr-4 pl-3 font-medium text-[14px] text-white outline-hidden transition-colors duration-150 hover:bg-[#B53012] focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
            data-tour="new"
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            New task
          </button>
          <button
            className="h-10 rounded-full px-3 text-[13.5px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            onClick={() => setOpen(true)}
            type="button"
          >
            Take the tour
          </button>
        </div>
      </div>
    </Tour>
  );
}

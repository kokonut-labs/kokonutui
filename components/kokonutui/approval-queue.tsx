"use client";

/**
 * @author: @kokonutui
 * @description: Approval Queue
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowRight, Check, Clock, RotateCcw } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Catch up: one thing at a time, with enough around it to decide on the
 * spot. Settle it and it leaves; keep it and it waits in a short list at the
 * end. The panel never shows how far behind you are, only how little is left.
 */

export type ApprovalVerdict = "done" | "later";

export interface ApprovalRequest {
  id: string;
  who: string;
  image: string;
  /** Background class behind the face. */
  tint?: string;
  /** What they want, right after their name. */
  line: string;
  time: string;
  /** The main button. */
  act: string;
  /** What the list at the end says once it is settled. */
  done: string;
  /** What you need to see to decide. About 190px tall. */
  body: ReactNode;
}

export interface ApprovalQueueProps
  extends Omit<ComponentProps<"section">, "children"> {
  requests?: ApprovalRequest[];
  /** Called with null when a decision is undone. */
  onDecide?: (id: string, verdict: ApprovalVerdict | null) => void;
}

const face = (name: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${name}&size=96`;

const REQUESTS: ApprovalRequest[] = [
  {
    id: "question",
    who: "Maya",
    image: face("Maya"),
    tint: "bg-orange-200",
    line: "asked you a question",
    time: "12 min ago",
    act: "Say yes",
    done: "Told Maya yes",
    body: (
      <Quote where="Homepage, third draft">
        Can we ship with the short headline and test the long one next week?
      </Quote>
    ),
  },
  {
    id: "review",
    who: "Theo",
    image: face("Theo"),
    tint: "bg-sky-200",
    line: "wants the week off",
    time: "1 hour ago",
    act: "Approve",
    done: "Theo's week approved",
    body: <WeekOff />,
  },
  {
    id: "photo",
    who: "Yuna",
    image: face("Yuna"),
    tint: "bg-rose-200",
    line: "picked a cover photo",
    time: "2 hours ago",
    act: "Use this one",
    done: "Cover photo set",
    body: (
      // biome-ignore lint/performance/noImgElement: works with any image host.
      <img
        alt="Red torii gates along a stone path"
        className="h-full w-full rounded-2xl object-cover"
        draggable={false}
        height={675}
        src="https://images.unsplash.com/photo-1478436127897-769e1b3f0f36?w=900&h=675&fit=crop&fm=jpg&q=80"
        width={900}
      />
    ),
  },
  {
    id: "budget",
    who: "Omar",
    image: face("Omar"),
    tint: "bg-emerald-200",
    line: "went over the ad budget",
    time: "Yesterday",
    act: "Raise to $6,000",
    done: "Budget raised to $6,000",
    body: <Budget />,
  },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SWAP = { duration: 0.38, ease: [0.32, 0.72, 0, 1] } as const;

const card = {
  enter: { opacity: 0, y: 28, scale: 0.97 },
  show: { opacity: 1, y: 0, x: 0, scale: 1 },
  leave: (verdict: ApprovalVerdict) =>
    verdict === "done"
      ? { opacity: 0, y: -46, scale: 0.98 }
      : { opacity: 0, x: 70, scale: 0.98 },
};

export default function ApprovalQueue({
  requests = REQUESTS,
  onDecide,
  className,
  onKeyDown,
  ref,
  ...props
}: ApprovalQueueProps) {
  const [verdicts, setVerdicts] = useState<Record<string, ApprovalVerdict>>({});
  const [last, setLast] = useState<ApprovalVerdict>("done");
  const root = useRef<HTMLElement>(null);
  const index = requests.findIndex((u) => !verdicts[u.id]);
  const current = index === -1 ? null : requests[index];
  const later = requests.filter((u) => verdicts[u.id] === "later");
  const settled = requests.filter((u) => verdicts[u.id] === "done");

  const decide = (verdict: ApprovalVerdict) => {
    if (current) {
      setLast(verdict);
      setVerdicts((all) => ({ ...all, [current.id]: verdict }));
      onDecide?.(current.id, verdict);
      root.current?.focus({ preventScroll: true });
    }
  };
  const reopen = (id: string) => {
    setVerdicts(({ [id]: _, ...rest }) => rest);
    onDecide?.(id, null);
  };
  const undo = () => {
    const id = Object.keys(verdicts).at(-1);
    if (id) {
      reopen(id);
    }
  };
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    // Only from the card itself, so a control inside `body` keeps its keys.
    if (e.target !== e.currentTarget && e.key === "Enter") {
      return;
    }
    if ((e.target as HTMLElement).closest("input,textarea,select")) {
      return;
    }
    if (e.key === "Enter") {
      decide("done");
    } else if (e.key === "ArrowRight") {
      decide("later");
    } else if (e.key === "ArrowLeft") {
      undo();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: arrow keys and Enter work from anywhere inside. */}
      <section
        aria-label="Waiting for you"
        {...props}
        className={cn(
          "flex h-[448px] w-full max-w-[384px] flex-col overflow-hidden rounded-[28px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_20px_48px_-16px_rgb(0_0_0/0.2)] outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
          className
        )}
        onKeyDown={keys}
        ref={(el) => {
          root.current = el;
          if (typeof ref === "function") {
            ref(el);
          } else if (ref) {
            ref.current = el;
          }
        }}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: holds focus between cards so the arrow keys keep working.
        tabIndex={0}
      >
        <header className="flex h-14 shrink-0 items-center justify-between pr-3 pl-5">
          <p
            aria-live="polite"
            className="font-semibold text-[15.5px] tracking-[-0.01em]"
          >
            {current ? `${requests.length - index} to go` : "All caught up"}
          </p>
          <button
            aria-label="Undo the last one"
            className="flex size-9 items-center justify-center rounded-full text-zinc-500 outline-hidden transition-[color,background-color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:opacity-0 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            disabled={Object.keys(verdicts).length === 0}
            onClick={undo}
            type="button"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
          </button>
        </header>
        <div aria-hidden="true" className="mx-5 flex h-1 shrink-0 gap-1">
          {requests.map((u) => (
            <span
              className="relative flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700"
              key={u.id}
            >
              <motion.span
                animate={{ scaleX: verdicts[u.id] ? 1 : 0 }}
                className={cn(
                  "absolute inset-0 origin-left rounded-full",
                  verdicts[u.id] === "later"
                    ? "bg-zinc-400 dark:bg-zinc-500"
                    : "bg-[#1F9D61]"
                )}
                initial={false}
                transition={{ duration: 0.35, ease: EASE_OUT }}
              />
            </span>
          ))}
        </div>

        <div className="relative min-h-0 flex-1">
          <AnimatePresence custom={last} initial={false}>
            {current ? (
              <motion.div
                animate="show"
                className="absolute inset-0 flex flex-col p-5"
                custom={last}
                exit="leave"
                initial="enter"
                key={current.id}
                transition={SWAP}
                variants={card}
              >
                <div className="flex items-center gap-3">
                  {/* biome-ignore lint/performance/noImgElement: works with any avatar host. */}
                  <img
                    alt=""
                    className={cn(
                      "size-11 rounded-full object-cover",
                      current.tint
                    )}
                    draggable={false}
                    height={96}
                    src={current.image}
                    width={96}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] leading-[22px]">
                      <span className="font-semibold">{current.who}</span>{" "}
                      {current.line}
                    </p>
                    <p className="text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
                      {current.time}
                    </p>
                  </div>
                </div>
                <div className="my-5 min-h-0 flex-1">{current.body}</div>
                <div className="flex gap-2">
                  <button
                    className="flex h-12 items-center gap-2 rounded-2xl bg-zinc-100 px-4 font-medium text-[14.5px] outline-hidden transition-colors duration-150 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                    onClick={() => decide("later")}
                    type="button"
                  >
                    <Clock aria-hidden="true" className="size-4" />
                    Later
                  </button>
                  <button
                    className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-4 font-medium text-[14.5px] text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
                    onClick={() => decide("done")}
                    type="button"
                  >
                    <span className="truncate">{current.act}</span>
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="absolute inset-0 flex flex-col p-5"
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                initial={{ opacity: 0, y: 16 }}
                key="end"
                transition={{ duration: 0.35, delay: 0.12, ease: EASE_OUT }}
              >
                <List
                  empty="Nothing settled this time"
                  items={settled}
                  title="Done"
                >
                  {(u) => (
                    <>
                      <Check
                        aria-hidden="true"
                        className="size-4 shrink-0 text-[#1F9D61]"
                      />
                      <span className="truncate">{u.done}</span>
                    </>
                  )}
                </List>
                {later.length > 0 && (
                  <List items={later} title="For later">
                    {(u) => (
                      <button
                        className="group -mx-2 flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 text-left outline-hidden transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:hover:bg-zinc-800"
                        onClick={() => reopen(u.id)}
                        type="button"
                      >
                        <Clock
                          aria-hidden="true"
                          className="size-4 shrink-0 text-zinc-400"
                        />
                        <span className="truncate">
                          {u.who} {u.line}
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="ml-auto size-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5"
                        />
                      </button>
                    )}
                  </List>
                )}
                <button
                  className="mt-auto h-12 rounded-2xl bg-zinc-100 font-medium text-[14.5px] outline-hidden transition-colors duration-150 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                  onClick={() => {
                    for (const id of Object.keys(verdicts)) {
                      onDecide?.(id, null);
                    }
                    setVerdicts({});
                  }}
                  type="button"
                >
                  Start over
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </MotionConfig>
  );
}

function List({
  title,
  items,
  empty,
  children,
}: {
  title: string;
  items: ApprovalRequest[];
  empty?: string;
  children: (update: ApprovalRequest) => ReactNode;
}) {
  return (
    <div className="mb-4">
      <p className="text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
        {items.length ? title : empty}
      </p>
      <ul className="mt-0.5">
        {items.map((u) => (
          <li
            className="flex h-9 items-center gap-2.5 text-[14.5px]"
            key={u.id}
          >
            {children(u)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Quote({ where, children }: { where: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col rounded-2xl bg-orange-50 p-5 dark:bg-orange-400/10">
      <p className="text-balance font-medium text-[20px] leading-7 tracking-[-0.015em]">
        {children}
      </p>
      <p className="mt-auto text-[13.5px] text-orange-900/75 dark:text-orange-200/80">
        In {where}
      </p>
    </div>
  );
}

function WeekOff() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl bg-sky-50 p-4 dark:bg-sky-400/10">
      <div className="grid grid-cols-5 gap-1.5">
        {days.map((d, i) => (
          <div className="text-center" key={d}>
            <p className="text-[13px] text-sky-950/70 dark:text-sky-100/70">
              {d}
            </p>
            <div className="mt-1.5 flex h-[62px] items-center justify-center rounded-xl bg-[#2C7BE0] font-semibold text-[17px] text-white tabular-nums">
              {16 + i}
            </div>
          </div>
        ))}
      </div>
      <p className="px-0.5 text-[13.5px] text-sky-950/80 leading-5 dark:text-sky-100/80">
        16 to 20 February. Nobody else on the team is away, and 11 of 25 days
        are left after this.
      </p>
    </div>
  );
}

function Budget() {
  return (
    <div className="flex h-full flex-col rounded-2xl bg-emerald-50 p-5 dark:bg-emerald-400/10">
      <p className="font-semibold text-[34px] tabular-nums leading-10 tracking-[-0.035em]">
        $5,240
      </p>
      <p className="text-[13.5px] text-emerald-950/75 dark:text-emerald-100/75">
        spent of $5,000, with 6 days to go
      </p>
      <div className="mt-auto">
        <div className="relative h-3 rounded-full bg-emerald-900/10 dark:bg-white/10">
          <span className="absolute inset-y-0 left-0 w-[87.3%] rounded-full bg-[#E5322D]" />
          <span className="absolute inset-y-0 left-0 w-[83.3%] rounded-l-full bg-[#1F9D61]" />
          <span className="absolute -inset-y-1 left-[83.3%] w-0.5 bg-zinc-900 dark:bg-white" />
        </div>
        <div className="relative mt-2 h-5 text-[13px] text-emerald-950/75 tabular-nums dark:text-emerald-100/75">
          <span className="absolute left-[83.3%] -translate-x-1/2">$5,000</span>
          <span className="absolute left-0">$0</span>
        </div>
      </div>
    </div>
  );
}

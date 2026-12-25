"use client";

/**
 * @author: @kokonutui
 * @description: AI Todo
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronRight } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type TodoStatus = "pending" | "in_progress" | "completed";

export interface TodoItem {
  /** Stable across renders. */
  id: string;
  /** The task, e.g. "Write the email". */
  content: string;
  /** How it reads while it runs, e.g. "Writing the email". */
  activeForm?: string;
  status: TodoStatus;
}

export interface AITodoProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  /**
   * The agent's list, in its order. The same shape as a `todo_write` tool's
   * input. A demo plays when omitted.
   */
  todos?: TodoItem[];
  /** The header's title. */
  title?: string;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** How long a finished task stays struck through in place before it moves. */
const SETTLE_MS = 700;
const DEMO_STEP_MS = 1500;

const DEMO_TODOS: Omit<TodoItem, "status">[] = [
  {
    id: "a",
    content: "Find three flats near Sinchon station",
    activeForm: "Finding flats near Sinchon station",
  },
  {
    id: "b",
    content: "Check each one's deposit and monthly rent",
    activeForm: "Checking deposits and rent",
  },
  {
    id: "c",
    content: "Map the walk to the gym",
    activeForm: "Mapping the walk to the gym",
  },
  {
    id: "d",
    content: "Ask the agents for Saturday viewings",
    activeForm: "Asking for Saturday viewings",
  },
  {
    id: "e",
    content: "Put the shortlist in a table",
    activeForm: "Putting the shortlist in a table",
  },
];

/** Added by the demo agent halfway through, as agents do. */
const DEMO_ADDED: Omit<TodoItem, "status"> = {
  id: "f",
  content: "Check the lease end against your trip",
  activeForm: "Checking the lease end against your trip",
};

/** How long a new task stays highlighted. */
const FRESH_MS = 1200;

/** The demo: one task runs at a time, one gets added halfway, then it loops. */
function useDemo(active: boolean) {
  const [tick, setTick] = useState(0);
  const all = [...DEMO_TODOS.slice(0, 2), DEMO_ADDED, ...DEMO_TODOS.slice(2)];
  const last = all.length + 3;

  useEffect(() => {
    if (!active) {
      return;
    }
    const next = setTimeout(
      () => setTick((t) => (t >= last ? 0 : t + 1)),
      tick === 0 ? 700 : DEMO_STEP_MS
    );
    return () => clearTimeout(next);
  }, [active, tick, last]);

  // The added task shows up once the second one is under way.
  const list = tick >= 2 ? all : DEMO_TODOS;
  return list.map<TodoItem>((todo) => {
    const at = all.indexOf(todo);
    let status: TodoStatus = "pending";
    if (at < tick - 1) {
      status = "completed";
    } else if (at === tick - 1) {
      status = "in_progress";
    }
    return { ...todo, status };
  });
}

/**
 * Finished tasks stay in place, struck through, for a beat, then move to
 * Done. Tasks that were already finished when the list mounted start there.
 */
function useSettled(todos: TodoItem[]) {
  const [settled, setSettled] = useState<string[]>(() =>
    todos.filter((t) => t.status === "completed").map((t) => t.id)
  );
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const live = timers.current;
    for (const todo of todos) {
      const waiting = live.has(todo.id);
      if (
        todo.status === "completed" &&
        !settled.includes(todo.id) &&
        !waiting
      ) {
        live.set(
          todo.id,
          setTimeout(() => {
            live.delete(todo.id);
            setSettled((ids) => [todo.id, ...ids]);
          }, SETTLE_MS)
        );
      }
      if (todo.status !== "completed" && settled.includes(todo.id)) {
        setSettled((ids) => ids.filter((id) => id !== todo.id));
      }
    }
  }, [todos, settled]);

  useEffect(() => {
    const live = timers.current;
    return () => {
      for (const timer of live.values()) {
        clearTimeout(timer);
      }
    };
  }, []);

  return settled;
}

export default function AITodo({
  todos: todosProp,
  title = "To-dos",
  className,
  ...props
}: AITodoProps) {
  const doneId = useId();
  const isDemo = todosProp === undefined;
  const demo = useDemo(isDemo);
  const todos = todosProp ?? demo;
  const settled = useSettled(todos);
  const [doneOpen, setDoneOpen] = useState(true);

  const left = todos.filter((t) => !settled.includes(t.id));
  const done = settled
    .map((id) => todos.find((t) => t.id === id))
    .filter((t): t is TodoItem => t !== undefined);
  const remaining = todos.filter((t) => t.status !== "completed").length;
  const finished = todos.length > 0 && remaining === 0;
  const running = todos.find((t) => t.status === "in_progress");

  // Tasks that arrive after mount get a short highlight.
  const known = useRef(new Set(todos.map((t) => t.id)));
  const [fresh, setFresh] = useState<string[]>([]);
  useEffect(() => {
    const added = todos.map((t) => t.id).filter((id) => !known.current.has(id));
    if (added.length > 0) {
      for (const id of added) {
        known.current.add(id);
      }
      setFresh((ids) => [...ids, ...added]);
    }
  }, [todos]);
  useEffect(() => {
    if (fresh.length === 0) {
      return;
    }
    const fade = setTimeout(() => setFresh([]), FRESH_MS);
    return () => clearTimeout(fade);
  }, [fresh]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={finished ? "done" : "running"}
        {...props}
        className={cn(
          "w-full max-w-md rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] dark:bg-white/[0.035] dark:ring-white/[0.04]",
          className
        )}
      >
        <div className="overflow-hidden rounded-[18px] bg-white pb-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] dark:ring-white/[0.08]">
          <div className="flex h-12 items-center gap-2.5 px-4">
            <Ring done={todos.length - remaining} total={todos.length} />
            <span
              className="min-w-0 truncate font-medium text-[14px] text-zinc-900 tracking-[-0.01em] dark:text-zinc-100"
              title={title}
            >
              {title}
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1 text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {finished ? (
                <span className="text-indigo-600 dark:text-indigo-300">
                  All done
                </span>
              ) : null}
              {remaining > 0 ? (
                <>
                  <span className="inline-flex items-center text-zinc-900 dark:text-zinc-100">
                    <Rolling value={todos.length - remaining} />
                  </span>
                  <span>of {todos.length}</span>
                </>
              ) : null}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mx-4 mb-1.5 h-px bg-gradient-to-r from-transparent via-black/[0.07] to-transparent dark:via-white/[0.08]"
          />

          <LayoutGroup id={doneId}>
            {todos.length === 0 ? (
              <p className="px-4 pt-1.5 pb-3 text-[13px] text-zinc-500 dark:text-zinc-400">
                No tasks yet
              </p>
            ) : null}
            <ul className="px-1.5">
              {left.map((todo) => (
                <Row
                  fresh={fresh.includes(todo.id)}
                  key={todo.id}
                  todo={todo}
                />
              ))}
            </ul>

            {done.length > 0 ? (
              <motion.div
                layout="position"
                transition={{ duration: 0.3, ease: EASE_OUT }}
              >
                <button
                  aria-controls={doneId}
                  aria-expanded={doneOpen}
                  className="mx-1.5 mt-1 flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] text-zinc-500 outline-hidden transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:text-zinc-400 dark:hover:text-zinc-100"
                  onClick={() => setDoneOpen((o) => !o)}
                  type="button"
                >
                  <ChevronRight
                    aria-hidden="true"
                    className={cn(
                      "size-3 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      doneOpen && "rotate-90"
                    )}
                  />
                  Done
                  <span className="rounded-full bg-zinc-100 px-1.5 text-[11px] text-zinc-500 tabular-nums leading-[18px] dark:bg-white/[0.06] dark:text-zinc-400">
                    {done.length}
                  </span>
                </button>
                <ul className={cn("px-1.5", !doneOpen && "hidden")} id={doneId}>
                  {done.map((todo) => (
                    <Row fresh={false} key={todo.id} todo={todo} />
                  ))}
                </ul>
              </motion.div>
            ) : null}
          </LayoutGroup>
        </div>
        <p aria-live="polite" className="sr-only">
          {running ? (running.activeForm ?? running.content) : ""}
        </p>
      </div>
    </MotionConfig>
  );
}

/** Sweeps a highlight across text while a task runs; off for reduced motion. */
function useShimmer(on: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (
      !(on && el) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 1800, iterations: Number.POSITIVE_INFINITY, easing: "linear" }
    );
    return () => sweep.cancel();
  }, [on]);
  return ref;
}

function Row({ todo, fresh }: { todo: TodoItem; fresh: boolean }) {
  const active = todo.status === "in_progress";
  const complete = todo.status === "completed";
  const shimmer = useShimmer(active);
  return (
    <motion.li
      animate={{ opacity: 1 }}
      className="relative list-none"
      data-state={todo.status}
      initial={{ opacity: 0 }}
      layout="position"
      layoutId={todo.id}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      <div
        className={cn(
          "relative flex min-h-9 items-start gap-3 overflow-hidden rounded-xl px-2.5 py-2 transition-colors duration-700",
          fresh ? "bg-fuchsia-50 dark:bg-fuchsia-500/10" : "bg-transparent"
        )}
      >
        {/* The running task sits on a soft indigo wash that fades in. */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-500/[0.09] via-indigo-500/[0.03] to-transparent ring-1 ring-indigo-500/[0.12] ring-inset transition-opacity duration-300 dark:from-indigo-400/[0.14] dark:via-indigo-400/[0.04] dark:ring-indigo-400/[0.16]",
            active ? "opacity-100" : "opacity-0"
          )}
        />
        <Check status={todo.status} />
        <span className="relative min-w-0 [overflow-wrap:anywhere]">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className={cn(
                "block text-pretty text-[13.5px] leading-5 transition-colors duration-300",
                active && "font-medium",
                todo.status === "pending" && "text-zinc-600 dark:text-zinc-300",
                complete && "text-zinc-500 dark:text-zinc-400"
              )}
              exit={{ opacity: 0, filter: "blur(2px)" }}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              key={active ? "active" : "rest"}
              transition={{ duration: 0.2 }}
            >
              {active ? (
                <span
                  className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-transparent [background-image:linear-gradient(90deg,#18181b_40%,#a5b4fc_50%,#18181b_60%)] dark:[background-image:linear-gradient(90deg,#fafafa_40%,#818cf8_50%,#fafafa_60%)]"
                  ref={shimmer}
                >
                  {todo.activeForm ?? todo.content}
                </span>
              ) : (
                // The strike draws across each line from the left when done.
                <span
                  className={cn(
                    "bg-[linear-gradient(currentColor,currentColor)] bg-[position:0_58%] box-decoration-clone bg-no-repeat transition-[background-size] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                    complete ? "bg-[length:100%_1px]" : "bg-[length:0%_1px]"
                  )}
                >
                  {todo.content}
                </span>
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </motion.li>
  );
}

/**
 * Status circles: dashed when waiting, a turning half disc while running,
 * and a filled indigo disc that draws its check and sends out one ring.
 */
function Check({ status }: { status: TodoStatus }) {
  const complete = status === "completed";
  // One ring goes out when a task finishes here, not when it mounts done.
  const [burst, setBurst] = useState(0);
  const previous = useRef(status);
  useEffect(() => {
    if (previous.current !== "completed" && status === "completed") {
      setBurst((b) => b + 1);
    }
    previous.current = status;
  }, [status]);
  return (
    <span aria-hidden="true" className="relative mt-[2px] size-4 shrink-0">
      <svg
        aria-hidden="true"
        className={cn(
          "absolute inset-0 size-4 transition-colors duration-200",
          status === "in_progress"
            ? "text-indigo-500 dark:text-indigo-400"
            : "text-zinc-300 dark:text-zinc-600"
        )}
        fill="none"
        viewBox="0 0 16 16"
      >
        <circle
          cx="8"
          cy="8"
          r="6.75"
          stroke="currentColor"
          strokeDasharray={status === "pending" ? "2.4 2.1" : undefined}
          strokeWidth="1.5"
        />
      </svg>
      {status === "in_progress" ? (
        <motion.svg
          animate={{ rotate: 360 }}
          aria-hidden="true"
          className="absolute inset-0 size-4 text-indigo-500 dark:text-indigo-400"
          transition={{
            duration: 2.4,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
          viewBox="0 0 16 16"
        >
          <path d="M8 3.5a4.5 4.5 0 0 1 0 9z" fill="currentColor" />
        </motion.svg>
      ) : null}
      {burst > 0 ? (
        <motion.span
          animate={{ opacity: 0, scale: 2 }}
          className="absolute inset-0 rounded-full ring-2 ring-indigo-500/60 dark:ring-indigo-400/60"
          initial={{ opacity: 0.8, scale: 1 }}
          key={burst}
          transition={{ duration: 0.55, ease: EASE_OUT }}
        />
      ) : null}
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center rounded-full bg-gradient-to-b from-indigo-400 to-indigo-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_1px_2px_rgb(79_70_229/0.4)] transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] dark:from-indigo-400 dark:to-violet-500",
          complete ? "scale-100 opacity-100" : "scale-90 opacity-0"
        )}
      >
        <svg
          aria-hidden="true"
          className="size-2.5"
          fill="none"
          viewBox="0 0 12 12"
        >
          <motion.path
            animate={{ pathLength: complete ? 1 : 0 }}
            d="M2.5 6.2 5 8.6l4.5-5"
            initial={false}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
            transition={{ duration: 0.25, ease: EASE_OUT, delay: 0.08 }}
          />
        </svg>
      </span>
    </span>
  );
}

/** How much of the list is done, as a ring that fills in indigo to violet. */
function Ring({ done, total }: { done: number; total: number }) {
  const id = useId();
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg
      aria-hidden="true"
      className="size-[18px] shrink-0 -rotate-90"
      viewBox="0 0 18 18"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      <circle
        className="stroke-zinc-200 dark:stroke-zinc-700"
        cx="9"
        cy="9"
        fill="none"
        r={r}
        strokeWidth="2"
      />
      <circle
        className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
        cx="9"
        cy="9"
        fill="none"
        r={r}
        stroke={`url(#${id})`}
        strokeDasharray={c}
        strokeDashoffset={total === 0 ? c : c * (1 - done / total)}
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}
const ROLL = {
  enter: (d: number) => ({ y: `${-d * 100}%`, opacity: 0 }),
  center: { y: "0%", opacity: 1 },
  exit: (d: number) => ({ y: `${d * 100}%`, opacity: 0 }),
};

/** A number that rolls up or down when it changes. */
function Rolling({ value }: { value: number }) {
  const previous = useRef(value);
  const direction = value < previous.current ? -1 : 1;
  useEffect(() => {
    previous.current = value;
  }, [value]);
  return (
    <span className="relative inline-flex h-4 overflow-hidden">
      <AnimatePresence custom={direction} initial={false} mode="popLayout">
        <motion.span
          animate="center"
          className="block leading-4"
          custom={direction}
          exit="exit"
          initial="enter"
          key={value}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          variants={ROLL}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

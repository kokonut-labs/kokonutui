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
import { useEffect, useId, useRef, useState } from "react";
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

export interface AITodoProps {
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
  const fresh = todos.filter((t) => !known.current.has(t.id)).map((t) => t.id);
  useEffect(() => {
    for (const todo of todos) {
      known.current.add(todo.id);
    }
  }, [todos]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "w-full max-w-md rounded-[22px] bg-black/[0.04] p-1 dark:bg-white/[0.04]",
          className
        )}
        data-state={finished ? "done" : "running"}
      >
        <div className="rounded-[18px] bg-white pb-1.5 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10">
          <div className="flex h-11 items-center gap-2.5 px-4">
            <Ring done={todos.length - remaining} total={todos.length} />
            <span className="font-medium text-[14px] text-zinc-900 dark:text-zinc-100">
              {title}
            </span>
            <span className="ml-auto flex items-center gap-1 text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {finished ? (
                "All done"
              ) : (
                <>
                  <Rolling value={remaining} /> left
                </>
              )}
            </span>
          </div>

          <LayoutGroup>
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
                  className="mx-1.5 mt-1 flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] text-zinc-500 outline-hidden transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:text-zinc-400 dark:hover:text-zinc-100"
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
                  <span className="text-zinc-400 tabular-nums dark:text-zinc-500">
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

function Row({ todo, fresh }: { todo: TodoItem; fresh: boolean }) {
  const active = todo.status === "in_progress";
  const complete = todo.status === "completed";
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
          "flex min-h-9 items-start gap-3 rounded-xl px-2.5 py-2 transition-colors duration-700",
          fresh ? "bg-sky-50 dark:bg-sky-950/60" : "bg-transparent",
          active && "bg-zinc-50 dark:bg-zinc-800/50"
        )}
      >
        <Check status={todo.status} />
        <span className="relative min-w-0">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className={cn(
                "block text-pretty text-[13.5px] leading-5 transition-colors duration-300",
                active && "font-medium text-zinc-900 dark:text-zinc-50",
                todo.status === "pending" && "text-zinc-600 dark:text-zinc-300",
                complete && "text-zinc-400 dark:text-zinc-500"
              )}
              exit={{ opacity: 0, filter: "blur(2px)" }}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              key={active ? "active" : "rest"}
              transition={{ duration: 0.2 }}
            >
              {active ? (todo.activeForm ?? todo.content) : todo.content}
            </motion.span>
          </AnimatePresence>
          {/* The strike draws across from the left when the task is done. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-[10px] left-0 h-px w-full origin-left bg-zinc-400 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-500",
              complete ? "scale-x-100" : "scale-x-0"
            )}
          />
        </span>
      </div>
    </motion.li>
  );
}

/** Empty, a running arc, or a filled circle that draws its check. */
function Check({ status }: { status: TodoStatus }) {
  return (
    <span aria-hidden="true" className="relative mt-[2px] size-4 shrink-0">
      <span
        className={cn(
          "absolute inset-0 rounded-full ring-[1.5px] ring-inset transition-colors duration-200",
          status === "in_progress"
            ? "ring-sky-500/25 dark:ring-sky-400/25"
            : "ring-zinc-300 dark:ring-zinc-600"
        )}
      />
      {status === "in_progress" ? (
        <motion.svg
          animate={{ rotate: 360 }}
          aria-hidden="true"
          className="absolute inset-0 size-4 text-sky-500 dark:text-sky-400"
          fill="none"
          transition={{
            duration: 0.8,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
          viewBox="0 0 16 16"
        >
          <path
            d="M8 .75A7.25 7.25 0 0 1 15.25 8"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </motion.svg>
      ) : null}
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center rounded-full bg-emerald-500 text-white transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-emerald-400 dark:text-zinc-950",
          status === "completed"
            ? "scale-100 opacity-100"
            : "scale-90 opacity-0"
        )}
      >
        <svg
          aria-hidden="true"
          className="size-2.5"
          fill="none"
          viewBox="0 0 12 12"
        >
          <motion.path
            animate={{ pathLength: status === "completed" ? 1 : 0 }}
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

/** How much of the list is done, as a ring that fills. */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg
      aria-hidden="true"
      className="size-[18px] -rotate-90"
      viewBox="0 0 18 18"
    >
      <circle
        className="stroke-zinc-200 dark:stroke-zinc-700"
        cx="9"
        cy="9"
        fill="none"
        r={r}
        strokeWidth="2"
      />
      <circle
        className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] dark:stroke-emerald-400"
        cx="9"
        cy="9"
        fill="none"
        r={r}
        strokeDasharray={c}
        strokeDashoffset={total === 0 ? c : c * (1 - done / total)}
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

const ROLL = {
  enter: (d: number) => ({ transform: `translateY(${-d * 100}%)`, opacity: 0 }),
  center: { transform: "translateY(0%)", opacity: 1 },
  exit: (d: number) => ({ transform: `translateY(${d * 100}%)`, opacity: 0 }),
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

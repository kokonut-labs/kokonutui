"use client";

/**
 * @author: @kokonutui
 * @description: AI Message Queue
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Check, GripVertical, Play, Square, X } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  Reorder,
  useDragControls,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AgentResponse {
  /** What the agent shows while it works, one line per step. */
  steps: string[];
  reply: string;
}

/**
 * One update from a live run: a `step` starts a new line of work (the one
 * before it is done), a `text` adds to the reply.
 */
export type AgentUpdate = { step: string } | { text: string };

export interface QueuedMessage {
  id: string;
  text: string;
}

export interface AIMessageQueueProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /**
   * The message the agent is working on when the component mounts. The
   * demo's when `respond` is left out.
   */
  initialPrompt?: string;
  /** Follow-ups already waiting in the queue. */
  initialQueue?: string[];
  /**
   * Runs the agent on a message. Return a stream of updates (steps as they
   * start, reply text as it comes) and the run follows it, ending when the
   * stream does. Stop and Send now abort `signal`; a throw ends the run with
   * the error's message. Or return fixed steps and a reply, played on
   * `stepMs`. Demo when omitted.
   */
  respond?: (
    text: string,
    signal: AbortSignal
  ) => AgentResponse | AsyncIterable<AgentUpdate>;
  /** Called with the queue whenever it changes, to keep it across reloads. */
  onQueueChange?: (queue: QueuedMessage[]) => void;
  /** Milliseconds per step of a run with fixed steps. */
  stepMs?: number;
  className?: string;
}

/** One message the agent has picked up, and what came of it. */
interface Run {
  id: string;
  text: string;
  steps: string[];
  step: number;
  reply: string;
  status: "running" | "done" | "stopped";
  /** Follows a stream of updates rather than a timer. */
  live?: boolean;
  /** Why the run ended early. */
  error?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70";

const ICON_BUTTON = cn(
  "relative flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-x-0.5 after:-inset-y-1.5 hover:bg-zinc-950/[0.06] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white",
  FOCUS
);

const DEMO: Record<string, AgentResponse> = {
  "Find a house near Lisbon for 12 people": {
    steps: ["Looking at 40 houses"],
    reply: "Casa do Pinhal in Sintra. 6 bedrooms, free 12 to 15 March.",
  },
  "Ask everyone if those dates work": {
    steps: [
      "Writing the message",
      "Sending it to 12 people",
      "Reading the answers",
    ],
    reply: "All 12 can come. Noor lands on Friday morning.",
  },
  "Book a van from the airport": {
    steps: ["Comparing 3 companies", "Holding a 16-seat van"],
    reply: "A 16-seat van, Thursday at 14:20, held until tomorrow.",
  },
  "Find a chef for Saturday, two of us are vegetarian": {
    steps: ["Asking 4 chefs", "Checking the menus"],
    reply: "Inês is free. Five courses, all with a vegetarian version.",
  },
  "Put it all on one page I can share": {
    steps: ["Gathering the bookings", "Laying out the page"],
    reply: "The page is ready, with a map and everyone's arrival times.",
  },
};

const DEMO_DONE = "Find a house near Lisbon for 12 people";
const DEMO_PROMPT = "Ask everyone if those dates work";
const DEMO_QUEUE = [
  "Book a van from the airport",
  "Find a chef for Saturday, two of us are vegetarian",
  "Put it all on one page I can share",
];

const demoRespond = (text: string): AgentResponse =>
  DEMO[text] ?? {
    steps: ["Reading the plan so far", "Working on it"],
    reply: "Done, it's in the plan.",
  };

type Respond = NonNullable<AIMessageQueueProps["respond"]>;

let counter = 0;
const uid = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter}`;
};

const isStream = (
  value: AgentResponse | AsyncIterable<AgentUpdate>
): value is AsyncIterable<AgentUpdate> => Symbol.asyncIterator in value;

const reasonOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "The run failed. Try again.";

const demoRuns = (prompt: string): Run[] => [
  {
    id: "run-start-0",
    text: DEMO_DONE,
    ...demoRespond(DEMO_DONE),
    step: 1,
    status: "done",
  },
  {
    id: "run-start-1",
    text: prompt,
    ...demoRespond(prompt),
    step: 0,
    status: "running",
  },
];

/** Tells the app about the queue after the first render. */
function useQueueChange(
  queue: QueuedMessage[],
  onQueueChange: AIMessageQueueProps["onQueueChange"]
) {
  const callback = useRef(onQueueChange);
  callback.current = onQueueChange;
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) {
      callback.current?.(queue);
    }
    mounted.current = true;
  }, [queue]);
}

/** The agent's runs: starts one, follows it to its end, stops it. */
function useRuns({
  respond,
  first,
  isDemo,
  stepMs,
  onFail,
}: {
  respond: Respond;
  first?: string;
  isDemo: boolean;
  stepMs: number;
  onFail: () => void;
}) {
  const [runs, setRuns] = useState<Run[]>(() =>
    isDemo && first ? demoRuns(first) : []
  );
  const controllers = useRef(new Map<string, AbortController>());
  const failRef = useRef(onFail);
  failRef.current = onFail;

  const patch = useCallback(
    (id: string, change: (run: Run) => Partial<Run>) =>
      setRuns((list) =>
        list.map((run) => (run.id === id ? { ...run, ...change(run) } : run))
      ),
    []
  );

  const follow = useCallback(
    async (
      id: string,
      updates: AsyncIterable<AgentUpdate>,
      signal: AbortSignal
    ) => {
      try {
        for await (const update of updates) {
          if (signal.aborted) {
            return;
          }
          patch(id, (run) =>
            "step" in update
              ? { steps: [...run.steps, update.step], step: run.steps.length }
              : { reply: run.reply + update.text }
          );
        }
        if (!signal.aborted) {
          patch(id, () => ({ status: "done" }));
        }
      } catch (error) {
        if (!signal.aborted) {
          patch(id, () => ({ status: "stopped", error: reasonOf(error) }));
          // A failed run holds the queue, so nothing builds on it.
          failRef.current();
        }
      } finally {
        controllers.current.delete(id);
      }
    },
    [patch]
  );

  const abort = useCallback(() => {
    for (const controller of controllers.current.values()) {
      controller.abort();
    }
    controllers.current.clear();
  }, []);

  const stop = useCallback(() => {
    abort();
    setRuns((list) =>
      list.map((run) =>
        run.status === "running" ? { ...run, status: "stopped" } : run
      )
    );
  }, [abort]);

  const start = useCallback(
    (text: string) => {
      const base = { id: uid("run"), text, steps: [], step: 0, reply: "" };
      const controller = new AbortController();
      let run: Run;
      try {
        const result = respond(text, controller.signal);
        if (isStream(result)) {
          run = { ...base, status: "running", live: true };
          controllers.current.set(run.id, controller);
          follow(run.id, result, controller.signal);
        } else {
          run = { ...base, ...result, status: "running" };
        }
      } catch (error) {
        run = { ...base, status: "stopped", error: reasonOf(error) };
        failRef.current();
      }
      setRuns((list) => [...list, run]);
    },
    [respond, follow]
  );

  const last = runs.at(-1);
  const running = last?.status === "running";
  const timed = running && !last.live ? last.id : null;
  const step = last?.step ?? 0;

  // Steps a run with fixed steps along; a live one follows its stream.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each step sets the next timer
  useEffect(() => {
    if (!timed) {
      return;
    }
    const id = setTimeout(
      () =>
        patch(timed, (run) =>
          run.step + 1 >= run.steps.length
            ? { status: "done" }
            : { step: run.step + 1 }
        ),
      stepMs
    );
    return () => clearTimeout(id);
  }, [timed, step, stepMs, patch]);

  // Live: the first message's run starts once mounted. Leaving stops the
  // agent; Strict Mode mounts twice, so it may start again.
  const started = useRef(false);
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (!(started.current || isDemo) && first) {
      started.current = true;
      setRuns([]);
      startRef.current(first);
    }
    return () => {
      abort();
      started.current = false;
    };
  }, [isDemo, first, abort]);

  return { runs, running, start, stop };
}

/** Keeps the message being worked on in view as the ones above finish. */
function useFollow(list: RefObject<HTMLElement | null>, runs: Run[]) {
  const count = runs.length;
  const mounted = useRef(false);
  useEffect(() => {
    const el = list.current;
    if (el && count > 0 && mounted.current) {
      const current = el.querySelector<HTMLElement>("[data-current]");
      const top = (current?.offsetTop ?? 0) - 76;
      el.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
    mounted.current = true;
  }, [count, list]);
}

export default function AIMessageQueue({
  title = "Team offsite",
  initialPrompt,
  initialQueue,
  respond: respondProp,
  onQueueChange,
  stepMs = 2200,
  className,
  ...props
}: AIMessageQueueProps) {
  const isDemo = respondProp === undefined;
  const [paused, setPaused] = useState(false);
  const { runs, running, start, stop } = useRuns({
    respond: respondProp ?? demoRespond,
    first: initialPrompt ?? (isDemo ? DEMO_PROMPT : undefined),
    isDemo,
    stepMs,
    onFail: () => setPaused(true),
  });
  const [queue, setQueue] = useState<QueuedMessage[]>(() =>
    (initialQueue ?? (isDemo ? DEMO_QUEUE : [])).map((text, i) => ({
      id: `q-start-${i}`,
      text,
    }))
  );
  useQueueChange(queue, onQueueChange);
  const [draft, setDraft] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useFollow(listRef, runs);

  // When a run ends, the next message in line goes in.
  useEffect(() => {
    if (running || paused || queue.length === 0) {
      return;
    }
    const id = setTimeout(() => {
      start(queue[0].text);
      setQueue((q) => q.slice(1));
    }, 700);
    return () => clearTimeout(id);
  }, [running, paused, queue, start]);

  const sendNow = (text: string) => {
    setPaused(false);
    stop();
    start(text);
  };

  const submit = (now: boolean) => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    setDraft("");
    if (now || !(running || queue.length > 0)) {
      sendNow(text);
      return;
    }
    setQueue((q) => [...q, { id: uid("q"), text }]);
    requestAnimationFrame(() => {
      const el = listRef.current;
      el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
  };

  // A row takes its buttons with it, so focus goes to the composer. Only
  // from the keyboard: a tap shouldn't open the on-screen one.
  const toComposer = () => {
    if (document.activeElement?.matches(":focus-visible")) {
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  const move = (index: number, by: number) => {
    const to = index + by;
    if (to < 0 || to >= queue.length) {
      return;
    }
    const next = [...queue];
    next.splice(to, 0, ...next.splice(index, 1));
    setQueue(next);
    setAnnouncement(`Moved "${queue[index].text}" to position ${to + 1}`);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={running ? "running" : "idle"}
        {...props}
        className={cn(
          "mx-auto w-full max-w-[480px] rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
      >
        <header className="flex h-12 items-center gap-2 pr-2 pl-4">
          <h2 className="min-w-0 truncate font-medium text-[15px] text-zinc-950 dark:text-white">
            {title}
          </h2>
          <span className="ml-auto flex h-8 items-center text-[14px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {paused && queue.length > 0 ? (
              <button
                className={cn(
                  "relative flex h-8 items-center gap-1.5 rounded-full bg-zinc-100 px-3 font-medium text-zinc-950 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700/70",
                  FOCUS
                )}
                onClick={() => setPaused(false)}
                type="button"
              >
                <Play aria-hidden="true" className="size-3 fill-current" />
                Resume
              </button>
            ) : (
              <span className="pr-2">
                {queue.length > 0
                  ? `${queue.length} waiting`
                  : "Nothing waiting"}
              </span>
            )}
          </span>
        </header>

        {/* A fixed height, so the card never moves as messages are done. */}
        <div
          className="relative h-[332px] overflow-y-auto overscroll-contain [scrollbar-width:none]"
          ref={listRef}
        >
          <ul>
            {runs.map((run, i) => (
              <RunRow current={i === runs.length - 1} key={run.id} run={run} />
            ))}
          </ul>
          <Reorder.Group
            axis="y"
            className="mt-1.5 flex flex-col gap-1.5 px-0.5 pb-1"
            onReorder={setQueue}
            values={queue}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {queue.map((message, index) => (
                <QueueRow
                  key={message.id}
                  message={message}
                  onEdit={(text) =>
                    setQueue((q) =>
                      q.map((m) => (m.id === message.id ? { ...m, text } : m))
                    )
                  }
                  onMove={(by) => move(index, by)}
                  onRemove={() => {
                    setQueue((q) => q.filter((m) => m.id !== message.id));
                    toComposer();
                  }}
                  onSendNow={() => {
                    setQueue((q) => q.filter((m) => m.id !== message.id));
                    sendNow(message.text);
                    toComposer();
                  }}
                />
              ))}
            </AnimatePresence>
          </Reorder.Group>
        </div>
        <span aria-live="polite" className="sr-only">
          {announcement}
        </span>

        <Composer
          draft={draft}
          inputRef={inputRef}
          onChange={setDraft}
          onStop={() => {
            stop();
            setPaused(queue.length > 0);
          }}
          onSubmit={submit}
          running={running}
        />
      </div>
    </MotionConfig>
  );
}

/** A message the agent has picked up: what it's doing, then what came of it. */
function RunRow({ run, current }: { run: Run; current: boolean }) {
  const working = run.status === "running";
  let line: ReactNode = run.reply;
  if (run.error) {
    line = <span className="text-red-600 dark:text-red-400">{run.error}</span>;
  } else if (working && !(run.live && run.reply)) {
    line = run.steps[run.step] ?? "Thinking";
  } else if (run.status === "stopped" && !run.reply) {
    line = "Stopped";
  } else if (run.status === "stopped" && !run.live) {
    line = "Stopped";
  }
  return (
    <li
      className="relative flex gap-3 rounded-[20px] px-3.5 py-3"
      data-current={current ? "" : undefined}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-[20px] bg-blue-500/[0.08] transition-opacity duration-300 dark:bg-blue-400/[0.12]",
          !working && "opacity-0"
        )}
      />
      <StatusMark status={run.status} />
      <div className="relative min-w-0 flex-1">
        <p
          className={cn(
            "text-pretty text-[15px] leading-[22px] transition-colors duration-300",
            working
              ? "font-medium text-zinc-950 dark:text-white"
              : "text-zinc-950 dark:text-white"
          )}
        >
          {run.text}
        </p>
        <div className="relative min-h-[22px]">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.p
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "text-pretty text-[14px] leading-[22px]",
                working
                  ? "text-blue-700 dark:text-blue-300"
                  : "text-zinc-500 dark:text-zinc-400"
              )}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
              initial={{ opacity: 0, y: 6 }}
              // A live reply grows in place; everything else swaps.
              key={working && !run.reply ? run.step : run.status}
              transition={{ duration: 0.24, ease: EASE_OUT }}
            >
              {line}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </li>
  );
}

/** A ring that turns while it works and closes into a check. */
function StatusMark({ status }: { status: Run["status"] }) {
  const mark =
    "absolute inset-0 m-auto transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]";
  return (
    <span
      aria-hidden="true"
      className="relative mt-px size-5 shrink-0 text-zinc-500 dark:text-zinc-400"
    >
      <svg
        className={cn(
          mark,
          "size-[18px] animate-spin text-blue-600 [animation-duration:1.1s] motion-reduce:animate-none dark:text-blue-400",
          status !== "running" && "scale-50 opacity-0"
        )}
        fill="none"
        viewBox="0 0 18 18"
      >
        <title>Working</title>
        <circle
          cx="9"
          cy="9"
          r="7.5"
          stroke="currentColor"
          strokeOpacity={0.22}
          strokeWidth={2}
        />
        <path
          d="M9 1.5a7.5 7.5 0 0 1 7.5 7.5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth={2}
        />
      </svg>
      <Check
        className={cn(
          mark,
          "size-[18px] text-emerald-700 dark:text-emerald-400",
          status !== "done" && "scale-50 opacity-0"
        )}
      />
      <Square
        className={cn(
          mark,
          "size-3 fill-current",
          status !== "stopped" && "scale-50 opacity-0"
        )}
      />
    </span>
  );
}

function QueueRow({
  message,
  onEdit,
  onMove,
  onRemove,
  onSendNow,
  ref,
}: {
  message: QueuedMessage;
  onEdit: (text: string) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
  onSendNow: () => void;
  ref?: React.Ref<HTMLLIElement>;
}) {
  const controls = useDragControls();
  const [value, setValue] = useState<string | null>(null);
  const textRef = useRef<HTMLButtonElement>(null);

  const finish = (save: boolean, refocus: boolean) => {
    const text = value?.trim();
    setValue(null);
    if (save && text) {
      onEdit(text);
    }
    if (refocus) {
      requestAnimationFrame(() => textRef.current?.focus());
    }
  };

  return (
    <Reorder.Item
      animate={{ opacity: 1 }}
      className="group/row relative flex min-h-[52px] items-center gap-1 rounded-[20px] bg-white pr-2 pl-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.04)] dark:bg-zinc-800/70 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
      dragControls={controls}
      dragListener={false}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      initial={{ opacity: 0 }}
      ref={ref}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      value={message}
      whileDrag={{
        boxShadow:
          "0 0 0 1px rgb(0 0 0 / 0.1), 0 14px 28px -12px rgb(0 0 0 / 0.35)",
        zIndex: 10,
      }}
    >
      <button
        aria-label={`Move "${message.text}". Use the arrow keys to reorder`}
        className={cn(
          ICON_BUTTON,
          "cursor-grab touch-none text-zinc-400 active:cursor-grabbing dark:text-zinc-500"
        )}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            onMove(event.key === "ArrowUp" ? -1 : 1);
          }
        }}
        onPointerDown={(event) => controls.start(event)}
        type="button"
      >
        <GripVertical aria-hidden="true" className="size-4" />
      </button>
      {value === null ? (
        <button
          aria-label={`${message.text}. Edit`}
          className={cn(
            "min-w-0 flex-1 cursor-text text-pretty rounded-[12px] px-1.5 py-2 text-left text-[15px] text-zinc-950 leading-5 dark:text-white",
            FOCUS
          )}
          onClick={() => setValue(message.text)}
          ref={textRef}
          type="button"
        >
          {message.text}
        </button>
      ) : (
        <input
          aria-label="Edit message"
          autoFocus
          className="h-9 min-w-0 flex-1 rounded-[12px] bg-zinc-100 px-1.5 text-[15px] text-zinc-950 outline-none dark:bg-zinc-900 dark:text-white [@media(pointer:coarse)]:text-base"
          onBlur={() => finish(true, false)}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) {
              return;
            }
            if (event.key === "Enter") {
              event.preventDefault();
              finish(true, true);
            } else if (event.key === "Escape") {
              finish(false, true);
            }
          }}
          value={value}
        />
      )}
      <span className="flex shrink-0 items-center opacity-0 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 [@media(hover:none)]:opacity-100">
        <button
          aria-label="Do this one now"
          className={ICON_BUTTON}
          onClick={onSendNow}
          title="Do this one now"
          type="button"
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </button>
        <button
          aria-label="Remove"
          className={ICON_BUTTON}
          onClick={onRemove}
          title="Remove"
          type="button"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </span>
    </Reorder.Item>
  );
}

function Composer({
  draft,
  running,
  inputRef,
  onChange,
  onSubmit,
  onStop,
}: {
  draft: string;
  running: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (text: string) => void;
  /** `now` interrupts the run instead of joining the queue. */
  onSubmit: (now: boolean) => void;
  onStop: () => void;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter that confirms an IME candidate must not send.
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit(event.metaKey || event.ctrlKey);
    }
  };
  const stops = running && !draft.trim();
  return (
    <div className="mt-2 flex items-end gap-2 rounded-[26px] bg-zinc-100 py-1.5 pr-1.5 pl-4 transition-shadow duration-150 focus-within:shadow-[0_0_0_1.5px_rgb(0_0_0/0.5)] dark:bg-zinc-800 dark:focus-within:shadow-[0_0_0_1.5px_rgb(255_255_255/0.5)]">
      <textarea
        aria-label="Message the agent"
        className="field-sizing-content max-h-28 min-h-9 min-w-0 flex-1 resize-none bg-transparent py-2 text-[15px] text-zinc-950 leading-5 outline-none placeholder:text-zinc-500 dark:text-white dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={running ? "Add the next thing" : "Ask for something"}
        ref={inputRef}
        rows={1}
        value={draft}
      />
      {/* One button for both, so focus stays as it changes. */}
      <button
        aria-label={stops ? "Stop" : "Send"}
        className={cn(
          "relative flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-opacity duration-150 after:absolute after:-inset-1 disabled:opacity-25 dark:bg-white dark:text-zinc-900",
          FOCUS
        )}
        disabled={!(stops || draft.trim())}
        onClick={() => (stops ? onStop() : onSubmit(false))}
        type="button"
      >
        <AnimatePresence initial={false}>
          <motion.span
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex items-center justify-center"
            exit={{ opacity: 0, scale: 0.6 }}
            initial={{ opacity: 0, scale: 0.6 }}
            key={stops ? "stop" : "send"}
            transition={{ duration: 0.16, ease: EASE_OUT }}
          >
            {stops ? (
              <Square aria-hidden="true" className="size-3 fill-current" />
            ) : (
              <ArrowUp aria-hidden="true" className="size-4" />
            )}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}

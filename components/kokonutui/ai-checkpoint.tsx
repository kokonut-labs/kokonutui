"use client";

/**
 * @author: @kokonutui
 * @description: AI Checkpoint
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, History, Redo2 } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface CheckpointTurn {
  /** Stable across renders. A checkpoint sits before each turn. */
  id: string;
  /** The person's message. */
  prompt: string;
  /** The assistant's reply. */
  reply: string;
  /** What the turn changed, e.g. "Updated day 2 · 4 changes". */
  change?: string;
  /** When the checkpoint before this turn was taken, e.g. "10:42". */
  time?: string;
}

export interface AICheckpointProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The conversation, oldest first. A demo runs when omitted. */
  turns?: CheckpointTurn[];
  /**
   * The turn whose checkpoint is restored: it and every turn after it are
   * undone. Leave it out to let the component keep track itself.
   */
  restoredTo?: string | null;
  /** Called with a turn's id when its checkpoint is restored. */
  onRestore?: (id: string) => void;
  /** Called when the undone turns are brought back. */
  onRedo?: () => void;
  /** Called when a message is sent, after a restore or not. */
  onSend?: (text: string) => void;
  className?: string;
}

const APPLE = /Mac|iPhone|iPad/;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const DEMO_TURNS: CheckpointTurn[] = [
  {
    id: "t1",
    prompt: "Draft three days in Bangkok around Thonglor",
    reply:
      "Here's a loose plan: mornings close to Sukhumvit 55, one long afternoon on the river each day, and dinners within walking distance.",
    change: "Drafted the itinerary · 3 days",
    time: "10:42",
  },
  {
    id: "t2",
    prompt: "Swap the Chatuchak day for something slower",
    reply:
      "Day two is now Benjakitti Park in the morning and the Jim Thompson House after lunch, with a long massage in between.",
    change: "Updated day 2 · 4 changes",
    time: "10:46",
  },
  {
    id: "t3",
    prompt: "Add a Muay Thai class every morning",
    reply:
      "Added 7:00 classes at a gym on Soi 63. I moved breakfast later on all three days so you are not training on a full stomach.",
    change: "Updated days 1–3 · 3 changes",
    time: "10:51",
  },
];

const DEMO_REPLY: Omit<CheckpointTurn, "id" | "prompt"> = {
  reply:
    "Done. Mornings start at 9:00 with a run in Benjakitti Park instead, and the afternoons stay as they were.",
  change: "Updated days 1–3 · 2 changes",
};

/** The demo keeps its own turns, and new messages get a canned reply. */
function useDemo() {
  const [turns, setTurns] = useState(DEMO_TURNS);
  const add = (prompt: string, after: string | null) => {
    setTurns((list) => {
      const cut = after ? list.findIndex((t) => t.id === after) : list.length;
      const kept = cut < 0 ? list : list.slice(0, cut);
      const now = new Date();
      const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
      return [
        ...kept,
        { id: `n${now.getTime()}`, prompt, time, ...DEMO_REPLY },
      ];
    });
  };
  return { turns, add };
}

export default function AICheckpoint({
  turns: turnsProp,
  restoredTo: restoredProp,
  onRestore,
  onRedo,
  onSend,
  className,
  ...props
}: AICheckpointProps) {
  const isDemo = turnsProp === undefined;
  const demo = useDemo();
  const turns = turnsProp ?? demo.turns;
  const [ownRestored, setOwnRestored] = useState<string | null>(null);
  const restoredTo = restoredProp === undefined ? ownRestored : restoredProp;
  const cut = restoredTo ? turns.findIndex((t) => t.id === restoredTo) : -1;
  const kept = cut < 0 ? turns : turns.slice(0, cut);
  const undone = cut < 0 ? [] : turns.slice(cut);

  // Restoring hands the undone message back to the composer to edit.
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const restore = (id: string) => {
    const turn = turns.find((t) => t.id === id);
    setOwnRestored(id);
    setDraft(turn?.prompt ?? "");
    onRestore?.(id);
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  };

  const redo = () => {
    setOwnRestored(null);
    setDraft("");
    onRedo?.();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) {
      return;
    }
    if (isDemo) {
      demo.add(text, restoredTo);
    }
    onSend?.(text);
    setOwnRestored(null);
    setDraft("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={restoredTo ? "restored" : "live"}
        {...props}
        className={cn("flex w-full max-w-md flex-col", className)}
      >
        <ol className="flex flex-col">
          <AnimatePresence initial={false}>
            {kept.map((turn) => (
              <Turn
                key={turn.id}
                onRestore={() => restore(turn.id)}
                turn={turn}
              />
            ))}
          </AnimatePresence>
        </ol>

        <AnimatePresence initial={false}>
          {undone.length > 0 ? (
            <Undone
              count={undone.length}
              key="undone"
              onRedo={redo}
              time={undone[0].time}
            />
          ) : null}
        </AnimatePresence>

        <form
          className={cn(
            "mt-4 flex h-11 items-center gap-2 rounded-full bg-white pr-1.5 pl-4 ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:ring-white/[0.08]",
            "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)]",
            "transition-shadow duration-200 has-[input:focus-visible]:shadow-[0_0_0_4px_rgb(14_165_233/0.12),0_12px_32px_-16px_rgb(0_0_0/0.2)] has-[input:focus-visible]:ring-sky-500/40 dark:has-[input:focus-visible]:shadow-[0_0_0_4px_rgb(56_189_248/0.14)] dark:has-[input:focus-visible]:ring-sky-400/40"
          )}
          onSubmit={submit}
        >
          <input
            aria-label="Message"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-zinc-900 caret-sky-500 outline-hidden placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 [@media(pointer:coarse)]:text-base"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              const mod = e.metaKey || e.ctrlKey;
              if (
                restoredTo &&
                mod &&
                e.shiftKey &&
                e.key.toLowerCase() === "z"
              ) {
                e.preventDefault();
                redo();
              }
            }}
            placeholder={
              restoredTo ? "Edit and send again" : "Ask for a change"
            }
            ref={input}
            value={draft}
          />
          <button
            aria-label="Send message"
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full outline-hidden",
              "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:ring-2 focus-visible:ring-sky-500/50",
              draft.trim()
                ? "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] hover:bg-zinc-800 active:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                : "bg-black/5 text-black/30 dark:bg-white/10 dark:text-white/30"
            )}
            disabled={!draft.trim()}
            type="submit"
          >
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </button>
        </form>
        <p aria-live="polite" className="sr-only">
          {restoredTo
            ? `Restored. ${undone.length} ${undone.length === 1 ? "turn" : "turns"} undone.`
            : ""}
        </p>
      </div>
    </MotionConfig>
  );
}

function Turn({
  turn,
  onRestore,
}: {
  turn: CheckpointTurn;
  onRestore: () => void;
}) {
  return (
    <motion.li
      animate={{ opacity: 1, height: "auto" }}
      className="list-none overflow-hidden px-0.5"
      exit={{ opacity: 0, height: 0 }}
      initial={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      <Checkpoint onRestore={onRestore} time={turn.time} />
      <div className="flex flex-col gap-2.5 pb-2">
        <p className="max-w-[85%] self-end text-pretty rounded-[20px] rounded-br-md bg-gradient-to-b from-zinc-50 to-zinc-100 px-3.5 py-2 text-[14px] text-zinc-800 leading-snug shadow-[inset_0_1px_0_rgb(255_255_255),0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05] dark:from-zinc-800 dark:to-zinc-800/80 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:ring-white/[0.06]">
          {turn.prompt}
        </p>
        <p className="text-pretty text-[14.5px] text-zinc-800 leading-6 dark:text-zinc-200">
          {turn.reply}
        </p>
        {turn.change ? (
          <p className="flex w-fit items-center gap-1 rounded-full bg-sky-500/[0.06] py-px pr-2 pl-1.5 text-[11.5px] text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">
            <svg
              aria-hidden="true"
              className="size-3 text-sky-500 dark:text-sky-400"
              fill="none"
              viewBox="0 0 12 12"
            >
              <path
                d="M6 2.5v7M2.5 6h7"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.6"
              />
            </svg>
            {turn.change}
          </p>
        ) : null}
      </div>
    </motion.li>
  );
}

/**
 * The hairline between turns. Pointing at it lifts the label and brings
 * out Restore; on touch Restore is always there.
 */
function Checkpoint({
  time,
  onRestore,
}: {
  time?: string;
  onRestore: () => void;
}) {
  return (
    <div className="group/cp relative flex h-10 items-center gap-2">
      <Line side="left" />
      <span className="flex items-center gap-1.5 text-[11.5px] text-zinc-500 transition-colors duration-200 group-hover/cp:text-zinc-700 dark:text-zinc-400 dark:group-hover/cp:text-zinc-200">
        <History
          aria-hidden="true"
          className="size-3 transition-colors duration-200 group-hover/cp:text-sky-500 dark:group-hover/cp:text-sky-400"
        />
        Checkpoint{time ? ` · ${time}` : ""}
      </span>
      <button
        className={cn(
          "absolute top-1/2 right-0 z-10 h-6 -translate-y-1/2 rounded-full bg-gradient-to-b from-sky-400 to-sky-600 px-2.5 font-medium text-[11.5px] text-white outline-hidden",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_1px_2px_rgb(2_132_199/0.35),0_4px_12px_-4px_rgb(14_165_233/0.5)]",
          "transition-[opacity,translate,filter] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:brightness-110 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500/50 focus-visible:ring-offset-2 dark:ring-offset-zinc-950",
          "[@media(hover:none)]:bg-none [@media(hover:none)]:bg-sky-500/10 [@media(hover:none)]:text-sky-700 [@media(hover:none)]:shadow-none dark:[@media(hover:none)]:text-sky-300",
          "[@media(hover:hover)]:translate-x-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/cp:translate-x-0 [@media(hover:hover)]:group-hover/cp:opacity-100"
        )}
        onClick={onRestore}
        type="button"
      >
        Restore
      </button>
      <Line side="right" />
    </div>
  );
}

/** A hairline that fades out toward its end and lights sky on hover. */
function Line({ side }: { side: "left" | "right" }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none relative h-px flex-1"
    >
      <span
        className={cn(
          "absolute inset-0 from-transparent to-zinc-200 dark:to-zinc-800",
          side === "left" ? "bg-gradient-to-r" : "bg-gradient-to-l"
        )}
      />
      <span
        className={cn(
          "absolute inset-0 from-transparent to-sky-500/70 opacity-0 transition-opacity duration-200 group-hover/cp:opacity-100 dark:to-sky-400/70",
          side === "left" ? "bg-gradient-to-r" : "bg-gradient-to-l"
        )}
      />
    </span>
  );
}

/** True on Apple devices, where shortcuts use ⌘ instead of Ctrl. Starts true
 * so the server render matches, then checks once mounted. */
function useIsMac() {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(APPLE.test(navigator.userAgent));
  }, []);
  return mac;
}

/**
 * Where the undone turns went: a folded strip of stacked edges, one per
 * turn, with Redo.
 */
function Undone({
  count,
  time,
  onRedo,
}: {
  count: number;
  time?: string;
  onRedo: () => void;
}) {
  const mac = useIsMac();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 60);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div
      animate={{ opacity: 1, height: "auto" }}
      className="overflow-hidden"
      exit={{ opacity: 0, height: 0 }}
      initial={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      <div className="relative isolate mt-3 pb-2">
        {/* One sheet edge per undone turn, fanned under the strip. */}
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 h-11 rounded-2xl bg-zinc-100 ring-1 ring-black/[0.05] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-800/70 dark:ring-white/[0.06]"
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative layers
            key={i}
            style={{
              top: 0,
              transform: shown
                ? `translateY(${(i + 1) * 3}px) scaleX(${1 - (i + 1) * 0.04})`
                : "translateY(0px) scaleX(1)",
              zIndex: -i - 1,
            }}
          />
        ))}
        <div className="relative isolate flex h-11 items-center gap-2 overflow-hidden rounded-2xl bg-white px-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:ring-white/[0.08]">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 -z-10 w-24 bg-gradient-to-r from-sky-500/[0.12] to-transparent dark:from-sky-400/[0.14]"
          />
          <History
            aria-hidden="true"
            className="size-3.5 text-sky-600 dark:text-sky-400"
          />
          <span className="text-[13px] text-zinc-700 dark:text-zinc-300">
            Restored to {time ?? "checkpoint"}
          </span>
          <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            · {count} {count === 1 ? "turn" : "turns"} undone
          </span>
          <button
            className="ml-auto flex h-7 items-center gap-1 rounded-full px-2.5 font-medium text-[12.5px] text-zinc-700 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-sky-500/50 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            onClick={onRedo}
            type="button"
          >
            <Redo2 aria-hidden="true" className="size-3.5" />
            Redo
            <span
              aria-hidden="true"
              className="ml-0.5 hidden h-[18px] items-center rounded-[5px] bg-zinc-50 px-1 text-[10.5px] text-zinc-500 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_0_rgb(0_0_0/0.06)] sm:flex dark:bg-white/[0.05] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)] [@media(pointer:coarse)]:hidden"
            >
              {mac ? "⇧⌘Z" : "Ctrl+Shift+Z"}
            </span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

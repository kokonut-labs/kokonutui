"use client";

/**
 * @author: @kokonutui
 * @description: AI Self Check
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCcw } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** A phrase in the message that the answer has to respect. */
export interface CheckedPhrase {
  id: string;
  text: string;
  /** What the assistant found, in a few words. */
  note: string;
  /** Set when the first answer broke it: what was wrong. */
  problem?: string;
}

export type CheckStage = "looking" | "problem" | "fixing" | "passed";

export interface AISelfCheckProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The person's message, with the phrases to check in it. */
  message?: (string | CheckedPhrase)[];
  /** How many phrases are checked. A demo runs when omitted. */
  checked?: number;
  /** What is happening to the next phrase. */
  stage?: CheckStage;
  onCheckAgain?: () => void;
  /** Draws the answer. Wrap each part in the mark for its phrase. */
  children?: (part: (id: string) => PartState) => ReactNode;
}

export interface PartState {
  /** True while the phrase about this part is being looked at. */
  active: boolean;
  /** True from the moment the part breaks what was asked. */
  broken: boolean;
  /** False until the part has been corrected. */
  fixed: boolean;
}

type Mark = "waiting" | CheckStage;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-100 dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-800";

const LOOKING = "bg-sky-500/15 dark:bg-sky-400/20";
const BROKEN = "bg-red-500/12 dark:bg-red-400/20";

const DEMO_MESSAGE: (string | CheckedPhrase)[] = [
  "Plan Friday dinner ",
  { id: "people", text: "for six", note: "Every dish is sized for six." },
  ". Keep it ",
  { id: "money", text: "under €60", note: "It all comes to €52." },
  ", with ",
  {
    id: "nuts",
    text: "no nuts",
    problem: "The salad has walnuts in it.",
    note: "Swapped the walnuts for pumpkin seeds.",
  },
  ", and ready ",
  { id: "time", text: "in an hour", note: "55 minutes, start to table." },
  ".",
];

const STAGE_MS: Record<CheckStage, number> = {
  looking: 1150,
  problem: 1500,
  fixing: 1300,
  passed: 0,
};

/** Walks through the phrases: look, and if it is wrong, say so and fix it. */
function useDemoCheck(playing: boolean, phrases: CheckedPhrase[]) {
  const [checked, setChecked] = useState(0);
  const [stage, setStage] = useState<CheckStage>("looking");
  const [started, setStarted] = useState(false);
  const phrase = phrases[checked];
  const problem = phrase?.problem;
  const running = playing && phrase !== undefined;

  useEffect(() => {
    if (!running) {
      return;
    }
    const id = setTimeout(
      () => {
        if (!started) {
          setStarted(true);
        } else if (stage === "looking" && problem) {
          setStage("problem");
        } else if (stage === "problem") {
          setStage("fixing");
        } else {
          setStage("looking");
          setChecked(checked + 1);
        }
      },
      started ? STAGE_MS[stage] : 700
    );
    return () => clearTimeout(id);
  }, [running, started, stage, checked, problem]);

  return {
    checked,
    stage,
    started,
    restart: () => {
      setChecked(0);
      setStage("looking");
      setStarted(false);
    },
  };
}

export default function AISelfCheck({
  message = DEMO_MESSAGE,
  checked: checkedProp,
  stage: stageProp = "looking",
  onCheckAgain,
  children,
  className,
  ...props
}: AISelfCheckProps) {
  const phrases = message.filter(
    (piece): piece is CheckedPhrase => typeof piece !== "string"
  );
  const isDemo = checkedProp === undefined;
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.5 });
  const demo = useDemoCheck(isDemo && inView, phrases);
  const checked = checkedProp ?? demo.checked;
  const stage = isDemo ? demo.stage : stageProp;
  const started = isDemo ? demo.started : true;
  const done = checked >= phrases.length;
  const [asked, setAsked] = useState<string | null>(null);
  const [run, setRun] = useState(0);

  const markOf = (id: string): Mark => {
    const at = phrases.findIndex((phrase) => phrase.id === id);
    if (at < checked) {
      return "passed";
    }
    return at === checked && started ? stage : "waiting";
  };

  const part = (id: string): PartState => {
    const mark = markOf(id);
    const wasBroken = Boolean(
      phrases.find((phrase) => phrase.id === id)?.problem
    );
    return {
      active: asked === id || mark === "looking",
      broken: mark === "problem",
      fixed: !wasBroken || mark === "fixing" || mark === "passed",
    };
  };

  const current = asked
    ? phrases.find((phrase) => phrase.id === asked)
    : phrases[checked];
  const line = lineFor({ asked, current, done, phrases, stage, started });

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[540px] rounded-[28px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] sm:p-6 dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      data-state={done ? "done" : "checking"}
      ref={root}
      {...props}
    >
      <p className="ml-auto w-fit max-w-[92%] text-pretty rounded-[20px] bg-zinc-100 px-4 py-3 text-[15px] text-zinc-900 leading-[1.75] dark:bg-zinc-800 dark:text-zinc-100">
        {message.map((piece) =>
          typeof piece === "string" ? (
            <span key={piece}>{piece}</span>
          ) : (
            <Phrase
              active={asked === piece.id}
              key={piece.id}
              mark={markOf(piece.id)}
              onAsk={(on) => setAsked(on && done ? piece.id : null)}
              phrase={piece}
            />
          )
        )}
      </p>

      <div className="pt-6 pb-5">
        {children ? children(part) : <DinnerPlan key={run} part={part} />}
      </div>

      <div className="flex min-h-10 items-center gap-3 border-zinc-950/[0.07] border-t pt-4 dark:border-white/[0.08]">
        <output className="grid min-w-0 flex-1 text-[14px] text-zinc-600 leading-snug dark:text-zinc-300">
          <AnimatePresence initial={false}>
            <motion.span
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className={cn(
                "text-pretty [grid-area:1/1]",
                stage === "problem" &&
                  !(done || asked) &&
                  "text-red-700 dark:text-red-400"
              )}
              exit={{
                opacity: 0,
                y: -4,
                filter: "blur(3px)",
                transition: { duration: 0.12 },
              }}
              initial={{ opacity: 0, y: 5, filter: "blur(3px)" }}
              key={line}
              transition={{ duration: 0.26, ease: EASE_OUT }}
            >
              {line}
            </motion.span>
          </AnimatePresence>
        </output>
        <button
          aria-disabled={!done}
          aria-label="Check again"
          className={cn(
            "relative -my-1 -mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-[background-color,color,opacity] duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-950/[0.05] hover:text-zinc-950 aria-disabled:pointer-events-none aria-disabled:opacity-0 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
            FOCUS
          )}
          onClick={() => {
            if (!done) {
              return;
            }
            setAsked(null);
            setRun(run + 1);
            demo.restart();
            onCheckAgain?.();
          }}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

function lineFor({
  asked,
  current,
  done,
  phrases,
  stage,
  started,
}: {
  asked: string | null;
  current?: CheckedPhrase;
  done: boolean;
  phrases: CheckedPhrase[];
  stage: CheckStage;
  started: boolean;
}) {
  if (asked && current) {
    return current.note;
  }
  if (done) {
    const fixed = phrases.filter((phrase) => phrase.problem).length;
    const all = `All ${phrases.length} are met.`;
    return fixed ? `${all} ${fixed} needed a fix.` : all;
  }
  if (!(started && current)) {
    return "Checking it against your message";
  }
  if (stage === "problem") {
    return current.problem ?? "";
  }
  return stage === "fixing" ? current.note : `Checking “${current.text}”`;
}

/** Your own words, turned into the checklist. */
function Phrase({
  phrase,
  mark,
  active,
  onAsk,
}: {
  phrase: CheckedPhrase;
  mark: Mark;
  active: boolean;
  onAsk: (on: boolean) => void;
}) {
  const passed = mark === "passed";
  return (
    <button
      aria-label={passed ? `${phrase.text}: done. ${phrase.note}` : phrase.text}
      className={cn(
        "relative whitespace-nowrap rounded-[8px] leading-[1.5] transition-colors duration-200 after:absolute after:-inset-x-0.5 after:-inset-y-1.5",
        "-my-px -mr-1 -ml-0.5 py-px pr-1 pl-0.5",
        passed ? "cursor-pointer" : "cursor-default",
        (mark === "looking" || active) && LOOKING,
        mark === "problem" && BROKEN,
        passed &&
          !active &&
          "hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.07]",
        FOCUS
      )}
      onBlur={() => onAsk(false)}
      onClick={() => onAsk(!active)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          onAsk(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          onAsk(false);
        }
      }}
      type="button"
    >
      <svg
        aria-hidden="true"
        className="mr-1 inline size-3.5 align-[-1.5px]"
        fill="none"
        viewBox="0 0 14 14"
      >
        <circle
          className={cn(
            "transition-[opacity,fill] duration-200",
            mark === "waiting" && "fill-zinc-400/70 dark:fill-zinc-500",
            mark === "looking" && "fill-sky-600 dark:fill-sky-400",
            mark === "problem" && "fill-red-600 dark:fill-red-400",
            mark === "fixing" && "fill-sky-600 dark:fill-sky-400",
            passed ? "opacity-0" : "opacity-100"
          )}
          cx="7"
          cy="7"
          r="2.25"
        />
        <path
          className={cn(
            "stroke-emerald-600 transition-[stroke-dashoffset] duration-300 ease-out dark:stroke-emerald-400",
            !passed && "opacity-0"
          )}
          d="M2 7.6 5.3 10.9 12 3.6"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={passed ? 0 : 1.05}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
        />
      </svg>
      <span className="font-medium">{phrase.text}</span>
    </button>
  );
}

/** A part of the answer. It lights up with the phrase it belongs to. */
export function AnswerPart({
  state,
  className,
  children,
}: {
  state: PartState;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "-mx-1.5 -my-0.5 rounded-[9px] px-1.5 py-0.5 transition-colors duration-200",
        state.active && LOOKING,
        state.broken && BROKEN,
        className
      )}
    >
      {children}
    </span>
  );
}

/* Demo: a dinner plan with one mistake in it. */

function DinnerPlan({ part }: { part: (id: string) => PartState }) {
  const nuts = part("nuts");
  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-4">
        <Dish course="Starter">
          <AnswerPart className="inline-block" state={nuts}>
            Beetroot and feta salad
            <br />
            <Correction
              fixed={nuts.fixed}
              now="with pumpkin seeds"
              was="with walnuts"
            />
          </AnswerPart>
        </Dish>
        <Dish course="Main">Roast chicken with lemon and potatoes</Dish>
        <Dish course="Dessert">Pears baked in honey</Dish>
      </ul>
      <dl className="flex flex-wrap gap-x-7 gap-y-3 pl-[84px] text-[14px]">
        <Fact label="Serves" state={part("people")} value="6" />
        <Fact label="Cost" state={part("money")} value="€52" />
        <Fact label="Time" state={part("time")} value="55 min" />
      </dl>
    </div>
  );
}

function Dish({ course, children }: { course: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[68px_minmax(0,1fr)] gap-4 text-[15px] leading-normal">
      <span className="text-zinc-500 dark:text-zinc-400">{course}</span>
      <span className="font-medium text-zinc-950 dark:text-white">
        {children}
      </span>
    </li>
  );
}

function Fact({
  label,
  value,
  state,
}: {
  label: string;
  value: string;
  state: PartState;
}) {
  return (
    <AnswerPart className="flex gap-1.5" state={state}>
      <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="font-medium text-zinc-950 tabular-nums dark:text-white">
        {value}
      </dd>
    </AnswerPart>
  );
}

/** Strikes the wrong words out, then writes the right ones in their place. */
function Correction({
  was,
  now,
  fixed,
}: {
  was: string;
  now: string;
  fixed: boolean;
}) {
  const still = useReducedMotion();
  const gone = "inset(0 100% 0 0)";
  return (
    <span className="relative inline-grid">
      <motion.span
        animate={{ opacity: fixed ? 0 : 1 }}
        aria-hidden={fixed}
        className="relative w-fit [grid-area:1/1]"
        initial={false}
        transition={{ duration: 0.18, delay: fixed ? 0.34 : 0 }}
      >
        {was}
        <motion.span
          animate={{ scaleX: fixed ? 1 : 0 }}
          className="absolute inset-x-0 top-[54%] h-[1.5px] origin-left bg-red-600 dark:bg-red-400"
          initial={false}
          transition={{ duration: still ? 0 : 0.26, ease: EASE_OUT }}
        />
      </motion.span>
      <motion.span
        animate={{ clipPath: fixed ? "inset(0 0% 0 0)" : gone }}
        aria-hidden={!fixed}
        className="text-emerald-700 [grid-area:1/1] dark:text-emerald-400"
        initial={false}
        transition={{
          duration: fixed && !still ? 0.5 : 0,
          delay: fixed && !still ? 0.5 : 0,
          ease: [0.32, 0.72, 0, 1],
        }}
      >
        {now}
      </motion.span>
    </span>
  );
}

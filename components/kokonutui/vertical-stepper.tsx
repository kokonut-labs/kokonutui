"use client";

/**
 * @author: @dorianbaffier
 * @description: Vertical Stepper
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronDown } from "lucide-react";
import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface VerticalStep {
  id: string;
  title: string;
  /** One line under the title in the open list. */
  detail?: string;
}

export interface VerticalStepperProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  steps?: VerticalStep[];
  /** The current step, from 0. Equal to `steps.length` when all are done. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (index: number) => void;
  defaultOpen?: boolean;
}

const DEFAULT_STEPS: VerticalStep[] = [
  { id: "account", title: "Create your account", detail: "maya@northwind.co" },
  { id: "domain", title: "Connect a domain", detail: "northwind.co" },
  { id: "invite", title: "Invite your team", detail: "Up to 10 people" },
  { id: "customers", title: "Import customers", detail: "CSV or Stripe" },
  { id: "launch", title: "Go live", detail: "Takes a minute" },
];

const HEADER = 72;
const ROW = 56;
const BOTTOM = 10;
const R = 20;
/** Center of the ring, and x of the rail it uncoils into. */
const CX = 36;
const RAIL = 36;
const UNCOIL = { type: "spring", stiffness: 190, damping: 27 } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const HALF_PI = Math.PI / 2;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A point on the wire. At `t` 0 the wire is a closed ring; as `t` goes to 1 it
 * loses its bend and straightens into the rail beside the list.
 */
function wirePoint(at: number, t: number, count: number) {
  const length = mix(2 * Math.PI * R, ROW * count, t);
  const turn = 2 * Math.PI * (1 - t);
  const heading = HALF_PI * t;
  const x0 = mix(CX, RAIL, t);
  const y0 = mix(HEADER / 2 - R, HEADER, t);
  const s = at * length;
  if (turn < 0.001) {
    return [x0 + Math.cos(heading) * s, y0 + Math.sin(heading) * s];
  }
  const bend = turn / length;
  return [
    x0 + (Math.sin(heading + bend * s) - Math.sin(heading)) / bend,
    y0 - (Math.cos(heading + bend * s) - Math.cos(heading)) / bend,
  ];
}

function wire(from: number, to: number, t: number, count: number) {
  const points = 14;
  let d = "";
  for (let i = 0; i <= points; i++) {
    const [x, y] = wirePoint(mix(from, to, i / points), t, count);
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

function Segment({
  index,
  count,
  t,
  state,
  reduced,
}: {
  index: number;
  count: number;
  t: MotionValue<number>;
  state: "done" | "current" | "ahead";
  reduced: boolean;
}) {
  const from = useTransform(t, (v) => (index + mix(0.1, 0.13, v)) / count);
  const to = useTransform(t, (v) => (index + mix(0.9, 0.87, v)) / count);
  const d = useTransform(() => wire(from.get(), to.get(), t.get(), count));
  const drawn = { done: 1, current: 0.5, ahead: 0 }[state];
  return (
    <>
      <motion.path
        className="stroke-zinc-200 dark:stroke-zinc-700"
        d={d}
        strokeWidth={4}
      />
      <motion.path
        animate={{ pathLength: drawn, opacity: drawn ? 1 : 0 }}
        className="stroke-blue-600 dark:stroke-blue-500"
        d={d}
        initial={false}
        strokeWidth={4}
        transition={
          reduced
            ? { duration: 0 }
            : {
                pathLength: { duration: 0.45, ease: EASE_OUT },
                opacity: { duration: 0.05 },
              }
        }
      />
    </>
  );
}

/**
 * A stepper that fits in one row. The ring counts the steps; open it and the
 * ring uncoils into the rail of the full list.
 */
export default function VerticalStepper({
  steps = DEFAULT_STEPS,
  value,
  defaultValue = 2,
  onValueChange,
  defaultOpen = false,
  className,
  ...props
}: VerticalStepperProps) {
  const [inner, setInner] = useState(defaultValue);
  const index = value ?? inner;
  const count = steps.length;
  const complete = index >= count;
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion() ?? false;
  const listId = useId();
  const was = useRef(index);
  const direction = index >= was.current ? 1 : -1;
  useEffect(() => {
    was.current = index;
  }, [index]);

  const t = useMotionValue(defaultOpen ? 1 : 0);
  const height = useTransform(t, (v) =>
    mix(HEADER, HEADER + ROW * count + BOTTOM, v)
  );
  const rows = useTransform(t, [0.55, 1], [0, 1]);
  const rowsX = useTransform(t, [0.4, 1], [10, 0]);
  const chevron = useTransform(t, [0, 1], [0, 180]);
  const titleX = useTransform(t, [0, 0.6], [0, -48]);
  const count0 = useTransform(t, [0, 0.35], [1, 0]);

  useEffect(() => {
    const controls = animate(
      t,
      open ? 1 : 0,
      reduced ? { duration: 0 } : UNCOIL
    );
    return () => controls.stop();
  }, [open, reduced, t]);

  const title = complete ? "All set" : steps[index].title;
  let next = "You can change any step later";
  if (!complete) {
    next = index + 1 < count ? `Next: ${steps[index + 1].title}` : "Last step";
  }
  const roll = {
    initial: { opacity: 0, y: reduced ? 0 : direction * 14 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: reduced ? 0 : direction * -14 },
    transition: { duration: 0.24, ease: EASE_OUT },
  };

  return (
    <motion.div
      {...(props as ComponentProps<typeof motion.div>)}
      className={cn(
        "relative w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.05),0_12px_32px_-16px_rgba(0,0,0,0.12)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
        className
      )}
      style={{ ...props.style, height }}
    >
      <button
        aria-controls={listId}
        aria-expanded={open}
        className="group absolute inset-x-0 top-0 flex touch-manipulation items-center rounded-3xl pr-4 pl-[72px] text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset"
        onClick={() => setOpen((o) => !o)}
        style={{ height: HEADER }}
        type="button"
      >
        <motion.span
          aria-hidden
          className="absolute top-0 left-0 flex w-[72px] items-center justify-center font-semibold text-[13px] text-zinc-900 tabular-nums dark:text-zinc-50"
          style={{ height: HEADER, opacity: count0 }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={complete ? "done" : index} {...roll}>
              {complete ? (
                <svg
                  aria-hidden="true"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.25"
                  viewBox="0 0 24 24"
                >
                  <path d="M5.5 12.5 10 17 18.5 7.5" />
                </svg>
              ) : (
                index + 1
              )}
            </motion.span>
          </AnimatePresence>
        </motion.span>
        <motion.span
          className="relative block h-10 min-w-0 flex-1"
          style={{ x: titleX }}
        >
          <span className="sr-only">
            {complete ? "" : `Step ${index + 1} of ${count}: `}
          </span>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              className="absolute inset-0 flex flex-col justify-center"
              key={title}
              {...roll}
            >
              <span className="truncate font-medium text-[15px] text-zinc-900 leading-5 dark:text-zinc-50">
                {title}
              </span>
              <span className="truncate text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
                {next}
              </span>
            </motion.span>
          </AnimatePresence>
        </motion.span>
        <motion.span
          className="ml-2 text-zinc-400 transition-colors duration-150 group-hover:text-zinc-900 dark:text-zinc-500 dark:group-hover:text-zinc-50"
          style={{ rotate: chevron }}
        >
          <ChevronDown aria-hidden className="size-[18px]" strokeWidth={2} />
        </motion.span>
      </button>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 overflow-visible"
        fill="none"
        height={HEADER}
        strokeLinecap="round"
        strokeLinejoin="round"
        width={HEADER}
      >
        {steps.map((step, i) => {
          let state: "done" | "current" | "ahead" = "ahead";
          if (i < index) {
            state = "done";
          } else if (i === index) {
            state = "current";
          }
          return (
            <Segment
              count={count}
              index={i}
              key={step.id}
              reduced={reduced}
              state={state}
              t={t}
            />
          );
        })}
      </svg>
      <motion.ol
        className="absolute inset-x-0 pr-2.5 pl-[52px]"
        id={listId}
        inert={!open}
        style={{ top: HEADER, opacity: rows, x: rowsX }}
      >
        {steps.map((step, i) => {
          const reachable = i < index;
          return (
            <li
              aria-current={i === index ? "step" : undefined}
              key={step.id}
              style={{ height: ROW }}
            >
              <button
                className={cn(
                  "flex size-full items-center gap-3 rounded-2xl px-2.5 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset",
                  reachable
                    ? "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    : "cursor-default"
                )}
                disabled={!reachable}
                onClick={() => {
                  setInner(i);
                  onValueChange?.(i);
                }}
                type="button"
              >
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate font-medium text-[14px] leading-5",
                      i > index
                        ? "text-zinc-500 dark:text-zinc-400"
                        : "text-zinc-900 dark:text-zinc-50"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="block truncate text-[12px] text-zinc-500 leading-4 dark:text-zinc-400">
                    {step.detail}
                  </span>
                </span>
                {reachable ? (
                  <span className="text-[12px] text-zinc-500 dark:text-zinc-400">
                    Edit
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </motion.ol>
    </motion.div>
  );
}

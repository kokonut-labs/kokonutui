"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import {
  AlignStartVertical,
  Crop,
  type LucideIcon,
  SquareRoundCorner,
  Wand,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  type Transition,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface DemoTooltipContent {
  label: string;
  /** One line that joins the label once the drawing is showing. */
  hint: string;
  /** A small looping drawing, 208 by 96. */
  demo: ReactNode;
}

const DWELL_MS = 550;
const OPEN = { type: "spring", duration: 0.4, bounce: 0.08 } as const;
const LOOP: Transition = {
  duration: 2.6,
  repeat: Number.POSITIVE_INFINITY,
  times: [0, 0.18, 0.45, 0.85, 1],
  ease: [0.65, 0, 0.35, 1],
};

/** A loop that goes there, rests, and comes back. Still when motion is off. */
function useLoop() {
  const reduced = useReducedMotion();
  return (from: number, to: number) =>
    reduced ? to : [from, from, to, to, from];
}

function CropDemo() {
  const loop = useLoop();
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 208 96">
      <rect fill="#fed7aa" height="72" rx="4" width="112" x="48" y="12" />
      <circle cx="120" cy="38" fill="#ea580c" r="9" />
      <path
        d="m48 72 28-26 22 20 16-14 46 28v0a4 4 0 0 1-4 4H52a4 4 0 0 1-4-4z"
        fill="#7c2d12"
      />
      <motion.path
        animate={{ opacity: loop(0, 0.7) }}
        d="M48 12h112v72H48zM92 20v48h48V20z"
        fill="#18181b"
        fillRule="evenodd"
        initial={false}
        transition={LOOP}
      />
      <motion.rect
        animate={{
          x: loop(48, 92),
          y: loop(12, 20),
          width: loop(112, 48),
          height: loop(72, 48),
        }}
        initial={false}
        stroke="#fff"
        strokeWidth="2"
        transition={LOOP}
      />
    </svg>
  );
}

const BARS = [
  { y: 16, width: 92, x: 72, fill: "#38bdf8" },
  { y: 40, width: 60, x: 96, fill: "#f4f4f5" },
  { y: 64, width: 76, x: 58, fill: "#a1a1aa" },
];

function AlignDemo() {
  const loop = useLoop();
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 208 96">
      <motion.path
        animate={{ opacity: loop(0.15, 1) }}
        d="M50 6v84"
        initial={false}
        stroke="#fb7185"
        strokeWidth="1.5"
        transition={LOOP}
      />
      {BARS.map((bar, index) => (
        <motion.rect
          animate={{ x: loop(bar.x, 51) }}
          fill={bar.fill}
          height="16"
          initial={false}
          key={bar.y}
          rx="4"
          transition={{ ...LOOP, delay: index * 0.05 }}
          width={bar.width}
          y={bar.y}
        />
      ))}
    </svg>
  );
}

function CornerDemo() {
  const loop = useLoop();
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 208 96">
      <motion.rect
        animate={{ rx: loop(0, 26) }}
        fill="#34d399"
        height="64"
        initial={false}
        transition={LOOP}
        width="104"
        x="52"
        y="16"
      />
      <motion.circle
        animate={{ cx: loop(62, 78), cy: loop(26, 42) }}
        fill="#fff"
        initial={false}
        r="4"
        stroke="#065f46"
        strokeWidth="1.5"
        transition={LOOP}
      />
    </svg>
  );
}

function CutoutDemo() {
  const loop = useLoop();
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 208 96">
      <defs>
        <pattern
          height="12"
          id="cutout-check"
          patternUnits="userSpaceOnUse"
          width="12"
        >
          <path d="M0 0h12v12H0z" fill="#3f3f46" />
          <path d="M0 0h6v6H0zM6 6h6v6H6z" fill="#52525b" />
        </pattern>
      </defs>
      <rect
        fill="url(#cutout-check)"
        height="72"
        rx="4"
        width="112"
        x="48"
        y="12"
      />
      <motion.g
        animate={{ opacity: loop(1, 0) }}
        initial={false}
        transition={LOOP}
      >
        <rect fill="#c4b5fd" height="72" rx="4" width="112" x="48" y="12" />
        <path
          d="M48 62h112v18a4 4 0 0 1-4 4H52a4 4 0 0 1-4-4z"
          fill="#8b5cf6"
        />
      </motion.g>
      {/* A plant in a pot, the part that stays. */}
      <path d="M92 58h24l-3 20H95z" fill="#ea580c" />
      <path
        d="M104 58c0-14-4-22-16-26 0 14 5 22 16 26zm0 0c0-18 4-28 16-34 2 16-3 28-16 34z"
        fill="#4ade80"
      />
    </svg>
  );
}

const measure = (label: string) => label.length * 7 + 22;

function Content({ item }: { item: DemoTooltipContent & { id: string } }) {
  const [full, setFull] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setFull(true), DWELL_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <motion.div
      animate={{
        width: full ? 224 : measure(item.label),
        height: full ? 164 : 32,
      }}
      className="relative overflow-hidden rounded-[14px] bg-zinc-900 text-white shadow-[0_12px_32px_-12px_rgb(0_0_0/0.5)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
      initial={false}
      transition={OPEN}
    >
      {/* Fixed size and pinned to the bottom, so growing only uncovers it. */}
      <div className="absolute bottom-0 left-1/2 w-56 -translate-x-1/2">
        <motion.div
          animate={{ opacity: full ? 1 : 0 }}
          className="m-2 mb-0 h-24 overflow-hidden rounded-lg bg-zinc-800 dark:bg-zinc-900"
          initial={false}
          transition={{ duration: 0.25 }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key={item.id}
              transition={{ duration: 0.2 }}
            >
              {item.demo}
            </motion.div>
          </AnimatePresence>
        </motion.div>
        <div className="relative h-[60px] text-center">
          <motion.p
            animate={{ y: full ? 10 : 34 }}
            className="absolute inset-x-0 top-0 font-medium text-[13px] leading-5"
            initial={false}
            transition={OPEN}
          >
            {item.label}
          </motion.p>
          <motion.p
            animate={{ opacity: full ? 1 : 0 }}
            className="absolute inset-x-2 top-[31px] text-xs text-zinc-300 leading-4"
            initial={false}
            transition={{ duration: 0.2, delay: full ? 0.08 : 0 }}
          >
            {item.hint}
          </motion.p>
        </div>
      </div>
    </motion.div>
  );
}

const TOOLS: (DemoTooltipContent & { id: string; Icon: LucideIcon })[] = [
  {
    id: "crop",
    label: "Crop",
    hint: "Keep only what’s in the frame",
    demo: <CropDemo />,
    Icon: Crop,
  },
  {
    id: "align",
    label: "Align left",
    hint: "Line up the left edges",
    demo: <AlignDemo />,
    Icon: AlignStartVertical,
  },
  {
    id: "corners",
    label: "Round corners",
    hint: "Drag the dot inward",
    demo: <CornerDemo />,
    Icon: SquareRoundCorner,
  },
  {
    id: "cutout",
    label: "Remove background",
    hint: "Leaves the subject on clear",
    demo: <CutoutDemo />,
    Icon: Wand,
  },
];

export function TooltipDemoDemo() {
  const [handle] = useState(() =>
    Tooltip.createHandle<(typeof TOOLS)[number]>()
  );
  const [active, setActive] = useState("crop");
  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delay={350} timeout={300}>
        <div
          aria-label="Image tools"
          className="flex rounded-2xl bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.08)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
          role="toolbar"
        >
          {TOOLS.map((tool) => (
            <Tooltip.Trigger
              aria-label={tool.label}
              aria-pressed={active === tool.id}
              className={cn(
                "grid size-11 place-items-center rounded-xl text-zinc-500 transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset dark:text-zinc-400 dark:hover:text-zinc-100",
                active === tool.id &&
                  "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
              )}
              handle={handle}
              key={tool.id}
              onClick={() => setActive(tool.id)}
              payload={tool}
            >
              <tool.Icon aria-hidden="true" className="size-[18px]" />
            </Tooltip.Trigger>
          ))}
        </div>
        <Tooltip.Root disableHoverablePopup handle={handle}>
          {({ payload }) => (
            <Tooltip.Portal>
              <Tooltip.Positioner
                className="pointer-events-none z-50 transition-[top,left,right,bottom,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] data-instant:transition-none motion-reduce:transition-none"
                sideOffset={8}
              >
                {/* Always full size, so the tooltip can grow without moving. */}
                <Tooltip.Popup className="flex h-[164px] w-56 items-end justify-center transition-[opacity,translate] duration-150 ease-out data-starting-style:translate-y-1 data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100">
                  {payload && <Content item={payload} />}
                </Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          )}
        </Tooltip.Root>
      </Tooltip.Provider>
    </MotionConfig>
  );
}

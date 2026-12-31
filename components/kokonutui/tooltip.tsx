"use client";

/**
 * @author: @dorianbaffier
 * @description: Tooltip
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import {
  AlignStartVertical,
  Crop,
  type LucideIcon,
  SquareRoundCorner,
  Wand,
} from "lucide-react";
import { motion, type Transition, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const OPEN_MS = 200;
const GROW_MS = 250;
const FULL_W = 224;
const LABEL_PAD = 11;

interface TooltipContent {
  id: string;
  label: string;
  hint?: ReactNode;
  demo?: ReactNode;
}

type Handle = ReturnType<
  typeof BaseTooltip.createHandle<TooltipContent | undefined>
>;

const HandleContext = createContext<Handle | null>(null);

// Everything that moves is a clip, a transform or an opacity, so the box never
// lays out again while it grows, and a change of mind turns it around midway.
const EASE = "ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:duration-0";

function Panel({ content }: { content: TooltipContent }) {
  const [rested, setRested] = useState(false);
  const [inset, setInset] = useState(FULL_W / 2 - 40);
  const label = useRef<HTMLSpanElement>(null);
  const full = rested && content.demo !== undefined;

  // Each button starts the wait again, so it never opens mid-sweep.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new button restarts it
  useEffect(() => {
    const timer = window.setTimeout(() => setRested(true), GROW_MS);
    return () => window.clearTimeout(timer);
  }, [content.id]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new label has a new width
  useLayoutEffect(() => {
    const width = label.current?.offsetWidth ?? 0;
    setInset(Math.max(0, (FULL_W - width) / 2 - LABEL_PAD));
  }, [content.label]);

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col bg-zinc-900 text-white transition-[clip-path] duration-200 group-data-[side=bottom]/tip:flex-col-reverse dark:bg-zinc-800",
        EASE,
        "[clip-path:inset(0_0_0_0_round_16px)] not-data-full:[clip-path:inset(132px_var(--in)_0_var(--in)_round_11px)] group-data-[side=bottom]/tip:not-data-full:[clip-path:inset(0_var(--in)_132px_var(--in)_round_11px)]"
      )}
      data-full={full ? "" : undefined}
      style={{ "--in": `${inset}px` } as CSSProperties}
    >
      <div
        className={cn(
          "relative m-2 mb-0 h-24 shrink-0 overflow-hidden rounded-[10px] bg-zinc-800 transition-opacity duration-150 group-data-[side=bottom]/tip:mt-0 group-data-[side=bottom]/tip:mb-2 dark:bg-zinc-900",
          full ? "opacity-100" : "opacity-0"
        )}
      >
        {/* Mounted as it opens, so the drawing always starts from the top. */}
        {full && (
          <div
            className="absolute inset-0 starting:opacity-0 transition-opacity duration-150"
            key={content.id}
          >
            {content.demo}
          </div>
        )}
      </div>
      <div className="relative min-h-0 flex-1 text-center">
        <span
          className={cn(
            "absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-medium text-[13px] leading-5 transition-transform duration-200",
            EASE,
            full
              ? "translate-y-[10px]"
              : "translate-y-[34px] group-data-[side=bottom]/tip:translate-y-[6px]"
          )}
          ref={label}
        >
          {content.label}
        </span>
        <span
          className={cn(
            "absolute inset-x-2 top-[31px] text-xs text-zinc-300 leading-4 transition-opacity duration-150",
            full ? "opacity-100" : "opacity-0"
          )}
        >
          {content.hint}
        </span>
      </div>
    </div>
  );
}

export interface TooltipGroupProps {
  children: ReactNode;
  /** Milliseconds before the first tooltip shows. */
  delay?: number;
  side?: "top" | "bottom";
}

/** One tooltip shared by every `Tooltip` inside, so it slides between them. */
export function TooltipGroup({
  children,
  delay = OPEN_MS,
  side = "top",
}: TooltipGroupProps) {
  const [handle] = useState(() =>
    BaseTooltip.createHandle<TooltipContent | undefined>()
  );
  return (
    <HandleContext value={handle}>
      <BaseTooltip.Provider delay={delay} timeout={300}>
        {children}
        <BaseTooltip.Root disableHoverablePopup handle={handle}>
          {({ payload }) => (
            <BaseTooltip.Portal>
              <BaseTooltip.Positioner
                className={cn(
                  "pointer-events-none z-50 transition-[top,left,right,bottom,transform] duration-200 data-instant:transition-none",
                  EASE
                )}
                collisionPadding={8}
                side={side}
                sideOffset={8}
              >
                {/* Always full size, so it can grow without being placed again. */}
                <BaseTooltip.Popup className="group/tip h-[164px] w-56 drop-shadow-[0_6px_12px_rgb(0_0_0/0.22)] transition-[opacity,translate] duration-150 ease-out data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1 data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-75 dark:drop-shadow-[0_0_0.5px_rgb(255_255_255/0.5)]">
                  {payload && <Panel content={payload} />}
                </BaseTooltip.Popup>
              </BaseTooltip.Positioner>
            </BaseTooltip.Portal>
          )}
        </BaseTooltip.Root>
      </BaseTooltip.Provider>
    </HandleContext>
  );
}

export interface TooltipProps
  extends Omit<
    ComponentProps<typeof BaseTooltip.Trigger>,
    "children" | "handle" | "payload" | "render"
  > {
  label: string;
  /** One line under the label, shown with the drawing. */
  hint?: ReactNode;
  /** A small drawing, 208 by 96. The tooltip opens into it after a moment. */
  demo?: ReactNode;
  /** The button it belongs to. */
  children: ReactElement<Record<string, unknown>>;
}

/** Use it inside a `TooltipGroup`. Without a `demo` it stays a plain label. */
export function Tooltip({
  label,
  hint,
  demo,
  children,
  ...props
}: TooltipProps) {
  const id = useId();
  const handle = useContext(HandleContext);
  if (!handle) {
    throw new Error("Tooltip needs a TooltipGroup around it.");
  }
  return (
    <BaseTooltip.Trigger
      {...props}
      handle={handle}
      payload={{ id, label, hint, demo }}
      render={children}
    />
  );
}

const LOOP: Transition = {
  duration: 2.2,
  repeat: Number.POSITIVE_INFINITY,
  times: [0, 0.3, 0.68, 0.9, 1],
  ease: [0.65, 0, 0.35, 1],
};

/** Goes there at once, rests, and comes back. Still when motion is off. */
function useLoop() {
  const reduced = useReducedMotion();
  return (from: number, to: number) =>
    reduced ? to : [from, to, to, from, from];
}

function CropDrawing() {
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

function AlignDrawing() {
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
          transition={{ ...LOOP, delay: index * 0.04 }}
          width={bar.width}
          y={bar.y}
        />
      ))}
    </svg>
  );
}

function CornerDrawing() {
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

function CutoutDrawing() {
  const loop = useLoop();
  const id = useId();
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 208 96">
      <defs>
        <pattern height="12" id={id} patternUnits="userSpaceOnUse" width="12">
          <path d="M0 0h12v12H0z" fill="#3f3f46" />
          <path d="M0 0h6v6H0zM6 6h6v6H6z" fill="#52525b" />
        </pattern>
      </defs>
      <rect fill={`url(#${id})`} height="72" rx="4" width="112" x="48" y="12" />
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
      {/* The plant is the part that stays. */}
      <path d="M92 58h24l-3 20H95z" fill="#ea580c" />
      <path
        d="M104 58c0-14-4-22-16-26 0 14 5 22 16 26zm0 0c0-18 4-28 16-34 2 16-3 28-16 34z"
        fill="#4ade80"
      />
    </svg>
  );
}

const TOOLS: {
  id: string;
  label: string;
  hint: string;
  demo: ReactNode;
  Icon: LucideIcon;
}[] = [
  {
    id: "crop",
    label: "Crop",
    hint: "Keep only what’s in the frame",
    demo: <CropDrawing />,
    Icon: Crop,
  },
  {
    id: "align",
    label: "Align left",
    hint: "Line up the left edges",
    demo: <AlignDrawing />,
    Icon: AlignStartVertical,
  },
  {
    id: "corners",
    label: "Round corners",
    hint: "Drag the dot inward",
    demo: <CornerDrawing />,
    Icon: SquareRoundCorner,
  },
  {
    id: "cutout",
    label: "Remove background",
    hint: "Leaves the subject on clear",
    demo: <CutoutDrawing />,
    Icon: Wand,
  },
];

export default function TooltipToolbar({
  className,
  ...props
}: Omit<ComponentProps<"div">, "children">) {
  const [active, setActive] = useState("crop");
  return (
    <TooltipGroup>
      <div
        aria-label="Image tools"
        className={cn(
          "flex w-fit rounded-2xl bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.08)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
          className
        )}
        role="toolbar"
        {...props}
      >
        {TOOLS.map(({ id, label, hint, demo, Icon }) => (
          <Tooltip demo={demo} hint={hint} key={id} label={label}>
            <button
              aria-label={label}
              aria-pressed={active === id}
              className="grid size-11 place-items-center rounded-xl text-zinc-500 transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset aria-pressed:bg-zinc-100 aria-pressed:text-zinc-900 dark:text-zinc-400 dark:aria-pressed:bg-zinc-800 dark:aria-pressed:text-zinc-50 dark:hover:text-zinc-100"
              onClick={() => setActive(id)}
              type="button"
            >
              <Icon aria-hidden="true" className="size-[18px]" />
            </button>
          </Tooltip>
        ))}
      </div>
    </TooltipGroup>
  );
}

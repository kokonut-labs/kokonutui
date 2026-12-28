"use client";

/**
 * @author: @kokonutui
 * @description: AI Model Selector
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface EffortLevel {
  id: string;
  label: string;
  /** One line on the trade-off, shown under the track. */
  hint?: string;
}

export interface ModelOption {
  id: string;
  name: string;
  description?: string;
  /**
   * A mark shown before the name. Claude, GPT, Gemini and Grok models get
   * their own; anything else gets its first letter.
   */
  icon?: ReactNode;
  /** Effort levels the model supports, lowest first. */
  efforts: EffortLevel[];
  /**
   * Effort to start on when this is the first model shown. Switching models
   * keeps the effort in use, or the closest one the new model has.
   */
  defaultEffort?: string;
}

export interface ModelSelection {
  model: string;
  effort: string;
}

interface AIModelSelectorProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "defaultValue" | "onChange"
  > {
  models?: ModelOption[];
  /** Controlled selection. Pair with `onValueChange`. */
  value?: ModelSelection;
  defaultValue?: ModelSelection;
  onValueChange?: (value: ModelSelection) => void;
  /** @deprecated Use `onValueChange`. */
  onChange?: (value: ModelSelection) => void;
  defaultOpen?: boolean;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const LOW: EffortLevel = {
  id: "low",
  label: "Low",
  hint: "Answers right away. Best for quick edits and lookups.",
};
const MEDIUM: EffortLevel = {
  id: "medium",
  label: "Medium",
  hint: "Thinks briefly first. A good default for most work.",
};
const HIGH: EffortLevel = {
  id: "high",
  label: "High",
  hint: "Thinks longer on hard problems. Slower, uses more tokens.",
};
const MAX: EffortLevel = {
  id: "max",
  label: "Max",
  hint: "No limit on thinking. For the hardest tasks only.",
};

const EXTRA_HIGH: EffortLevel = {
  id: "xhigh",
  label: "Extra",
  hint: "Thinks for a long time. For research and tricky problems.",
};

const DEMO_MODELS: ModelOption[] = [
  {
    id: "opus",
    name: "Claude Opus 5.6",
    description: "Complex work, start to finish",
    efforts: [LOW, MEDIUM, HIGH, MAX],
    defaultEffort: "high",
  },
  {
    id: "sonnet",
    name: "Claude Sonnet 5.6",
    description: "Everyday tasks, fast",
    efforts: [LOW, MEDIUM, HIGH],
    defaultEffort: "medium",
  },
  {
    id: "gpt",
    name: "GPT-5.6",
    description: "Agents and tools",
    efforts: [LOW, MEDIUM, HIGH, EXTRA_HIGH],
    defaultEffort: "medium",
  },
  {
    id: "gemini",
    name: "Gemini 4 Argon",
    description: "Very long documents",
    efforts: [LOW, MEDIUM, HIGH],
    defaultEffort: "high",
  },
  {
    id: "grok",
    name: "Grok 4.7",
    description: "What is happening right now",
    efforts: [LOW, MEDIUM, HIGH, EXTRA_HIGH],
    defaultEffort: "high",
  },
];

// Decorative: the mark sits next to the model name, which carries the label.
const CLAUDE_MARK = (
  <svg aria-hidden="true" fill="#D97757" viewBox="0 0 256 257">
    <path d="m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z" />
  </svg>
);

const OPENAI_MARK = (
  <svg aria-hidden="true" fill="currentColor" viewBox="96 96 419 419">
    <path
      clipRule="evenodd"
      d="M252.794 108.802C289.191 99.0484 326.265 110.305 351.148 135.135C385.113 126.072 422.85 134.862 449.492 161.505C476.136 188.149 484.925 225.888 475.862 259.85V259.854C500.696 284.735 511.95 321.81 502.198 358.207C492.447 394.602 464.161 421.084 430.215 430.217C421.083 464.162 394.603 492.448 358.206 502.199C321.812 511.951 284.734 500.693 259.852 475.864C225.887 484.927 188.15 476.137 161.507 449.495C134.864 422.851 126.073 385.111 135.136 351.149C110.304 326.266 99.0496 289.192 108.801 252.795C118.552 216.4 146.84 189.918 180.784 180.785C189.917 146.841 216.396 118.553 252.794 108.802ZM374.292 407.145C374.292 411.271 372.092 415.086 368.517 417.148L283.723 466.102C302.487 480.585 327.555 486.459 352.217 479.852C386.997 470.532 410.068 439.312 410.555 405.006V317.717C410.555 315.08 409.125 312.621 406.843 311.303L374.292 292.509V407.145ZM251.868 415.897C248.296 417.959 243.893 417.959 240.317 415.897L155.526 366.942C152.366 390.436 159.811 415.08 177.866 433.136H177.863C203.325 458.594 241.896 462.962 271.85 446.232L347.449 402.586C349.735 401.268 351.148 398.8 351.148 396.163V358.579L251.868 415.897ZM368.602 220.628C366.319 219.309 363.474 219.318 361.191 220.637L328.641 239.431L427.921 296.749C431.496 298.811 433.697 302.627 433.697 306.752V404.661C455.622 395.654 473.244 376.881 479.851 352.218C489.169 317.442 473.668 281.85 444.201 264.274L368.602 220.628ZM177.303 206.34C155.377 215.348 137.756 234.122 131.148 258.783C121.832 293.561 137.331 329.153 166.799 346.727L242.398 390.373C244.68 391.692 247.525 391.684 249.807 390.366L282.357 371.572L183.078 314.253C179.504 312.189 177.303 308.375 177.303 304.251V206.34ZM259.849 279.145V331.858L305.5 358.213L351.15 331.858V279.145L305.5 252.789L259.849 279.145ZM327.276 144.9C308.512 130.418 283.445 124.543 258.782 131.15C224.002 140.471 200.931 171.691 200.445 205.995V293.286C200.445 295.923 201.875 298.381 204.158 299.7L236.707 318.493V203.856C236.707 199.731 238.909 195.916 242.483 193.853L327.276 144.9ZM433.137 177.867C407.675 152.407 369.103 148.038 339.149 164.769L263.55 208.415C261.265 209.734 259.852 212.202 259.852 214.838V252.423L359.132 195.105C362.703 193.041 367.108 193.041 370.682 195.105L455.473 244.06C458.635 220.567 451.189 195.922 433.135 177.867H433.137Z"
      fillRule="evenodd"
    />
  </svg>
);

const GROK_MARK = (
  <svg aria-hidden="true" fill="currentColor" viewBox="0 0 1024 1024">
    <path d="M395.479 633.828L735.91 381.105C752.599 368.715 776.454 373.548 784.406 392.792C826.26 494.285 807.561 616.253 724.288 699.996C641.016 783.739 525.151 802.104 419.247 760.277L303.556 814.143C469.49 928.202 670.987 899.995 796.901 773.282C896.776 672.843 927.708 535.937 898.785 412.476L899.047 412.739C857.105 231.37 909.358 158.874 1016.4 10.6326C1018.93 7.11771 1021.47 3.60279 1024 0L883.144 141.651V141.212L395.392 633.916" />
    <path d="M325.226 695.251C206.128 580.84 226.662 403.776 328.285 301.668C403.431 226.097 526.549 195.254 634.026 240.596L749.454 186.994C728.657 171.88 702.007 155.623 671.424 144.2C533.19 86.9942 367.693 115.465 255.323 228.382C147.234 337.081 113.244 504.215 171.613 646.833C215.216 753.423 143.739 828.818 71.7385 904.916C46.2237 931.893 20.6216 958.87 0 987.429L325.139 695.339" />
  </svg>
);

/** Its colours are blurred shapes behind a mask, so each copy needs its ids. */
function GeminiMark() {
  const id = useId();
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 296 298">
      <mask
        height="298"
        id={`${id}-a`}
        maskUnits="userSpaceOnUse"
        style={{ maskType: "alpha" }}
        width="296"
        x="0"
        y="0"
      >
        <path
          d="M141.201 4.886c2.282-6.17 11.042-6.071 13.184.148l5.985 17.37a184.004 184.004 0 0 0 111.257 113.049l19.304 6.997c6.143 2.227 6.156 10.91.02 13.155l-19.35 7.082a184.001 184.001 0 0 0-109.495 109.385l-7.573 20.629c-2.241 6.105-10.869 6.121-13.133.025l-7.908-21.296a184 184 0 0 0-109.02-108.658l-19.698-7.239c-6.102-2.243-6.118-10.867-.025-13.132l20.083-7.467A183.998 183.998 0 0 0 133.291 26.28l7.91-21.394Z"
          fill="#3186FF"
        />
      </mask>
      <g mask={`url(#${id}-a)`}>
        <g filter={`url(#${id}-b)`}>
          <ellipse cx="163" cy="149" fill="#3689FF" rx="196" ry="159" />
        </g>
        <g filter={`url(#${id}-c)`}>
          <ellipse cx="33.5" cy="142.5" fill="#F6C013" rx="68.5" ry="72.5" />
        </g>
        <g filter={`url(#${id}-d)`}>
          <ellipse cx="19.5" cy="148.5" fill="#F6C013" rx="68.5" ry="72.5" />
        </g>
        <g filter={`url(#${id}-e)`}>
          <path
            d="M194 10.5C172 82.5 65.5 134.333 22.5 135L144-66l50 76.5Z"
            fill="#FA4340"
          />
        </g>
        <g filter={`url(#${id}-f)`}>
          <path
            d="M190.5-12.5C168.5 59.5 62 111.333 19 112L140.5-89l50 76.5Z"
            fill="#FA4340"
          />
        </g>
        <g filter={`url(#${id}-g)`}>
          <path
            d="M194.5 279.5C172.5 207.5 66 155.667 23 155l121.5 201 50-76.5Z"
            fill="#14BB69"
          />
        </g>
        <g filter={`url(#${id}-h)`}>
          <path
            d="M196.5 320.5C174.5 248.5 68 196.667 25 196l121.5 201 50-76.5Z"
            fill="#14BB69"
          />
        </g>
      </g>
      <defs>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="390"
          id={`${id}-b`}
          width="464"
          x="-69"
          y="-46"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="18"
          />
        </filter>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="273"
          id={`${id}-c`}
          width="265"
          x="-99"
          y="6"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="32"
          />
        </filter>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="273"
          id={`${id}-d`}
          width="265"
          x="-113"
          y="12"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="32"
          />
        </filter>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="329"
          id={`${id}-e`}
          width="299.5"
          x="-41.5"
          y="-130"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="32"
          />
        </filter>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="329"
          id={`${id}-f`}
          width="299.5"
          x="-45"
          y="-153"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="32"
          />
        </filter>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="329"
          id={`${id}-g`}
          width="299.5"
          x="-41"
          y="91"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="32"
          />
        </filter>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="329"
          id={`${id}-h`}
          width="299.5"
          x="-39"
          y="132"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur
            result="effect1_foregroundBlur_69_17998"
            stdDeviation="32"
          />
        </filter>
      </defs>
    </svg>
  );
}

/** Which mark goes with a model, by how its name starts. */
const MARKS: [RegExp, ReactNode][] = [
  [/^claude/i, CLAUDE_MARK],
  [/^(gpt|o\d|openai)/i, OPENAI_MARK],
  [/^gemini/i, <GeminiMark key="gemini" />],
  [/^grok/i, GROK_MARK],
];

/** The model's mark: its own icon, its maker's, or its first letter. */
function ModelMark({ model }: { model: ModelOption }) {
  if (model.icon) {
    return <>{model.icon}</>;
  }
  const mark = MARKS.find(([pattern]) => pattern.test(model.name))?.[1];
  if (mark) {
    return <>{mark}</>;
  }
  return (
    <span className="flex size-full items-center justify-center rounded-full bg-zinc-900 font-semibold text-[10px] text-white dark:bg-white dark:text-zinc-900">
      {[...model.name][0]}
    </span>
  );
}

const effortIndex = (model: ModelOption, effort: string) =>
  Math.max(
    0,
    model.efforts.findIndex((level) => level.id === effort)
  );

/**
 * The effort to keep when switching models: the same level if the new model
 * has it, otherwise the one at the same relative height on its track.
 */
function carryEffort(from: ModelOption, to: ModelOption, effort: string) {
  if (to.efforts.some((level) => level.id === effort)) {
    return effort;
  }
  const share =
    from.efforts.length > 1
      ? effortIndex(from, effort) / (from.efforts.length - 1)
      : 0;
  const index = Math.round(share * (to.efforts.length - 1));
  return to.efforts[index]?.id ?? to.defaultEffort ?? to.efforts[0]?.id ?? "";
}

/** Rising bars that fill to the current effort, like a signal meter. */
function EffortGlyph({ count, level }: { count: number; level: number }) {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
      {Array.from({ length: count }, (_, i) => (
        <span
          className={cn(
            "w-[3px] rounded-[1px] transition-colors duration-200",
            i <= level
              ? "bg-orange-500 dark:bg-orange-400"
              : "bg-zinc-300 dark:bg-zinc-600"
          )}
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed bars, never reordered
          key={i}
          style={{
            height: `${((i + 1) / count) * 100}%`,
            // Bars fill bottom up and empty top down.
            transitionDelay: `${(i <= level ? i : count - 1 - i) * 30}ms`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * A detent track: drag the thumb, click a stop or use the arrow keys. The
 * thumb snaps from stop to stop while dragging, so every position is valid.
 */
function EffortTrack({
  levels,
  value,
  onChange,
  labelId,
}: {
  levels: EffortLevel[];
  value: number;
  onChange: (index: number) => void;
  labelId: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const count = levels.length;

  const indexAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) {
      return value;
    }
    const share = (clientX - rect.left) / rect.width;
    return Math.min(count - 1, Math.max(0, Math.floor(share * count)));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      Home: 0,
      End: count - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      onChange(Math.min(count - 1, Math.max(0, moves[event.key])));
    }
  };

  return (
    <div
      aria-labelledby={labelId}
      aria-valuemax={count - 1}
      aria-valuemin={0}
      aria-valuenow={value}
      aria-valuetext={levels[value]?.label}
      className="-mx-1 h-10 cursor-pointer touch-none select-none rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70"
      onKeyDown={onKeyDown}
      onLostPointerCapture={() => setDragging(false)}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        onChange(indexAt(event.clientX));
      }}
      onPointerMove={(event) => {
        if (dragging) {
          const next = indexAt(event.clientX);
          if (next !== value) {
            onChange(next);
          }
        }
      }}
      onPointerUp={() => setDragging(false)}
      role="slider"
      tabIndex={0}
    >
      <div className="relative flex h-full" ref={trackRef}>
        {/* The thumb glides between stops, and resizes when a model has more
          or fewer levels. */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-0 left-0 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-black/5 transition-[translate,width] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-600 dark:ring-white/10",
            dragging && "duration-150"
          )}
          // Moved with translate, which skips layout, rather than left.
          style={{
            translate: `${value * 100}% 0`,
            width: `${100 / count}%`,
          }}
        />
        {levels.map((level, index) => (
          <span
            aria-hidden="true"
            className={cn(
              "relative flex flex-1 items-center justify-center text-[13px] transition-colors duration-150",
              index === value
                ? "font-medium text-zinc-900 dark:text-white"
                : "text-zinc-600 dark:text-zinc-400"
            )}
            key={level.id}
          >
            {level.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AIModelSelector({
  models = DEMO_MODELS,
  value: valueProp,
  defaultValue,
  onValueChange,
  onChange,
  defaultOpen = false,
  className,
  ref,
  ...props
}: AIModelSelectorProps) {
  const first = models[0];
  const [inner, setInner] = useState<ModelSelection>(
    defaultValue ?? {
      model: first.id,
      effort: first.defaultEffort ?? first.efforts[0]?.id ?? "",
    }
  );
  const value = valueProp ?? inner;
  const model = models.find((item) => item.id === value.model) ?? first;
  const level = effortIndex(model, value.effort);
  const effort = model.efforts[level];

  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelId = useId();
  const effortLabelId = useId();

  const commit = (next: ModelSelection) => {
    if (valueProp === undefined) {
      setInner(next);
    }
    onValueChange?.(next);
    onChange?.(next);
  };

  const pickModel = (next: ModelOption) => {
    commit({
      model: next.id,
      effort: carryEffort(model, next, value.effort),
    });
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Only pull focus back when it was in the panel; Escape pressed
        // elsewhere on the page just closes it.
        if (rootRef.current?.contains(document.activeElement)) {
          triggerRef.current?.focus();
        }
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Up and Down move through the models, like a radio group.
  const onOptionKey = (event: React.KeyboardEvent, index: number) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const next = (index + step + models.length) % models.length;
    optionRefs.current[next]?.focus();
    pickModel(models[next]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn("w-full max-w-sm", className)}
        ref={rootRef}
      >
        <div className="relative flex">
          <button
            aria-controls={panelId}
            aria-expanded={open}
            aria-label={`Model: ${model.name}${effort ? `, ${effort.label} effort` : ""}. Change`}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-full bg-zinc-100 pr-3 pl-2.5 text-[14px] text-zinc-900 outline-none transition-colors duration-150 hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-zinc-800 dark:text-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-700/70",
              open && "bg-zinc-200/70 dark:bg-zinc-700/70"
            )}
            onClick={() => setOpen((current) => !current)}
            ref={triggerRef}
            type="button"
          >
            <span className="relative size-[18px] shrink-0">
              <AnimatePresence initial={false}>
                <motion.span
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  className="absolute inset-0 flex items-center justify-center [&_svg]:size-[18px]"
                  exit={{ opacity: 0, scale: 0.5, filter: "blur(3px)" }}
                  initial={{ opacity: 0, scale: 0.5, filter: "blur(3px)" }}
                  key={model.id}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  <ModelMark model={model} />
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="font-medium">{model.name}</span>
            {effort ? (
              <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <EffortGlyph count={model.efforts.length} level={level} />
                {effort.label}
              </span>
            ) : null}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-3.5 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                open && "rotate-180"
              )}
            />
          </button>
          {/* After the trigger in the DOM, so Tab moves from it into the
            panel, which still opens above. */}
          <AnimatePresence>
            {open && (
              <motion.div
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="absolute bottom-full left-0 z-10 mb-2.5 w-[340px] max-w-[calc(100vw-3rem)] origin-bottom-left rounded-[26px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_20px_44px_-18px_rgb(0_0_0/0.28)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_20px_44px_-18px_rgb(0_0_0/0.9)]"
                exit={{
                  opacity: 0,
                  scale: 0.97,
                  y: 4,
                  transition: { duration: 0.12, ease: EASE_OUT },
                }}
                id={panelId}
                initial={{ opacity: 0, scale: 0.97, y: 4 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
              >
                <div aria-label="Model" role="radiogroup">
                  {models.map((option, index) => {
                    const selected = option.id === model.id;
                    return (
                      // biome-ignore lint/a11y/useSemanticElements: a two-line option with a check doesn't fit a native radio input
                      <button
                        aria-checked={selected}
                        className="flex w-full items-center gap-3 rounded-[18px] px-3 py-2 text-left outline-none transition-colors duration-150 hover:bg-zinc-950/[0.04] focus-visible:bg-zinc-950/[0.06] dark:focus-visible:bg-white/[0.08] dark:hover:bg-white/[0.05]"
                        key={option.id}
                        onClick={() => pickModel(option)}
                        onKeyDown={(event) => onOptionKey(event, index)}
                        ref={(node) => {
                          optionRefs.current[index] = node;
                        }}
                        role="radio"
                        tabIndex={selected ? 0 : -1}
                        type="button"
                      >
                        <span className="flex size-[22px] shrink-0 items-center justify-center text-zinc-950 dark:text-white [&>*]:size-[22px]">
                          <ModelMark model={option} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-[14.5px] text-zinc-950 leading-5 dark:text-white">
                            {option.name}
                          </span>
                          {option.description && (
                            <span
                              className="block truncate text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400"
                              title={option.description}
                            >
                              {option.description}
                            </span>
                          )}
                        </span>
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          {selected && (
                            <svg
                              aria-hidden="true"
                              className="size-4 text-zinc-900 dark:text-zinc-100"
                              fill="none"
                              viewBox="0 0 16 16"
                            >
                              <motion.path
                                animate={{ pathLength: 1 }}
                                d="M3.5 8.5 6.5 11.5 12.5 4.5"
                                initial={{ pathLength: 0 }}
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.75}
                                transition={{ duration: 0.22, ease: EASE_OUT }}
                              />
                            </svg>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {effort ? (
                  <div className="mt-1.5 rounded-[18px] bg-zinc-100/80 p-3 dark:bg-white/[0.05]">
                    <div className="mb-2 flex items-baseline justify-between">
                      <p
                        className="font-medium text-[13px] text-zinc-950 dark:text-white"
                        id={effortLabelId}
                      >
                        Effort
                      </p>
                      <p className="text-[12px] text-zinc-500 dark:text-zinc-400 [@media(hover:none)]:hidden">
                        ← → to adjust
                      </p>
                    </div>
                    <EffortTrack
                      labelId={effortLabelId}
                      levels={model.efforts}
                      onChange={(index) =>
                        commit({
                          model: model.id,
                          effort: model.efforts[index].id,
                        })
                      }
                      value={level}
                    />
                    {/* Fixed height so the panel doesn't jump as hints change. */}
                    <div className="relative mt-2.5 h-9">
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.p
                          animate={{ opacity: 1, filter: "blur(0px)" }}
                          className="absolute inset-x-0 top-0 text-pretty text-[13px] text-zinc-600 leading-[18px] dark:text-zinc-400"
                          exit={{ opacity: 0, filter: "blur(2px)" }}
                          initial={{ opacity: 0, filter: "blur(2px)" }}
                          key={`${model.id}-${effort.id}`}
                          transition={{ duration: 0.15, ease: EASE_OUT }}
                        >
                          {effort.hint}
                        </motion.p>
                      </AnimatePresence>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

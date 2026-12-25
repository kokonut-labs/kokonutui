"use client";

/**
 * @author: @dorianbaffier
 * @description: How It Works
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  GitPullRequest,
  type LucideIcon,
  MessageSquareText,
  Plug,
  Rocket,
} from "lucide-react";
import { type AnimationPlaybackControls, animate } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface HowItWorksStep {
  title: string;
  detail: string;
  icon: LucideIcon;
  color: string;
}

export interface HowItWorksProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Three or four steps fit best. */
  steps?: HowItWorksStep[];
  onStepChange?: (step: number) => void;
}

const STEPS: HowItWorksStep[] = [
  {
    title: "Connect your repo",
    detail: "Read access is enough to start. Nothing gets written.",
    icon: Plug,
    color: "#ff5a1f",
  },
  {
    title: "Say what you need",
    detail: "In your own words, with a screenshot if it helps.",
    icon: MessageSquareText,
    color: "#e5348b",
  },
  {
    title: "Read the pull request",
    detail: "Every change explained, with the tests it ran.",
    icon: GitPullRequest,
    color: "#7c4dff",
  },
  {
    title: "Ship it",
    detail: "Merge when you're happy. Undo takes one click.",
    icon: Rocket,
    color: "#0ea56b",
  },
];

type Point = [x: number, y: number];

const isDown = ([a, b]: Point[]) =>
  Boolean(b) && Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]);

/** A soft wave through every step, across or down the page. */
function wave(points: Point[]) {
  const down = isDown(points);
  return points
    .map(([x, y], i) => {
      if (i === 0) {
        return `M${x} ${y}`;
      }
      const [px, py] = points[i - 1];
      const bend = (down ? y - py : x - px) / 2;
      return down
        ? `C${px} ${py + bend} ${x} ${y - bend} ${x} ${y}`
        : `C${px + bend} ${py} ${x - bend} ${y} ${x} ${y}`;
    })
    .join("");
}

/**
 * How it works, told by one beam that runs from step to step and wakes each
 * as it arrives. It plays once; after that, pick a step and the beam goes
 * there, forwards or back.
 */
export default function HowItWorks({
  steps = STEPS,
  onStepChange,
  className,
  ...props
}: HowItWorksProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const root = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const beam = useRef<SVGPathElement>(null);
  const spark = useRef<SVGGElement>(null);
  // Where the beam's head is, counted in steps.
  const at = useRef(0);
  // How far along the line each step sits, in px.
  const stops = useRef<number[]>([]);
  const flight = useRef<AnimationPlaybackControls>(undefined);
  const [points, setPoints] = useState<Point[]>([]);
  const [reached, setReached] = useState(0);
  const [target, setTarget] = useState(0);
  const line = points.length > 1 ? wave(points) : "";
  const lastStep = steps.length - 1;

  const draw = (to: number) => {
    at.current = to;
    const path = beam.current;
    if (path && stops.current.length > 1) {
      const i = Math.min(stops.current.length - 2, Math.floor(to));
      const from = stops.current[i];
      const px = from + (stops.current[i + 1] - from) * (to - i);
      const head = path.getPointAtLength(px);
      path.style.strokeDasharray = `${px} 99999`;
      if (spark.current) {
        spark.current.setAttribute(
          "transform",
          `translate(${head.x} ${head.y})`
        );
        // On a step it hides behind the circle.
        const away = Math.abs(to - Math.round(to));
        spark.current.style.opacity = String(Math.min(1, away * 6));
      }
    }
    setReached(Math.floor(to + 0.06));
  };

  const go = (step: number, firstRun = false) => {
    setTarget(step);
    flight.current?.stop();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(step);
      return;
    }
    const far = Math.abs(step - at.current);
    flight.current = animate(at.current, step, {
      duration: firstRun ? 1.15 * far : 0.32 + far * 0.3,
      ease: firstRun ? "linear" : [0.65, 0, 0.35, 1],
      onUpdate: draw,
    });
  };

  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const resize = new ResizeObserver(() => {
      const origin = node.getBoundingClientRect();
      setPoints(
        dots.current.slice(0, steps.length).flatMap((dot): Point[] => {
          const box = dot?.getBoundingClientRect();
          return box
            ? [
                [
                  box.left - origin.left + box.width / 2,
                  box.top - origin.top + box.height / 2,
                ],
              ]
            : [];
        })
      );
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, [steps.length]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again only when the line moves
  useEffect(() => {
    if (!(beam.current && line)) {
      return;
    }
    const probe = beam.current.cloneNode() as SVGPathElement;
    // Every curve ends on a step, so the line up to it gives the distance.
    stops.current = points.map((_, i) => {
      if (i === 0) {
        return 0;
      }
      probe.setAttribute("d", wave(points.slice(0, i + 1)));
      return probe.getTotalLength();
    });
    draw(at.current);
  }, [line]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once, when it first comes into view
  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const visible = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          visible.disconnect();
          go(lastStep, true);
        }
      },
      { threshold: 0.55 }
    );
    visible.observe(node);
    return () => {
      visible.disconnect();
      flight.current?.stop();
    };
  }, [lastStep]);

  const first = points[0];
  const end = points.at(-1);
  const down = isDown(points);
  const headColor = steps[Math.min(lastStep, reached)]?.color;

  return (
    <div {...props} className={cn("@container w-full max-w-4xl", className)}>
      <div className="relative" ref={root}>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
          fill="none"
        >
          {first && end ? (
            <defs>
              <linearGradient
                gradientUnits="userSpaceOnUse"
                id={id}
                x1={first[0]}
                x2={down ? first[0] : end[0]}
                y1={first[1]}
                y2={down ? end[1] : first[1]}
              >
                {steps.map((step, i) => (
                  <stop
                    key={step.title}
                    offset={i / Math.max(1, lastStep)}
                    stopColor={step.color}
                  />
                ))}
              </linearGradient>
            </defs>
          ) : null}
          <path
            className="stroke-neutral-200 dark:stroke-neutral-800"
            d={line}
            strokeWidth="4"
          />
          <path
            d={line}
            ref={beam}
            stroke={`url(#${id})`}
            strokeDasharray="0 99999"
            strokeWidth="4"
          />
          <g ref={spark} style={{ opacity: 0 }}>
            <circle fill={headColor} opacity="0.22" r="13" />
            <circle fill={headColor} r="7" />
            <circle fill="#fff" r="3" />
          </g>
        </svg>

        <ol
          className="relative m-0 grid list-none @xl:grid-cols-(--columns) gap-x-5 gap-y-8 p-0"
          style={
            {
              "--columns": `repeat(${steps.length}, minmax(0, 1fr))`,
            } as CSSProperties
          }
        >
          {steps.map(({ title, detail, icon: Icon, color }, i) => {
            const on = i <= reached;
            return (
              <li
                className={cn(
                  "flex @xl:flex-col items-start @xl:gap-0 gap-5",
                  i % 2 === 1 && "@max-xl:pl-9"
                )}
                key={title}
              >
                <span
                  className={cn(
                    "@xl:flex @xl:h-[132px] shrink-0",
                    i % 2 === 1 ? "@xl:items-end" : "@xl:items-start"
                  )}
                >
                  <button
                    aria-current={target === i ? "step" : undefined}
                    aria-label={`Step ${i + 1}: ${title}`}
                    className={cn(
                      "grid size-16 cursor-pointer place-items-center rounded-full shadow-[shadow:var(--dot)] outline-none transition-[background-color,color,box-shadow] duration-300",
                      "focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950",
                      on
                        ? "text-white"
                        : "bg-white text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400"
                    )}
                    onClick={() => {
                      go(i);
                      onStepChange?.(i);
                    }}
                    ref={(node) => {
                      dots.current[i] = node;
                    }}
                    style={
                      {
                        backgroundColor: on ? color : undefined,
                        "--dot": on
                          ? `0 10px 24px -10px ${color}`
                          : "inset 0 0 0 1.5px rgb(128 128 128 / 0.28)",
                      } as CSSProperties
                    }
                    type="button"
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-6 transition-[scale,rotate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
                        on ? "rotate-0 scale-100" : "-rotate-12 scale-90"
                      )}
                      strokeWidth={1.8}
                    />
                  </button>
                </span>
                <span className="block min-w-0 @xl:pt-7 pt-1">
                  <span
                    className={cn(
                      "block text-balance font-semibold text-[17px] leading-6 tracking-[-0.01em] transition-colors duration-500",
                      on
                        ? "text-neutral-900 dark:text-white"
                        : "text-neutral-500 dark:text-neutral-400"
                    )}
                  >
                    {title}
                  </span>
                  <span
                    className={cn(
                      "mt-1 block max-w-[26ch] text-pretty text-[15px] leading-6 transition-colors duration-500",
                      on
                        ? "text-neutral-600 dark:text-neutral-400"
                        : "text-neutral-500 dark:text-neutral-400"
                    )}
                  >
                    {detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

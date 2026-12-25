"use client";

/**
 * @author: @kokonutui
 * @description: Coach Marks
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  CircleHelp,
  Contrast,
  Crop,
  Droplet,
  Eraser,
  type LucideIcon,
  Redo2,
  SunMedium,
  X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Labels: nothing to click through. Press the help button, or hold ?, and
 * the toolbar moves to the middle while a line is drawn from every control
 * to a short note on what it does. Let go and you are back at work.
 */

export interface CoachMark {
  id: string;
  name: string;
  note: string;
  keys: string;
  icon: LucideIcon;
  /** CSS filter the picture gets while the tool is on. */
  look?: string;
}

export interface CoachMarksProps
  extends Omit<ComponentProps<"section">, "children"> {
  /** Four to eight controls, in toolbar order. */
  tools?: CoachMark[];
  /** The picture being edited. */
  image?: string;
  imageAlt?: string;
  /** Id of the tool in use. */
  value?: string;
  onValueChange?: (id: string) => void;
}

const TOOLS: CoachMark[] = [
  {
    id: "crop",
    name: "Crop",
    note: "Drag a corner. Hold Shift to keep the shape.",
    keys: "C",
    icon: Crop,
  },
  {
    id: "light",
    name: "Light",
    note: "Lifts shadows first, then the sky.",
    keys: "L",
    icon: SunMedium,
    look: "brightness(1.25)",
  },
  {
    id: "contrast",
    name: "Contrast",
    note: "Double-click to set it back to zero.",
    keys: "K",
    icon: Contrast,
    look: "contrast(1.4)",
  },
  {
    id: "color",
    name: "Color",
    note: "Pick any spot and change only that color.",
    keys: "V",
    icon: Droplet,
    look: "saturate(1.7)",
  },
  {
    id: "erase",
    name: "Erase",
    note: "Paint over a person or a sign to remove it.",
    keys: "E",
    icon: Eraser,
  },
  {
    id: "redo",
    name: "Redo",
    note: "Every step is kept, even after you close.",
    keys: "Y",
    icon: Redo2,
  },
];

const PHOTO =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&h=675&fit=crop&fm=jpg&q=80";
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { duration: 0.5, ease: [0.32, 0.72, 0, 1] } as const;

export default function CoachMarks({
  tools = TOOLS,
  image = PHOTO,
  imageAlt = "A rowing boat on a green mountain lake",
  value,
  onValueChange,
  className,
  ref,
  ...props
}: CoachMarksProps) {
  const [help, setHelp] = useState(false);
  const [picked, setPicked] = useState(tools === TOOLS ? "color" : tools[0].id);
  const active = value ?? picked;
  const [look, setLook] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 640, h: 440 });
  const root = useRef<HTMLElement>(null);
  const uid = useId();
  const held = useRef(false);

  useEffect(() => {
    const down = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input,textarea,[contenteditable]")) {
        return;
      }
      if (e.key === "?" && !e.repeat) {
        held.current = true;
        setHelp(true);
      } else if (e.key === "Escape") {
        setHelp(false);
      }
    };
    const up = (e: globalThis.KeyboardEvent) => {
      if (
        held.current &&
        (e.key === "?" || e.key === "/" || e.key === "Shift")
      ) {
        held.current = false;
        setHelp(false);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    if (!root.current) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  const phone = size.w < 520;
  const tile = Math.min(phone ? 44 : 52, (size.w - 28) / tools.length);
  const barW = tile * tools.length + 12;
  const barH = tile + 12;
  const midY = (size.h - barH) / 2;
  const lift = size.h - barH - 16 - midY;
  // Notes alternate above and below the bar.
  const cols = Math.ceil(tools.length / 2);
  const colW = Math.min((size.w - 24) / cols, 204);
  const notes = tools.map((tool, i) => {
    const up = i % 2 === 0;
    const col = Math.floor(i / 2);
    const from = (size.w - barW) / 2 + 6 + tile * (i + 0.5);
    const shift = up ? -colW * 0.06 : colW * 0.06;
    const to = size.w / 2 + (col - (cols - 1) / 2) * colW + (phone ? 0 : shift);
    return { tool, up, from, to };
  });

  return (
    <MotionConfig reducedMotion="user" transition={GLIDE}>
      <section
        aria-label="Photo editor"
        {...props}
        className={cn(
          "relative isolate h-[440px] w-full max-w-[640px] select-none overflow-hidden rounded-[26px] bg-zinc-900 text-white shadow-[0_12px_32px_-12px_rgb(0_0_0/0.3)] max-sm:h-[480px]",
          className
        )}
        ref={(el) => {
          root.current = el;
          if (typeof ref === "function") {
            ref(el);
          } else if (ref) {
            ref.current = el;
          }
        }}
      >
        {/* biome-ignore lint/performance/noImgElement: works with any image host. */}
        <img
          alt={imageAlt}
          className="absolute inset-0 h-full w-full object-cover transition-[filter] duration-300"
          draggable={false}
          height={675}
          src={image}
          style={{ filter: tools.find((t) => t.id === active)?.look }}
          width={900}
        />
        <motion.div
          animate={{ opacity: help ? 1 : 0 }}
          aria-hidden="true"
          className="absolute inset-0 bg-[#071512]/78"
          initial={false}
          transition={{ duration: 0.3 }}
        />

        <ul aria-hidden={!help} className="absolute inset-0">
          {notes.map(({ tool, up, to }, i) => (
            <motion.li
              animate={{ opacity: help ? 1 : 0 }}
              className={cn(
                "absolute px-2 text-center transition-opacity duration-200",
                look && look !== tool.id && "opacity-50!"
              )}
              initial={false}
              key={tool.id}
              style={{
                width: colW,
                left: to - colW / 2,
                ...(up
                  ? { bottom: size.h - midY + (phone ? 40 : 44) }
                  : { top: midY + barH + (phone ? 40 : 44) }),
              }}
              transition={{
                duration: help ? 0.3 : 0.12,
                delay: help ? 0.42 + i * 0.05 : 0,
                ease: EASE_OUT,
              }}
            >
              <p className="flex items-center justify-center gap-1.5 font-semibold text-[15px] leading-5">
                {tool.name}
                <kbd className="rounded-[5px] bg-white/15 px-1.5 font-medium font-sans text-[12px] leading-[18px] max-sm:hidden">
                  {tool.keys}
                </kbd>
              </p>
              <p className="mt-1 text-pretty text-[13px] text-white/80 leading-[18px]">
                {tool.note}
              </p>
            </motion.li>
          ))}
        </ul>

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          fill="none"
        >
          {notes.map(({ tool, up, from, to }, i) => {
            const side = up ? -1 : 1;
            const edge = up ? midY : midY + barH;
            const y0 = edge + 5 * side;
            const y1 = edge + 36 * side;
            const bend = (y0 + y1) / 2;
            return (
              <g
                className={cn(
                  "transition-opacity duration-200",
                  look && look !== tool.id && "opacity-35"
                )}
                key={tool.id}
              >
                <motion.path
                  animate={{ pathLength: help ? 1 : 0, opacity: help ? 1 : 0 }}
                  d={`M${from} ${y0}C${from} ${bend + 6 * side} ${to} ${bend - 4 * side} ${to} ${y1}`}
                  initial={false}
                  stroke="#B9F27C"
                  strokeLinecap="round"
                  strokeWidth={1.75}
                  transition={{
                    duration: help ? 0.4 : 0.15,
                    delay: help ? 0.26 + i * 0.05 : 0,
                    ease: EASE_OUT,
                  }}
                />
                <motion.circle
                  animate={{ scale: help ? 1 : 0 }}
                  cx={from}
                  cy={y0}
                  fill="#B9F27C"
                  initial={false}
                  r={3}
                  transition={{
                    duration: 0.2,
                    delay: help ? 0.24 + i * 0.05 : 0,
                    ease: EASE_OUT,
                  }}
                />
              </g>
            );
          })}
        </svg>

        <motion.div
          animate={{ y: help ? 0 : lift }}
          className="absolute flex rounded-[20px] bg-white p-1.5 text-zinc-900 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)] dark:bg-zinc-800 dark:text-zinc-50"
          initial={false}
          role="toolbar"
          style={{ left: (size.w - barW) / 2, top: midY }}
        >
          {tools.map((tool) => {
            const on = active === tool.id;
            return (
              <button
                aria-label={tool.name}
                aria-pressed={on}
                className="relative flex items-center justify-center rounded-[14px] text-zinc-600 outline-hidden transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 aria-pressed:text-zinc-900 dark:text-zinc-300 dark:aria-pressed:text-white dark:hover:text-white"
                key={tool.id}
                onBlur={() => setLook(null)}
                onClick={() => {
                  setPicked(tool.id);
                  onValueChange?.(tool.id);
                }}
                onFocus={() => help && setLook(tool.id)}
                onPointerEnter={(e) =>
                  help && e.pointerType === "mouse" && setLook(tool.id)
                }
                onPointerLeave={() => setLook(null)}
                style={{ width: tile, height: tile }}
                type="button"
              >
                {on && (
                  <motion.span
                    className="absolute inset-0 rounded-[14px] bg-zinc-100 dark:bg-zinc-700"
                    layoutId={`${uid}-active`}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                  />
                )}
                <tool.icon aria-hidden="true" className="relative size-5" />
              </button>
            );
          })}
        </motion.div>

        <button
          aria-pressed={help}
          className="absolute top-4 right-4 flex h-9 items-center gap-1.5 rounded-full bg-black/50 pr-3.5 pl-3 font-medium text-[13.5px] outline-hidden backdrop-blur-md transition-colors duration-150 hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white"
          onClick={() => setHelp((h) => !h)}
          type="button"
        >
          {help ? (
            <X aria-hidden="true" className="size-4" />
          ) : (
            <CircleHelp aria-hidden="true" className="size-4" />
          )}
          {help ? "Close" : "What does what?"}
        </button>
        <p
          className={cn(
            "absolute top-4 left-4 flex h-9 items-center rounded-full bg-black/50 px-3.5 text-[13.5px] text-white/90 backdrop-blur-md transition-opacity duration-200 max-sm:hidden",
            help && "opacity-0"
          )}
        >
          Hold{" "}
          <kbd className="mx-1.5 font-sans font-semibold text-white">?</kbd> for
          a quick look
        </p>
      </section>
    </MotionConfig>
  );
}

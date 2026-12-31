"use client";

/**
 * @author: @dorianbaffier
 * @description: Tag Picker
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  Camera,
  Coffee,
  Film,
  Hash,
  Headphones,
  Leaf,
  type LucideIcon,
  Mountain,
  Plane,
  Plus,
  Sofa,
  Utensils,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type MouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface TagPickerTopic {
  label: string;
  color: string;
  icon?: LucideIcon;
}

const TOPICS: TagPickerTopic[] = [
  { label: "Travel", color: "#0369a1", icon: Plane },
  { label: "Coffee", color: "#9a5b2e", icon: Coffee },
  { label: "Film", color: "#7c3aed", icon: Film },
  { label: "Climbing", color: "#c94a0a", icon: Mountain },
  { label: "Photos", color: "#e11d48", icon: Camera },
  { label: "Music", color: "#c026d3", icon: Headphones },
  { label: "Food", color: "#dc2626", icon: Utensils },
  { label: "Plants", color: "#15803d", icon: Leaf },
  { label: "Interiors", color: "#0f766e", icon: Sofa },
];
const OWN = ["#4f46e5", "#0f766e", "#be123c", "#525252"];

export interface TagPickerProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  topics?: TagPickerTopic[];
  /** Labels picked to begin with. */
  defaultValue?: string[];
  /** How many can be picked. */
  max?: number;
  onValueChange?: (labels: string[]) => void;
}

/**
 * Pick a few topics. Each tag leaves its place in the list, flies to the
 * next free slot and lands there as a tile. Tap the tile to send it home.
 */
export default function TagPicker({
  label = "Pick five things you like",
  topics = TOPICS,
  defaultValue = ["Coffee", "Climbing"],
  max = 5,
  onValueChange,
  className,
  ...props
}: TagPickerProps) {
  const [all, setAll] = useState(topics);
  const [picked, setPicked] = useState(defaultValue);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const reduceMotion = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const follow = useRef<string | null>(null);
  const id = useId();
  const full = picked.length >= max;

  // From the keyboard, focus travels with the tag instead of getting lost.
  useEffect(() => {
    if (follow.current && buttons.current[follow.current]) {
      buttons.current[follow.current]?.focus({ preventScroll: true });
    }
    follow.current = null;
  });

  const save = (next: string[]) => {
    setPicked(next);
    onValueChange?.(next);
  };
  const pick = (name: string, event?: MouseEvent) => {
    if (!(full || picked.includes(name))) {
      follow.current = event?.detail === 0 ? name : null;
      save([...picked, name]);
    }
  };
  const drop = (name: string, event: MouseEvent) => {
    follow.current = event.detail === 0 ? name : null;
    save(picked.filter((item) => item !== name));
  };

  const addOwn = (event: FormEvent) => {
    event.preventDefault();
    const name = text.trim();
    setWriting(false);
    setText("");
    if (!name) {
      return;
    }
    const known = all.find(
      (topic) => topic.label.toLowerCase() === name.toLowerCase()
    );
    if (!known) {
      setAll([
        ...all,
        {
          label: name,
          color: OWN[(all.length - topics.length) % OWN.length],
          icon: Hash,
        },
      ]);
    }
    pick(known?.label ?? name);
  };

  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.5, bounce: 0.18 } as const);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't take the div props this passes on
    <div
      aria-labelledby={`${id}-label`}
      role="group"
      {...props}
      className={cn("w-full max-w-sm", className)}
    >
      <div className="flex items-baseline justify-between">
        <span
          className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
          id={`${id}-label`}
        >
          {label}
        </span>
        <span
          aria-live="polite"
          className="text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400"
        >
          {full ? "All set" : `${picked.length} of ${max}`}
        </span>
      </div>

      <div
        className="mt-3 grid gap-2"
        style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: max }, (_, i) => {
          const topic = all.find((item) => item.label === picked[i]);
          return (
            <div
              className="relative aspect-square rounded-[20px] border border-zinc-300 border-dashed dark:border-zinc-700"
              key={`slot-${i.toString()}`}
            >
              {topic && (
                <motion.button
                  aria-label={`Remove ${topic.label}`}
                  className="group absolute -inset-px z-10 flex flex-col items-center justify-center gap-1.5 text-white outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black"
                  key={topic.label}
                  layoutId={`${id}-${topic.label}`}
                  onClick={(event) => drop(topic.label, event)}
                  ref={(el) => {
                    buttons.current[topic.label] = el;
                  }}
                  style={{ backgroundColor: topic.color, borderRadius: 20 }}
                  transition={{ layout: spring }}
                  type="button"
                >
                  <motion.span
                    layout="position"
                    transition={{ layout: spring }}
                  >
                    <TopicIcon className="size-[22px]" topic={topic} />
                  </motion.span>
                  <motion.span
                    animate={{ opacity: 1 }}
                    className="max-w-full truncate px-0.5 font-medium text-[10px] leading-none tracking-tight min-[360px]:text-[11px] min-[360px]:tracking-normal"
                    initial={{ opacity: 0 }}
                    layout="position"
                    transition={{ layout: spring, duration: 0.2, delay: 0.12 }}
                  >
                    {topic.label}
                  </motion.span>
                  <span className="absolute top-1.5 right-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <X aria-hidden className="size-3" strokeWidth={2.5} />
                  </span>
                </motion.button>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {all.map((topic) => {
          const out = picked.includes(topic.label);
          return (
            <span
              className="relative inline-flex rounded-full bg-zinc-100 dark:bg-zinc-900/70"
              key={topic.label}
            >
              {/* Holds the tag's place while it's away. */}
              <span
                aria-hidden="true"
                className="invisible flex h-10 items-center gap-2 px-4 font-medium text-[14px]"
              >
                <span className="size-4" />
                {topic.label}
              </span>
              {!out && (
                <motion.button
                  aria-disabled={full}
                  className={cn(
                    "absolute inset-0 z-10 flex items-center justify-center gap-2 bg-white font-medium text-[14px] text-zinc-900 outline-none ring-1 ring-zinc-200 ring-inset transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-700 dark:focus-visible:ring-white",
                    full
                      ? "cursor-default text-zinc-400 dark:text-zinc-500"
                      : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  )}
                  layoutId={`${id}-${topic.label}`}
                  onClick={(event) => pick(topic.label, event)}
                  ref={(el) => {
                    buttons.current[topic.label] = el;
                  }}
                  style={{ borderRadius: 20 }}
                  transition={{ layout: spring }}
                  type="button"
                >
                  <motion.span
                    layout="position"
                    style={{ color: full ? undefined : topic.color }}
                    transition={{ layout: spring }}
                  >
                    <TopicIcon className="size-4" topic={topic} />
                  </motion.span>
                  <motion.span
                    layout="position"
                    transition={{ layout: spring }}
                  >
                    {topic.label}
                  </motion.span>
                </motion.button>
              )}
            </span>
          );
        })}
        {writing ? (
          <form onSubmit={addOwn}>
            <input
              aria-label="Your own topic"
              autoComplete="off"
              className="h-10 w-36 rounded-full border border-zinc-400 bg-transparent px-4 font-medium pointer-fine:text-[14px] text-base text-zinc-900 outline-none placeholder:font-normal placeholder:text-zinc-500 focus:ring-4 focus:ring-zinc-900/5 dark:border-zinc-500 dark:text-zinc-50 dark:focus:ring-white/10 dark:placeholder:text-zinc-400"
              maxLength={16}
              onBlur={addOwn}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setText("");
                  setWriting(false);
                }
              }}
              placeholder="Pottery"
              ref={inputRef}
              value={text}
            />
          </form>
        ) : (
          <button
            aria-disabled={full}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-full px-3 font-medium text-[14px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400",
              full
                ? "cursor-default text-zinc-400 dark:text-zinc-600"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
            )}
            onClick={() => {
              if (!full) {
                setWriting(true);
                requestAnimationFrame(() => inputRef.current?.focus());
              }
            }}
            type="button"
          >
            <Plus aria-hidden className="size-4" />
            Add your own
          </button>
        )}
      </div>
    </div>
  );
}

function TopicIcon({
  topic,
  className,
}: {
  topic: TagPickerTopic;
  className: string;
}) {
  const Icon = topic.icon ?? Hash;
  return <Icon aria-hidden className={className} strokeWidth={2} />;
}

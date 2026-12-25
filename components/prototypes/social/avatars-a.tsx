"use client";

import {
  AnimatePresence,
  animate,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EASE, Face, Rolling, useSize } from "./lib";

const PEOPLE = [
  { name: "Sofia", role: "Design lead" },
  { name: "Theo", role: "Print" },
  { name: "Ines", role: "Photography" },
  { name: "Noah", role: "Production" },
  { name: "Lena", role: "Editing" },
  { name: "Jun", role: "Web" },
  { name: "Priya", role: "Sales" },
  { name: "Marc", role: "Events" },
  { name: "Chloe", role: "Studio manager" },
];
const SIZE = 56;
const SHOWN = 5;
const SHUT = -14;
const WIDE = 6;
const SPRING = { type: "spring", duration: 0.5, bounce: 0.18 } as const;

function Slot({
  gap,
  cut,
  children,
}: {
  gap: MotionValue<number>;
  cut: boolean;
  children: React.ReactNode;
}) {
  // A real bite out of the face, so it sits on any background.
  const at = useTransform(gap, (g) => SIZE + g + SIZE / 2);
  const mask = useMotionTemplate`radial-gradient(circle at ${at}px 50%, transparent ${SIZE / 2 + 2.5}px, black ${SIZE / 2 + 3}px)`;
  return (
    <motion.span
      className="block"
      style={cut ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
    >
      {children}
    </motion.span>
  );
}

/** Point at the stack and it opens; one name follows you along it. */
export default function AvatarsFan() {
  const root = useRef<HTMLDivElement>(null);
  const { width: room } = useSize(root);
  const gap = useMotionValue(SHUT);
  const [hover, setHover] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const people = all ? PEOPLE : PEOPLE.slice(0, SHOWN);
  const rest = PEOPLE.length - SHOWN;
  const last = useRef(0);
  const count = people.length + 1;
  const [fanned, setFanned] = useState(false);
  // Never wider than its parent: on a phone the full row overlaps more instead.
  const fit = room ? (room - count * SIZE) / (count - 1) : WIDE;
  const wide = Math.min(WIDE, fit);
  const shut = Math.min(SHUT, fit);
  useEffect(() => {
    const run = animate(gap, fanned ? wide : shut, SPRING);
    return () => run.stop();
  }, [gap, fanned, wide, shut]);
  const width = useTransform(gap, (g) => count * SIZE + (count - 1) * g);
  if (hover !== null) {
    last.current = hover;
  }
  const person = people[hover ?? last.current] ?? people[0];

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className="w-full" ref={root}>
        <motion.div
          className="relative mx-auto mb-14"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setFanned(false);
              setHover(null);
            }
          }}
          onFocus={() => setFanned(true)}
          onPointerEnter={() => setFanned(true)}
          onPointerLeave={() => {
            setFanned(false);
            setHover(null);
          }}
          style={{ width, height: SIZE }}
        >
          <AnimatePresence initial={false}>
            {people.map((p, i) => (
              <Person
                gap={gap}
                index={i}
                key={p.name}
                label={`${p.name}, ${p.role}`}
                name={p.name}
                on={hover === i}
                onPoint={() => setHover(i)}
              />
            ))}
          </AnimatePresence>
          <Rest gap={gap} index={people.length}>
            <button
              aria-expanded={all}
              aria-label={
                all ? "Show fewer people" : `Show ${rest} more people`
              }
              className="flex size-full items-center justify-center rounded-full bg-zinc-200 font-semibold text-[14px] text-zinc-700 outline-none transition-colors hover:bg-zinc-300 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:bg-zinc-800 dark:text-zinc-200 dark:focus-visible:ring-zinc-100 dark:hover:bg-zinc-700"
              onClick={() => {
                setHover(null);
                setAll((v) => !v);
              }}
              onPointerEnter={() => setHover(null)}
              type="button"
            >
              {all ? (
                <span className="pb-0.5 text-[18px]">−</span>
              ) : (
                <span className="flex items-baseline">
                  +<Rolling value={rest} />
                </span>
              )}
            </button>
          </Rest>
          <Label gap={wide} index={hover ?? last.current} on={hover !== null}>
            <span className="font-semibold">{person.name}</span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {person.role}
            </span>
          </Label>
        </motion.div>
      </div>
    </MotionConfig>
  );
}

function Person({
  gap,
  index,
  name,
  label,
  on,
  onPoint,
}: {
  gap: MotionValue<number>;
  index: number;
  name: string;
  label: string;
  on: boolean;
  onPoint: () => void;
}) {
  const x = useTransform(gap, (g) => index * (SIZE + g));
  return (
    <motion.span
      animate={{ opacity: 1, scale: 1 }}
      className="absolute top-0 left-0"
      exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.15 } }}
      initial={{ opacity: 0, scale: 0.6 }}
      style={{ x, zIndex: index }}
      transition={{ ...SPRING, delay: Math.max(0, index - SHOWN) * 0.035 }}
    >
      <Slot cut gap={gap}>
        <button
          aria-label={label}
          className="block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset dark:focus-visible:ring-zinc-100"
          onFocus={onPoint}
          onPointerDown={onPoint}
          onPointerEnter={onPoint}
          type="button"
        >
          <Face
            className={cn(
              "transition-[filter] duration-200",
              on && "brightness-[1.04]"
            )}
            name={name}
            size={SIZE}
          />
        </button>
      </Slot>
    </motion.span>
  );
}

function Rest({
  gap,
  index,
  children,
}: {
  gap: MotionValue<number>;
  index: number;
  children: React.ReactNode;
}) {
  const x = useTransform(gap, (g) => index * (SIZE + g));
  return (
    <motion.span
      className="absolute top-0 left-0"
      style={{ x, width: SIZE, height: SIZE, zIndex: index }}
    >
      {children}
    </motion.span>
  );
}

function Label({
  gap,
  index,
  on,
  children,
}: {
  gap: number;
  index: number;
  on: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      animate={{
        x: index * (SIZE + gap) + SIZE / 2,
        opacity: on ? 1 : 0,
        y: on ? 0 : -4,
      }}
      className="pointer-events-none absolute top-full left-0 pt-2.5"
      initial={false}
      transition={{
        x: { type: "spring", duration: 0.35, bounce: 0.12 },
        opacity: { duration: 0.15, ease: EASE },
        y: { duration: 0.2, ease: EASE },
      }}
    >
      <motion.span className="flex -translate-x-1/2 items-baseline gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[13px] text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_6px_16px_-6px_rgb(0_0_0/0.18)] dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
        {children}
      </motion.span>
    </motion.div>
  );
}

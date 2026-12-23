"use client";

import { ChevronUp, Flame, Heart, Users, Waves } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import {
  type PointerEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Glass } from "./glass";

const HEADER = 76;
const FACTS = [
  { icon: Users, text: "Sleeps 4, two bedrooms" },
  { icon: Flame, text: "Wood stove and sauna" },
  { icon: Waves, text: "Lake at the front door" },
];

/** A photo card. Its caption is a pane of glass that grows into the details. */
export function GlassCard() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [full, setFull] = useState(268);
  const content = useRef<HTMLDivElement>(null);
  const details = useId();
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const element = content.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() => setFull(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const hover = (next: boolean) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      setOpen(next);
    }
  };

  return (
    <article
      className="relative h-[480px] w-full max-w-[380px] overflow-hidden rounded-[32px] bg-neutral-300 dark:bg-neutral-800"
      onPointerLeave={hover(false)}
    >
      <Image
        alt="A lit timber cabin on a frozen lake at dusk"
        className="object-cover"
        fill
        priority
        sizes="380px"
        src="https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=900&h=1130&fit=crop&q=80"
      />

      <Glass
        className="absolute top-3 right-3 size-11"
        radius={22}
        style={{ position: "absolute" }}
      >
        <button
          aria-label="Save this stay"
          aria-pressed={saved}
          className="absolute inset-0 grid cursor-pointer place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset"
          onClick={() => setSaved((s) => !s)}
          type="button"
        >
          <Heart
            className={cn(
              "size-5 transition-[fill,color] duration-150",
              saved ? "fill-rose-600 text-rose-600" : "fill-transparent"
            )}
          />
        </button>
      </Glass>

      <Glass
        animate={{ height: open ? full : HEADER }}
        className="inset-x-2.5 bottom-2.5"
        depth={36}
        initial={false}
        onPointerEnter={hover(true)}
        radius={22}
        style={{ position: "absolute" }}
        transition={
          reduce
            ? { duration: 0 }
            : { type: "spring", visualDuration: 0.38, bounce: 0.22 }
        }
      >
        <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
          <div ref={content}>
            <button
              aria-controls={details}
              aria-expanded={open}
              className="flex w-full cursor-pointer items-center gap-3 rounded-[22px] px-4 text-left focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset"
              onClick={(event) => {
                // A mouse already opened it by hovering.
                if (
                  event.detail === 0 ||
                  !matchMedia("(hover: hover)").matches
                ) {
                  setOpen((o) => !o);
                }
              }}
              style={{ height: HEADER }}
              type="button"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-[17px] leading-tight tracking-tight">
                  Emerald Lake Cabin
                </span>
                <span className="mt-1 block truncate text-[13px] leading-tight">
                  British Columbia, Canada
                </span>
              </span>
              <span className="text-right">
                <span className="block font-semibold text-[17px] tabular-nums leading-tight tracking-tight">
                  $240
                </span>
                <span className="mt-1 block text-[13px] leading-tight">
                  night
                </span>
              </span>
              <ChevronUp
                aria-hidden="true"
                className={cn(
                  "size-4 transition-transform duration-300",
                  open && "rotate-180"
                )}
              />
            </button>
            <motion.div
              animate={{
                opacity: open ? 1 : 0,
                filter: open ? "blur(0px)" : "blur(6px)",
              }}
              className="px-4 pb-4"
              id={details}
              inert={!open}
              initial={false}
              transition={{
                duration: open ? 0.28 : 0.14,
                delay: open && !reduce ? 0.08 : 0,
              }}
            >
              <ul className="space-y-2.5 border-black/10 border-t pt-3.5 text-[14px] dark:border-white/15">
                {FACTS.map(({ icon: Icon, text }) => (
                  <li className="flex items-center gap-2.5" key={text}>
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {text}
                  </li>
                ))}
              </ul>
              <button
                className="mt-4 h-11 w-full cursor-pointer rounded-xl bg-neutral-950 font-medium text-[15px] text-white transition-colors duration-150 hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 dark:bg-white dark:text-neutral-950 dark:focus-visible:ring-white dark:hover:bg-neutral-200"
                type="button"
              >
                Reserve
              </button>
            </motion.div>
          </div>
        </div>
      </Glass>
    </article>
  );
}

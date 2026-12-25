"use client";

import { Switch } from "@base-ui/react/switch";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ToggleSwitchProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "onChange" | "defaultChecked"
  > {
  label: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  /**
   * Saves the change. Return a promise and the thumb shows it saving; reject
   * it with an Error and the switch goes back and shows the message.
   */
  onCheckedChange?: (checked: boolean) => Promise<void> | void;
}

const EASE = [0.32, 0.72, 0, 1] as const;

/**
 * A switch that moves right away and saves behind it. The thumb carries the
 * progress ring, and a refused change slides back with the reason under it.
 */
export function SavingSwitch({
  label,
  description,
  checked: controlled,
  defaultChecked = false,
  onCheckedChange,
  className,
  ...props
}: ToggleSwitchProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultChecked);
  const checked = controlled ?? inner;
  // What is on screen while a change is on its way.
  const [pending, setPending] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);
  const shown = pending ?? checked;

  const change = async (next: boolean) => {
    run.current += 1;
    const mine = run.current;
    setError(null);
    setPending(next);
    try {
      await onCheckedChange?.(next);
      if (run.current === mine) {
        setInner(next);
      }
    } catch (reason) {
      if (run.current === mine) {
        setError(reason instanceof Error ? reason.message : "Couldn’t save");
      }
    } finally {
      if (run.current === mine) {
        setPending(null);
      }
    }
  };

  return (
    <div {...props} className={cn("py-3.5", className)}>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: the switch is inside */}
      <label className="flex cursor-pointer select-none items-center gap-4">
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-[15px] text-zinc-900 leading-5 dark:text-zinc-50">
            {label}
          </span>
          {description ? (
            <span className="mt-0.5 block text-[13.5px] text-zinc-500 leading-[18px] dark:text-zinc-400">
              {description}
            </span>
          ) : null}
        </span>
        <Switch.Root
          aria-busy={pending !== null}
          aria-describedby={error ? id : undefined}
          checked={shown}
          className="group/switch relative h-[30px] w-[50px] shrink-0 cursor-pointer rounded-full bg-zinc-300 p-[3px] outline-none transition-[background-color] duration-300 after:absolute after:-inset-2 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 data-pending:data-checked:bg-blue-400 data-checked:bg-blue-600 dark:bg-zinc-600 dark:data-pending:data-checked:bg-blue-500/60 dark:data-checked:bg-blue-500 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-zinc-900"
          data-pending={pending === null ? undefined : ""}
          onCheckedChange={(next) => {
            change(next);
          }}
        >
          <Switch.Thumb className="relative block size-6 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2),0_2px_6px_rgb(0_0_0/0.08)] transition-[translate,width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-active/switch:w-7 data-checked:translate-x-5 group-active/switch:data-checked:translate-x-4 motion-reduce:transition-none">
            <svg
              aria-hidden="true"
              className={cn(
                "absolute inset-[3px] animate-spin text-blue-600 transition-opacity duration-200 [animation-duration:700ms] motion-reduce:animate-none",
                pending === null ? "opacity-0" : "opacity-100 delay-100"
              )}
              fill="none"
              viewBox="0 0 18 18"
            >
              <circle
                cx="9"
                cy="9"
                r="6.5"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="2"
              />
              <path
                d="M9 2.5a6.5 6.5 0 0 1 6.5 6.5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
              />
            </svg>
          </Switch.Thumb>
        </Switch.Root>
      </label>
      <div aria-live="polite" id={id}>
        <MotionConfig reducedMotion="user">
          <AnimatePresence initial={false}>
            {error ? (
              <motion.p
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden text-[13.5px] text-red-700 leading-[18px] dark:text-red-400"
                exit={{ height: 0, opacity: 0 }}
                initial={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: EASE }}
              >
                <span className="block pt-1.5">{error}</span>
              </motion.p>
            ) : null}
          </AnimatePresence>
        </MotionConfig>
      </div>
    </div>
  );
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export default function SwitchSaving() {
  return (
    <div className="w-full max-w-[400px] rounded-3xl bg-white px-5 pt-5 pb-1.5 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10">
      <p className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50">
        Security
      </p>
      <div className="mt-1 divide-y divide-black/[0.06] dark:divide-white/[0.08]">
        <SavingSwitch
          defaultChecked
          description="Email me when a new device signs in"
          label="Sign-in alerts"
          onCheckedChange={() => wait(1100)}
        />
        <SavingSwitch
          description="Ask for a code after the password"
          label="Two-step sign-in"
          onCheckedChange={async (on) => {
            await wait(1300);
            if (on) {
              throw new Error("Add a phone number first, then try again.");
            }
          }}
        />
        <SavingSwitch
          description="Sign out after 30 minutes away"
          label="Auto-lock"
          onCheckedChange={() => wait(900)}
        />
      </div>
    </div>
  );
}

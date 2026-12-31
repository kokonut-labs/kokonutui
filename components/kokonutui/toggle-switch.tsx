"use client";

/**
 * @author: @dorianbaffier
 * @description: Toggle Switch
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Switch } from "@base-ui/react/switch";
import { type ComponentProps, useState } from "react";
import { cn } from "@/lib/utils";

export interface SwitchItem {
  value: string;
  label: string;
}

export interface ToggleSwitchProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  items?: SwitchItem[];
  /** The ones that are on. Kept while the master is off. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The master switch. */
  enabled?: boolean;
  defaultEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
}

const DEMO_ITEMS: SwitchItem[] = [
  { value: "mentions", label: "Mentions" },
  { value: "comments", label: "Comments on my work" },
  { value: "reminders", label: "Due date reminders" },
  { value: "digest", label: "Weekly digest" },
];

/**
 * One switch over the others. Turning it off drains them one after another
 * but leaves every thumb where it was, so turning it back on restores the lot.
 */
export default function ToggleSwitch({
  label = "Notifications",
  items = DEMO_ITEMS,
  value: controlled,
  defaultValue = ["mentions", "reminders", "digest"],
  onValueChange,
  enabled: controlledEnabled,
  defaultEnabled = true,
  onEnabledChange,
  className,
  ...props
}: ToggleSwitchProps) {
  const [inner, setInner] = useState(defaultValue);
  const [innerEnabled, setInnerEnabled] = useState(defaultEnabled);
  const value = controlled ?? inner;
  const enabled = controlledEnabled ?? innerEnabled;
  const count = items.filter((item) => value.includes(item.value)).length;

  const toggle = (item: string, on: boolean) => {
    const next = on ? [...value, item] : value.filter((v) => v !== item);
    setInner(next);
    onValueChange?.(next);
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[380px] rounded-[28px] bg-white p-2 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
        className
      )}
    >
      {/* biome-ignore lint/a11y/noLabelWithoutControl: the switch is inside */}
      <label className="flex cursor-pointer select-none items-center gap-4 rounded-[20px] bg-zinc-100 py-3.5 pr-3.5 pl-4 dark:bg-white/[0.06]">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-[16px] text-zinc-900 leading-[22px] tracking-tight dark:text-zinc-50">
            {label}
          </span>
          <span
            aria-live="polite"
            className="block text-[13.5px] text-zinc-600 leading-[18px] dark:text-zinc-400"
          >
            {enabled ? `${count} on` : `Paused. Your ${count} are kept`}
          </span>
        </span>
        <Switch.Root
          checked={enabled}
          className="group/switch h-9 w-[60px] shrink-0 cursor-pointer rounded-full bg-zinc-300 p-[3px] outline-none transition-colors duration-250 focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2 data-checked:bg-orange-600 dark:bg-zinc-600 dark:data-checked:bg-orange-500 dark:focus-visible:ring-orange-400 dark:focus-visible:ring-offset-zinc-900"
          onCheckedChange={(next) => {
            setInnerEnabled(next);
            onEnabledChange?.(next);
          }}
        >
          <Switch.Thumb className="block size-[30px] rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2),0_2px_6px_rgb(0_0_0/0.08)] transition-[translate,width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-active/switch:w-[34px] data-checked:translate-x-6 group-active/switch:data-checked:translate-x-5 motion-reduce:transition-none" />
        </Switch.Root>
      </label>
      <div className="py-1">
        {items.map((item, i) => {
          const on = value.includes(item.value);
          // Down the list when it goes off, and the same way coming back.
          const delay = { transitionDelay: `${i * 45}ms` };
          return (
            // biome-ignore lint/a11y/noLabelWithoutControl: the switch is inside
            <label
              className="flex h-12 cursor-pointer select-none items-center gap-4 pr-4 pl-4"
              key={item.value}
            >
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-[15px] transition-colors duration-250",
                  enabled
                    ? "text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-500 dark:text-zinc-400"
                )}
                style={delay}
              >
                {item.label}
              </span>
              <Switch.Root
                aria-description={enabled ? undefined : "Paused"}
                checked={on}
                className={cn(
                  "group/switch relative h-[26px] w-11 shrink-0 cursor-pointer rounded-full p-[3px] outline-none ring-[1.5px] ring-inset transition-[background-color,box-shadow] duration-250 after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-orange-600 focus-visible:outline-solid focus-visible:outline-offset-2 dark:focus-visible:outline-orange-400",
                  enabled
                    ? "bg-zinc-300 ring-transparent data-checked:bg-orange-600 dark:bg-zinc-600 dark:data-checked:bg-orange-500"
                    : "bg-transparent ring-zinc-300 dark:ring-zinc-600"
                )}
                onCheckedChange={(next) => toggle(item.value, next)}
                style={delay}
              >
                <Switch.Thumb className="flex size-5 items-center justify-center transition-[translate] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-checked:translate-x-[18px] motion-reduce:transition-none">
                  <span
                    className={cn(
                      "size-full rounded-full transition-[scale,background-color,box-shadow] duration-250 ease-out",
                      enabled
                        ? "scale-100 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)]"
                        : "scale-[0.6] bg-zinc-400 group-data-checked/switch:bg-orange-600 dark:bg-zinc-500 dark:group-data-checked/switch:bg-orange-400"
                    )}
                    style={delay}
                  />
                </Switch.Thumb>
              </Switch.Root>
            </label>
          );
        })}
      </div>
    </div>
  );
}

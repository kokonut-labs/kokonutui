"use client";

import { useState } from "react";
import LiquidSlider, {
  type LiquidSliderProps,
} from "@/components/kokonutui/liquid-slider";
import { EASE_COLORS, FOCUS } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

const LIQUIDS: { name: string; props: LiquidSliderProps }[] = [
  { name: "Glass", props: {} },
  {
    name: "Battery",
    props: {
      look: "battery",
      label: "Charge limit",
      unit: "%",
      defaultValue: 80,
      max: 100,
      step: 1,
    },
  },
  {
    name: "Tank",
    props: {
      look: "tank",
      label: "Rain barrel",
      unit: "L",
      defaultValue: 140,
      max: 200,
      step: 5,
    },
  },
];

/** Docs demo only: the three looks. */
export default function LiquidSliderDemo() {
  const [picked, setPicked] = useState(0);
  const { name, props } = LIQUIDS[picked];

  return (
    <div className="flex flex-col items-center gap-5">
      <LiquidSlider key={name} {...props} />
      <fieldset
        aria-label="Look"
        className="flex rounded-full bg-zinc-100 p-0.5 dark:bg-zinc-800"
      >
        {LIQUIDS.map((liquid, i) => (
          <button
            aria-pressed={i === picked}
            className={cn(
              "h-9 rounded-full px-4 font-medium text-sm",
              i === picked
                ? "bg-white text-black shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.08)] dark:bg-zinc-600 dark:text-white dark:shadow-none"
                : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white",
              EASE_COLORS,
              FOCUS
            )}
            key={liquid.name}
            onClick={() => setPicked(i)}
            type="button"
          >
            {liquid.name}
          </button>
        ))}
      </fieldset>
    </div>
  );
}

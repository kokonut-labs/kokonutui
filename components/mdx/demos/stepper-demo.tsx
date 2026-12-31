"use client";

import { useState } from "react";
import Stepper from "@/components/kokonutui/stepper";
import { cn } from "@/lib/utils";

const PRIMARY =
  "flex h-10 cursor-pointer items-center justify-center rounded-full bg-zinc-900 px-5 font-medium text-[14px] text-white outline-none transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 disabled:cursor-default disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 dark:focus-visible:ring-offset-zinc-950 dark:hover:bg-zinc-300";

const QUESTIONS: [string, string[]][][] = [
  [
    ["Coffee", ["Flat white", "Cortado", "Filter"]],
    ["Milk", ["Whole", "Oat", "None"]],
  ],
  [
    ["Cup", ["Small", "Medium", "Large"]],
    ["Temperature", ["Hot", "Iced"]],
  ],
  [
    ["Extra shot", ["No", "One", "Two"]],
    ["Syrup", ["None", "Vanilla", "Hazelnut"]],
  ],
  [
    ["Where", ["Sinchon", "Hongdae", "Mapo"]],
    ["When", ["Now", "In 15 min", "In 30 min"]],
  ],
];

/** Ordering a coffee, so the tiles have something to fill with. */
export default function StepperDemo() {
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({
    Coffee: "Flat white",
    Milk: "Oat",
    Cup: "Medium",
  });
  const asked = QUESTIONS[Math.min(step, 3)];
  const answered = asked.filter(([q]) => answers[q]).length;
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <Stepper
        onValueChange={setStep}
        progress={answered / asked.length}
        value={step}
      />
      <div className="flex flex-col gap-4">
        {asked.map(([question, options]) => (
          <div
            className="flex flex-wrap items-center justify-between gap-2"
            key={question}
          >
            <span className="text-[14px] text-zinc-900 dark:text-zinc-100">
              {question}
            </span>
            <div className="flex gap-1.5">
              {options.map((option) => (
                <button
                  aria-pressed={answers[question] === option}
                  className={cn(
                    "h-9 cursor-pointer rounded-full px-3.5 text-[13px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-emerald-600",
                    answers[question] === option
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  )}
                  key={option}
                  onClick={() =>
                    setAnswers((a) => ({ ...a, [question]: option }))
                  }
                  type="button"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button
          className={PRIMARY}
          disabled={answered < asked.length || step > 3}
          onClick={() => setStep((s) => s + 1)}
          type="button"
        >
          {["Continue", "Continue", "Continue", "Order"][step] ?? "Ordered"}
        </button>
      </div>
    </div>
  );
}

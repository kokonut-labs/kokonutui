"use client";

import { useState } from "react";
import VerticalStepper from "@/components/kokonutui/vertical-stepper";

const PRIMARY =
  "flex h-10 cursor-pointer items-center justify-center rounded-full bg-zinc-900 px-5 font-medium text-[14px] text-white outline-none transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 disabled:cursor-default disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 dark:focus-visible:ring-offset-zinc-950 dark:hover:bg-zinc-300";
const QUIET =
  "flex h-10 cursor-pointer items-center justify-center rounded-full px-4 font-medium text-[14px] text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:invisible dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50";

export default function VerticalStepperDemo() {
  const [step, setStep] = useState(2);
  return (
    <div className="flex min-h-[440px] w-full max-w-sm flex-col gap-4">
      <VerticalStepper onValueChange={setStep} value={step} />
      <div className="flex justify-between">
        <button
          className={QUIET}
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
          type="button"
        >
          Back
        </button>
        <button
          className={PRIMARY}
          disabled={step > 4}
          onClick={() => setStep((s) => s + 1)}
          type="button"
        >
          {step > 4 ? "Done" : "Finish this step"}
        </button>
      </div>
    </div>
  );
}

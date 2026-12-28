"use client";

import { useEffect, useRef, useState } from "react";
import DatePicker from "@/components/kokonutui/date-picker";

const DAYS_AHEAD = 9;

/**
 * Docs demo only: opens by itself with a day picked once it is fully on
 * screen, so the calendar shows without a click, and folds away when it
 * leaves.
 */
export default function DatePickerDemo() {
  const [value, setValue] = useState<string | null>(null);
  const [inView, setInView] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const day = new Date();
    day.setDate(day.getDate() + DAYS_AHEAD);
    setValue(
      [
        day.getFullYear(),
        String(day.getMonth() + 1).padStart(2, "0"),
        String(day.getDate()).padStart(2, "0"),
      ].join("-")
    );
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio > 0.97),
      { threshold: [0, 0.97, 1] }
    );
    if (stage.current) {
      observer.observe(stage.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="flex h-[480px] w-full items-start justify-center"
      ref={stage}
    >
      <DatePicker
        defaultOpen={inView}
        key={String(inView)}
        onValueChange={setValue}
        value={value}
      />
    </div>
  );
}

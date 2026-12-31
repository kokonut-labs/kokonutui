"use client";

import { useState } from "react";
import InlineAlert from "@/components/kokonutui/inline-alert";
import { EASE_COLORS, FOCUS, META } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

/** Docs demo only: a dismissed alert can be brought back. */
export default function InlineAlertDemo() {
  const [dismissed, setDismissed] = useState(false);

  return dismissed ? (
    <button
      className={cn(
        META,
        "min-h-10 px-1 hover:text-black dark:hover:text-white",
        EASE_COLORS,
        FOCUS
      )}
      onClick={() => setDismissed(false)}
      type="button"
    >
      Show the alert again
    </button>
  ) : (
    <InlineAlert onDismiss={() => setDismissed(true)} />
  );
}

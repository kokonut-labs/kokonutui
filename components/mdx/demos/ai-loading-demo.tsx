"use client";

import AILoadingState from "@/components/kokonutui/ai-loading";
import { LookSwitch } from "@/components/mdx/look-switch";

/** Docs demo only: the two looks, one at a time. */
export default function AILoadingDemo() {
  return (
    <LookSwitch
      looks={[
        { name: "timeline", demo: <AILoadingState /> },
        { name: "dots", demo: <AILoadingState variant="dots" /> },
      ]}
    />
  );
}

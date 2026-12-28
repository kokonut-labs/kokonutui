"use client";

import AIAutocomplete from "@/components/kokonutui/ai-autocomplete";
import { LookSwitch } from "@/components/mdx/look-switch";

/** Docs demo only: the two looks, one at a time. */
export default function AIAutocompleteDemo() {
  return (
    <LookSwitch
      looks={[
        { name: "inline", demo: <AIAutocomplete /> },
        { name: "keys", demo: <AIAutocomplete variant="keys" /> },
      ]}
    />
  );
}

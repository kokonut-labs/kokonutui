"use client";

import { useState } from "react";
import AirplaneBanner from "@/components/kokonutui/airplane-banner";
import { PageSketch } from "@/components/mdx/page-sketch";

/** Docs demo only: the banner on a page. */
export default function AirplaneBannerDemo() {
  const [visible, setVisible] = useState(true);
  return (
    <PageSketch
      bar={<AirplaneBanner onVisibleChange={setVisible} visible={visible} />}
      nav={
        visible ? null : (
          <button
            className="relative font-medium outline-hidden after:absolute after:-inset-2.5 hover:underline focus-visible:underline"
            onClick={() => setVisible(true)}
            type="button"
          >
            Fly it again
          </button>
        )
      }
    />
  );
}

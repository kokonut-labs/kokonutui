"use client";

import { useState } from "react";
import LaunchWeekBanner from "@/components/kokonutui/launch-week-banner";
import { PageSketch } from "@/components/mdx/page-sketch";

/** Docs demo only: the banner on a page. */
export default function LaunchWeekBannerDemo() {
  const [visible, setVisible] = useState(true);
  return (
    <PageSketch
      bar={<LaunchWeekBanner onVisibleChange={setVisible} visible={visible} />}
      nav={
        visible ? null : (
          <button
            className="relative font-medium outline-hidden after:absolute after:-inset-2.5 hover:underline focus-visible:underline"
            onClick={() => setVisible(true)}
            type="button"
          >
            Launch week
          </button>
        )
      }
    />
  );
}

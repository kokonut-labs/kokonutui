"use client";

import { useState } from "react";
import AnnouncementBar, {
  AnnouncementBadge,
} from "@/components/kokonutui/announcement-bar";
import { PageSketch } from "@/components/mdx/page-sketch";

/** Docs demo only: the banner on a page, with its badge in the header. */
export default function AnnouncementBarDemo() {
  const [visible, setVisible] = useState(true);
  return (
    <PageSketch
      bar={<AnnouncementBar onVisibleChange={setVisible} visible={visible} />}
      nav={
        visible ? null : <AnnouncementBadge onClick={() => setVisible(true)} />
      }
    />
  );
}

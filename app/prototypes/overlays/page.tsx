import type { Metadata } from "next";
import { Compare } from "@/components/prototypes/overlays/compare";

export const metadata: Metadata = {
  title: "Overlays, 3 directions each",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Compare />;
}

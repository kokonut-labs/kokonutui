import type { Metadata } from "next";
import { Compare } from "@/components/prototypes/feedback/compare";

export const metadata: Metadata = {
  title: "Feedback prototypes",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Compare />;
}

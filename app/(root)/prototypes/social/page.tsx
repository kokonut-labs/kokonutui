import type { Metadata } from "next";
import { Compare } from "@/components/prototypes/social/compare";

export const metadata: Metadata = {
  title: "Social and media, five components",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Compare />;
}

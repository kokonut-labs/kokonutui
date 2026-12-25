import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/prototypes/data/compare";

export const metadata: Metadata = {
  title: "Data components, A/B/C",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense>
      <Compare />
    </Suspense>
  );
}

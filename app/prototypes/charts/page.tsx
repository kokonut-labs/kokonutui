import type { Metadata } from "next";
import Compare from "./_parts/compare";

export const metadata: Metadata = {
  title: "Chart prototypes",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Compare />;
}

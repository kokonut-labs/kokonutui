import type { Metadata } from "next";
import Compare from "@/components/prototypes/form-fields/compare";

export const metadata: Metadata = {
  title: "Form field directions",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Compare />;
}

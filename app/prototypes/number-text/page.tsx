import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/prototypes/number-text/compare";

export const metadata: Metadata = {
  title: "Number and text prototypes",
  robots: "noindex",
};

async function Stage({
  searchParams,
}: {
  searchParams: Promise<{ only?: string }>;
}) {
  const { only } = await searchParams;
  return <Compare only={only} />;
}

export default function Page(props: {
  searchParams: Promise<{ only?: string }>;
}) {
  return (
    <Suspense>
      <Stage {...props} />
    </Suspense>
  );
}

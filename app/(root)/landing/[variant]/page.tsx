import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MinimalLanding } from "@/components/landing/home/minimal";
import {
  isMinimalId,
  MINIMAL_IDS,
  MINIMAL_NAMES,
} from "@/components/landing/home/minimal-ids";
import { getParts } from "@/components/landing/home/parts";
import "@/components/landing/home/home.css";

/** Homepage proposals, for review only: never indexed, never linked. */
export const metadata: Metadata = { robots: "noindex, nofollow" };

export function generateStaticParams() {
  return MINIMAL_IDS.map((variant) => ({ variant }));
}

export default async function LandingProposal({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  if (!isMinimalId(variant)) {
    notFound();
  }
  return (
    <MinimalLanding
      name={MINIMAL_NAMES[variant]}
      parts={getParts()}
      variant={variant}
    />
  );
}

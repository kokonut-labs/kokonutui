import type { Metadata } from "next";
import { Gallery } from "@/components/landing/home/gallery";
import { getParts } from "@/components/landing/home/parts";
import "@/components/landing/home/home.css";

/** A homepage proposal, for review only: never indexed, never linked. */
export const metadata: Metadata = { robots: "noindex, nofollow" };

export default function LandingProposal() {
  return <Gallery parts={getParts()} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getParts } from "@/components/landing/home/parts";
import { CoverFrame } from "@/components/og/cover";
import type { Theme } from "@/components/og/frames";

export const metadata: Metadata = { robots: "noindex, nofollow" };

const THEMES: Theme[] = ["light", "dark"];

export function generateStaticParams() {
  return THEMES.map((theme) => ({ theme }));
}

export default async function CoverImage({
  params,
}: {
  params: Promise<{ theme: string }>;
}) {
  // A bench for drawing the link preview (bun run og), not a page for visitors.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const { theme } = await params;
  if (!THEMES.includes(theme as Theme)) {
    notFound();
  }
  // Rounded down to the ten, so the image stays true as the library grows.
  const count = `${Math.floor(getParts().length / 10) * 10}+`;
  return <CoverFrame count={count} theme={theme as Theme} />;
}

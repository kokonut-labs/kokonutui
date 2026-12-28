import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories } from "@/components/landing/home/get-categories";
import { getParts } from "@/components/landing/home/parts";
import { Apps } from "@/components/landing/proposals/apps";
import { Arch } from "@/components/landing/proposals/arch";
import { Color } from "@/components/landing/proposals/color";
import { Day } from "@/components/landing/proposals/day";
import {
  ARCHES,
  isArch,
  isProposal,
  PROPOSALS,
  type ProposalId,
} from "@/components/landing/proposals/ids";
import { PartsProvider } from "@/components/landing/proposals/kit";
import { Letter } from "@/components/landing/proposals/letter";
import { Questions } from "@/components/landing/proposals/questions";
import { ReviewBar } from "@/components/landing/proposals/review-bar";
import { Sizes } from "@/components/landing/proposals/sizes";
import { Touch } from "@/components/landing/proposals/touch";
import { RELEASES } from "@/lib/changelog";
import "@/components/landing/home/home.css";
import "@/components/landing/proposals/proposals.css";

export const metadata: Metadata = {
  title: "Homepage proposals",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return [...ARCHES, ...PROPOSALS].map(({ id }) => ({ variant: id }));
}

const VIEWS: Record<ProposalId, React.ComponentType> = {
  letter: () => <Letter added={RELEASES[0].added.length} />,
  touch: Touch,
  day: Day,
  sizes: Sizes,
  apps: Apps,
  color: Color,
  questions: Questions,
};

export default async function LandingProposal({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  if (!(isArch(variant) || isProposal(variant))) {
    notFound();
  }
  const View = isArch(variant) ? null : VIEWS[variant];
  return (
    <PartsProvider
      categories={getCategories().map(({ slug, title }) => ({
        title,
        url: `/docs/${slug}`,
      }))}
      parts={getParts().map(({ name, title, url, category }) => ({
        name,
        title,
        url,
        category,
      }))}
    >
      <ReviewBar current={variant} />
      {isArch(variant) ? <Arch key={variant} set={variant} /> : null}
      {View ? <View /> : null}
    </PartsProvider>
  );
}

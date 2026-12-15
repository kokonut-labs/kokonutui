import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getParts } from "@/components/landing/home/parts";
import {
  PROTOTYPES,
  type PrototypeId,
} from "@/components/landing/home/prototype-ids";
import { Prototype } from "@/components/landing/home/prototypes";
import "@/components/landing/home/home.css";

// Review pages for the homepage, kept out of search.
export const metadata: Metadata = {
  title: "Homepage prototypes",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return PROTOTYPES.map((p) => ({ variant: p.id }));
}

export default async function PrototypePage({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  const known = PROTOTYPES.find((p) => p.id === variant);
  if (!known) {
    notFound();
  }
  return <Prototype id={known.id as PrototypeId} parts={getParts()} />;
}

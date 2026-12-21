// PROTOTYPE (hero lab): three hero layouts to compare with the homepage.
// Delete this folder and the `lab` props once one is picked.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/landing/header";
import { Gallery, type HeroLab } from "@/components/landing/home/gallery";
import { getParts } from "@/components/landing/home/parts";
import { Footer } from "@/components/layout/footer";
import { cn } from "@/lib/utils";
import "@/components/landing/home/home.css";

const LABS: { id: HeroLab; name: string }[] = [
  { id: "a", name: "A  Wider frame" },
  { id: "b", name: "B  Get Pro leads" },
  { id: "c", name: "C  One line" },
];

export const metadata: Metadata = {
  title: "Hero prototypes",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return LABS.map(({ id }) => ({ id }));
}

export default async function HeroLabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lab = LABS.find((l) => l.id === id)?.id;
  if (!lab) {
    notFound();
  }
  return (
    <>
      <Header lab={lab} />
      <main className="relative w-full bg-white dark:bg-black">
        <Gallery lab={lab} parts={getParts()} />
      </main>
      <Footer />
      <nav
        aria-label="Hero prototypes"
        className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 gap-1 rounded-full bg-neutral-900 p-1 text-[13px] text-white shadow-lg ring-1 ring-white/10"
      >
        <Link
          className="rounded-full px-3 py-1.5 text-white/60 hover:text-white"
          href="/"
        >
          Now
        </Link>
        {LABS.map((l) => (
          <Link
            className={cn(
              "whitespace-pre rounded-full px-3 py-1.5",
              l.id === lab
                ? "bg-white text-neutral-900"
                : "text-white/60 hover:text-white"
            )}
            href={`/prototypes/hero/${l.id}`}
            key={l.id}
          >
            {l.name}
          </Link>
        ))}
      </nav>
    </>
  );
}

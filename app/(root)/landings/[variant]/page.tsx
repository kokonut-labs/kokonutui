import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { galleryProps } from "@/components/landing/home/gallery-parts";
import { getCategories } from "@/components/landing/home/get-categories";
import { Landing } from "@/components/landing/home/landings";
import {
  LANDING_PARTS,
  LANDINGS,
} from "@/components/landing/home/landings-data";
import { getParts } from "@/components/landing/home/parts";
import { cn } from "@/lib/utils";
import "@/components/landing/home/home.css";

// Homepage proposals to pick from. Delete this route once one is chosen.

export const metadata: Metadata = {
  title: "Homepage proposals",
  robots: { index: false },
};

export function generateStaticParams() {
  return LANDINGS.map(({ id }) => ({ variant: id }));
}

export default async function LandingProposal({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  const landing = LANDINGS.find(({ id }) => id === variant);
  if (!landing) {
    notFound();
  }
  return (
    <>
      <Landing
        id={landing.id}
        {...galleryProps(
          getParts(),
          getCategories(),
          LANDING_PARTS[landing.id]
        )}
      />
      <ReviewBar current={landing.id} />
    </>
  );
}

/** Plain links, so each version loads fresh and its entrance plays. */
function ReviewBar({ current }: { current: string }) {
  return (
    <nav
      aria-label="Homepage proposals"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-neutral-900 p-1 text-[13px] text-white shadow-lg dark:bg-neutral-800"
    >
      {[{ id: "", title: "Today's homepage" }, ...LANDINGS].map(
        ({ id, title }) => (
          <a
            aria-current={id === current ? "page" : undefined}
            className={cn(
              "flex h-8 items-center whitespace-nowrap rounded-full px-3",
              id === current
                ? "bg-white text-black"
                : "text-white/70 hover:text-white"
            )}
            href={id ? `/landings/${id}` : "/"}
            key={title}
            title={title}
          >
            {id ? id.toUpperCase() : "Today"}
            {id === current ? (
              <span className="ml-1.5 hidden sm:inline">{title}</span>
            ) : null}
          </a>
        )
      )}
    </nav>
  );
}

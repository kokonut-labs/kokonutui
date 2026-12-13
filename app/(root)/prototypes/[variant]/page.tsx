import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/landing/home/gallery";
import { NEWS } from "@/components/landing/home/news-ids";
import { getParts } from "@/components/landing/home/parts";
import {
  EASE_COLORS,
  FOCUS,
  LINE,
  META,
} from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";
import "@/components/landing/home/home.css";

// Review pages for the plugin news, kept out of search.
export const metadata: Metadata = {
  title: "Plugin news prototypes",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return NEWS.map((n) => ({ variant: n.id }));
}

export default async function PrototypePage({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  const known = NEWS.find((n) => n.id === variant);
  if (!known) {
    notFound();
  }
  return (
    <>
      <ReviewBar current={known.id} />
      <Gallery news={known.id} parts={getParts()} />
    </>
  );
}

/**
 * A small switcher above the hero. Plain links, so every switch is a full
 * page load and the arrival plays again.
 */
function ReviewBar({ current }: { current: string }) {
  const item = (href: string, label: string, on: boolean) => (
    <a
      className={cn(
        "rounded-full px-2.5 py-1",
        on
          ? "bg-black text-white dark:bg-white dark:text-black"
          : "text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white",
        EASE_COLORS,
        FOCUS
      )}
      href={href}
      key={href}
    >
      {label}
    </a>
  );
  return (
    <nav
      aria-label="Prototypes"
      className={cn(
        META,
        "absolute top-3 left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto whitespace-nowrap rounded-full border bg-white/90 p-1 backdrop-blur dark:bg-black/80",
        LINE
      )}
    >
      {item("/", "Current", false)}
      {NEWS.map((n) => item(`/prototypes/${n.id}`, n.label, n.id === current))}
    </nav>
  );
}

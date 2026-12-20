import type { Metadata } from "next";
import { Suspense } from "react";
import { Gallery } from "@/components/landing/home/gallery";
import { getParts } from "@/components/landing/home/parts";
import { STAR_CHIP, StarCount } from "@/components/star/star-count";
import { siteConfig } from "@/config/site";
import "@/components/landing/home/home.css";

export const metadata: Metadata = {
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  return (
    <Gallery
      parts={getParts()}
      // PROTOTYPE (star ask A): the count on the hero's Star key.
      stars={
        <Suspense fallback={null}>
          <StarCount className={STAR_CHIP} />
        </Suspense>
      }
    />
  );
}

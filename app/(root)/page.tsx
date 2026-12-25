import type { Metadata } from "next";
import { Gallery } from "@/components/landing/home/gallery";
import { galleryProps } from "@/components/landing/home/gallery-parts";
import { getCategories } from "@/components/landing/home/get-categories";
import { getParts } from "@/components/landing/home/parts";
import { siteConfig } from "@/config/site";
import "@/components/landing/home/home.css";

export const metadata: Metadata = {
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  return <Gallery {...galleryProps(getParts(), getCategories())} />;
}

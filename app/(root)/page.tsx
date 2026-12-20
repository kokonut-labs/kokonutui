import type { Metadata } from "next";
import { Gallery } from "@/components/landing/home/gallery";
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
  return <Gallery parts={getParts()} />;
}

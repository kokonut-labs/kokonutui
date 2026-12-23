import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { BRAND_FACTS_UPDATED } from "@/lib/brand-facts";
import { compareSource, source } from "@/lib/source";

/** When the most recently edited of these pages last changed. */
function newestEdit(pages: { data: { lastModified?: Date } }[]) {
  return pages.reduce<Date | undefined>((newest, { data }) => {
    const modified = data.lastModified;
    return modified && (!newest || modified > newest) ? modified : newest;
  }, undefined);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.url;
  const pages = source.getPages();

  const home: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      // The most recent page edit rather than the build time, so the
      // homepage's <lastmod> only moves when content actually changes.
      lastModified: newestEdit(pages),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  // `/docs` comes out of the loop below via the index page. Hardcoding it
  // here as well produced a duplicate, and `generateParams()` returns an
  // empty slug for it, which built a trailing-slash `/docs/` variant.
  const docsUrls: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${baseUrl}${page.url}`,
    lastModified: page.data.lastModified,
    changeFrequency: "monthly",
    priority: page.url === "/docs" ? 0.9 : 0.7,
  }));

  // Comparisons live under the homepage layout, outside the docs source.
  const comparisons = compareSource.getPages();
  const compareUrls: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/compare`,
      lastModified: newestEdit(comparisons),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...comparisons.map((page) => ({
      url: `${baseUrl}${page.url}`,
      lastModified: page.data.lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  const brandFacts: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/brand-facts`,
      lastModified: BRAND_FACTS_UPDATED,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  return [...home, ...docsUrls, ...compareUrls, ...brandFacts];
}

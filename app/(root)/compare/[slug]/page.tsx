import "@/components/landing/home/home.css";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getParts } from "@/components/landing/home/parts";
import {
  EASE_COLORS,
  FOCUS,
  INK,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { DocsPre } from "@/components/mdx/code-block";
import { Preview, type PreviewProps } from "@/components/mdx/preview";
import { siteConfig } from "@/config/site";
import { readComponentSource } from "@/lib/get-llm-text";
import { compareSource } from "@/lib/source";
import { cn } from "@/lib/utils";

/** A demo with the same install bar and Copy code as on its docs page. */
async function CompareDemo(props: PreviewProps) {
  const name = props.link.split("/").at(-1);
  const part = getParts().find((p) => p.name === name);
  const source =
    part && name
      ? await readComponentSource(name).catch(() => undefined)
      : undefined;
  return (
    <Preview
      {...props}
      part={
        part
          ? { dependencies: part.dependencies, source, url: part.url }
          : undefined
      }
    />
  );
}

const UPDATED = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const LINK = cn(
  "underline decoration-black/25 underline-offset-4 hover:text-black hover:decoration-black/60 dark:decoration-white/30 dark:hover:text-white dark:hover:decoration-white/70",
  EASE_COLORS,
  FOCUS
);

export default async function ComparePage(props: PageProps<"/compare/[slug]">) {
  const { slug } = await props.params;
  const page = compareSource.getPage([slug]);
  if (!page) {
    notFound();
  }

  const { body: MDX } = await page.data.load();
  const others = compareSource
    .getPages()
    .filter((other) => other.url !== page.url);
  const pageUrl = `${siteConfig.url}${page.url}`;
  const modified = page.data.lastModified;

  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteConfig.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Compare",
            item: `${siteConfig.url}/compare`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: page.data.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "Article",
        "@id": `${pageUrl}#article`,
        headline: page.data.title,
        description: page.data.description,
        url: pageUrl,
        dateModified: modified?.toISOString(),
        inLanguage: "en-US",
        isPartOf: { "@id": `${siteConfig.url}/#website` },
        publisher: { "@id": `${siteConfig.url}/#organization` },
        author: {
          "@type": "Person",
          name: "Dorian Baffier",
          url: siteConfig.links.twitter,
        },
      },
    ],
  });

  return (
    <article className="mx-auto w-full max-w-[760px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: static schema.org JSON-LD built from page data
        dangerouslySetInnerHTML={{ __html: schema }}
        type="application/ld+json"
      />
      <p className={META}>
        <Link className={LINK} href="/compare">
          Compare
        </Link>
        {modified ? ` · Updated ${UPDATED.format(modified)}` : null}
      </p>
      <h1
        className={cn(
          "mt-3 text-balance font-semibold text-[32px] leading-[1.1] tracking-[-0.035em] sm:text-[40px]",
          INK
        )}
      >
        {page.data.title}
      </h1>
      <p
        className={cn(
          "mt-4 max-w-[62ch] text-pretty text-[17px] leading-relaxed",
          SOFT
        )}
      >
        {page.data.description}
      </p>
      <div className="prose mt-10 max-w-none [&_table]:text-[14px] [&_td]:whitespace-normal [&_td]:align-top [&_th]:whitespace-normal">
        <MDX
          components={{
            ...defaultMdxComponents,
            pre: DocsPre,
            Preview: CompareDemo,
          }}
        />
      </div>
      <nav
        aria-label="More comparisons"
        className={cn("mt-16 border-t pt-8", LINE)}
      >
        <p className={META}>More comparisons</p>
        <ul className="mt-4 flex flex-col gap-2.5 text-[15px]">
          {others.map((other) => (
            <li key={other.url}>
              <Link className={cn(INK, LINK)} href={other.url}>
                {other.data.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  );
}

export function generateStaticParams() {
  return compareSource.getPages().map((page) => ({ slug: page.slugs[0] }));
}

export async function generateMetadata(
  props: PageProps<"/compare/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const page = compareSource.getPage([slug]);
  if (!page) {
    notFound();
  }

  // "Kokonut UI vs X" already names the site, so it skips the suffix.
  const { title } = page.data;
  const fullTitle = title.includes(siteConfig.name)
    ? title
    : `${title} | ${siteConfig.name}`;

  return {
    title: { absolute: fullTitle },
    description: page.data.description,
    keywords: page.data.keywords,
    alternates: { canonical: page.url },
    openGraph: {
      title: fullTitle,
      description: page.data.description,
      url: page.url,
      siteName: siteConfig.name,
      type: "article",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      creator: "@dorianbaffier",
      title: fullTitle,
      description: page.data.description,
    },
  };
}

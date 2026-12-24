import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import defaultMdxComponents, { createRelativeLink } from "fumadocs-ui/mdx";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories } from "@/components/landing/home/get-categories";
import { getParts } from "@/components/landing/home/parts";
import { INK, LEAF, LINE, META, MONO } from "@/components/landing/home/styles";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import TocProBanner from "@/components/landing/toc-pro-banner";
import { CategoryIndex } from "@/components/mdx/category-index";
import { Release } from "@/components/mdx/changelog-release";
import { DocsPre } from "@/components/mdx/code-block";
import { ComponentGuide } from "@/components/mdx/component-guide";
import {
  AgentEndpoints,
  AgentPrompts,
  AgentRules,
  Command,
  McpSetup,
  Note,
  SetupChoice,
} from "@/components/mdx/docs-blocks";
import { AgentsLink, KokonutMcp } from "@/components/mdx/kokonut-mcp";
import { Preview, type PreviewProps } from "@/components/mdx/preview";
import { PreviewClient } from "@/components/mdx/preview-client";
import PreviewTemplate from "@/components/mdx/preview-template";
import { ProNext } from "@/components/mdx/pro-next";
import { ProPeek } from "@/components/mdx/pro-peek";
import { ProShowcase, ProShowcaseIntro } from "@/components/mdx/pro-showcase";
import { ProTemplates } from "@/components/mdx/pro-templates";
import { UsedIn } from "@/components/mdx/used-in";
import WhatIncluded from "@/components/mdx/what-included";
import { siteConfig } from "@/config/site";
import {
  CHANGELOG_URL,
  formatReleaseDate,
  releaseAnchor,
} from "@/lib/changelog";
import { pageNeighbours } from "@/lib/docs-tree";
import { readComponentSource } from "@/lib/get-llm-text";
import { isProPeekUrl } from "@/lib/pro-peeks";
import { metaDescription, searchName } from "@/lib/search-name";
import { source } from "@/lib/source";
import { usedInFor } from "@/lib/used-in";
import { cn } from "@/lib/utils";

/**
 * The packages a demo's registry entry installs, shown on its plate, and its
 * source for Copy code. The source is public, so it ships with the page
 * rather than being fetched on click.
 */
async function plateFor({ link, isBlock }: PreviewProps) {
  const name = link.split("/").at(-1);
  const part = getParts().find((p) => p.name === name);
  if (!(part && name)) {
    return;
  }
  const source = isBlock
    ? undefined
    : await readComponentSource(name).catch(() => undefined);
  return { dependencies: part.dependencies, source };
}

/** "This component is used in …", right under the demo of a component a real app ships. */
function UsedInLine({ link }: Pick<PreviewProps, "link">) {
  const name = link.split("/").at(-1);
  const app = usedInFor(name);
  return app && name ? <UsedIn app={app} slug={name} /> : null;
}

async function DocsPreview(props: PreviewProps) {
  return (
    <>
      <Preview {...props} part={await plateFor(props)} />
      <UsedInLine link={props.link} />
    </>
  );
}

async function DocsPreviewClient(props: PreviewProps) {
  return (
    <>
      <PreviewClient {...props} part={await plateFor(props)} />
      <UsedInLine link={props.link} />
    </>
  );
}

function ogImagePath(slug: string[] = []) {
  return ["/docs-og", ...slug, "image.png"].join("/");
}

/**
 * Home, Docs, the category, then the page. The docs index is the "Docs" crumb
 * itself, and a category page is its own.
 */
function crumbsFor({ data, slugs, url }: (typeof source)["$inferPage"]) {
  const crumbs = [
    { name: "Home", url: "" },
    { name: "Docs", url: "/docs" },
  ];
  const category = slugs.length === 2 ? source.getPage([slugs[0]]) : undefined;
  if (category) {
    crumbs.push({ name: category.data.title, url: category.url });
  }
  if (slugs.length > 0) {
    crumbs.push({ name: data.title, url });
  }
  return crumbs;
}

/** The sponsor line, closing every component page. */
function SponsorLine({ shown }: { shown: boolean }) {
  if (!shown) {
    return null;
  }
  return (
    <KeptFreeBy
      align="start"
      className={cn("not-prose mt-16 border-t pt-8", LINE)}
      placement="docs-end"
    />
  );
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) {
    return notFound();
  }

  // Each page's content loads when it renders, not with every page.
  const { body: MDX, toc } = await page.data.load();

  const pageUrl = `${siteConfig.url}${page.url}`;
  const lastModified = page.data.lastModified;

  const breadcrumbData = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbsFor(page).map((crumb, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: crumb.name,
          item: `${siteConfig.url}${crumb.url}`,
        })),
      },
      {
        "@type": "TechArticle",
        "@id": `${pageUrl}#article`,
        headline: page.data.title,
        description: page.data.description,
        url: pageUrl,
        image: `${siteConfig.url}${ogImagePath(params.slug)}`,
        dateModified: lastModified?.toISOString(),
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

  // A component page documents one catalog part, and its code heads the page.
  const part = getParts().find((p) => p.url === page.url);
  // A Pro component shown here as a peek: it heads the page with PRO instead.
  const proCategory = isProPeekUrl(page.url)
    ? (getCategories().find((c) => c.slug === params.slug?.[0])?.title ??
      "Components")
    : undefined;

  // Component pages are a single plate with no markdown headings, so the
  // default TOC would render nothing but its "No Headings" empty state. Those
  // pages drop the heading list and show the Pro banner on its own; pages that
  // do have headings keep the real TOC with the banner underneath.
  const hasHeadings = toc.length > 0;
  const tableOfContent = page.data.full
    ? undefined
    : {
        // Keep the TOC enabled either way — it owns the column the banner sits
        // in — but hide the "On this page" heading and its empty state when
        // there is nothing to list.
        // The column is a landmark of its own, so its links and the Pro
        // card are not loose content beside the page.
        container: {
          "aria-label": hasHeadings ? "On this page" : "Kokonut UI Pro",
          className: hasHeadings ? undefined : "toc-headings-empty",
          role: "complementary",
        },
        footer: <TocProBanner category={params.slug?.[0]} />,
      };

  return (
    <DocsPage
      breadcrumb={{ enabled: !(part || proCategory) }}
      footer={{ items: pageNeighbours(page.url) }}
      full={page.data.full}
      tableOfContent={tableOfContent}
      tableOfContentPopover={{ enabled: hasHeadings }}
      toc={toc}
    >
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: static schema.org JSON-LD built from page data
        dangerouslySetInnerHTML={{ __html: breadcrumbData }}
        type="application/ld+json"
      />
      {part ? (
        <p className={cn(META, "flex items-baseline gap-3")}>
          <span className={cn(MONO, "font-medium text-[12px]", LEAF)}>
            {part.code}
          </span>
          <span>{part.category}</span>
          {part.isNew && part.added ? (
            <Link
              className="underline-offset-4 hover:text-black hover:underline dark:hover:text-white"
              href={`${CHANGELOG_URL}#${releaseAnchor(part.added)}`}
            >
              New, {formatReleaseDate(part.added)}
            </Link>
          ) : null}
          {part.updated ? (
            <Link
              className="underline-offset-4 hover:text-black hover:underline dark:hover:text-white"
              href={`${CHANGELOG_URL}#${releaseAnchor(part.updated)}`}
            >
              Updated, {formatReleaseDate(part.updated)}
            </Link>
          ) : null}
        </p>
      ) : null}
      {proCategory ? (
        <p className={cn(META, "flex items-baseline gap-3")}>
          <span className={cn(MONO, "font-medium text-[#FF2D55] text-[12px]")}>
            PRO
          </span>
          <span>{proCategory}</span>
        </p>
      ) : null}
      <DocsTitle className="font-semibold text-4xl tracking-[-0.03em]">
        {page.data.title}
      </DocsTitle>
      {part?.term ? (
        <p className={cn("-mt-2 font-medium text-lg", INK)}>{part.term}</p>
      ) : null}
      <DocsDescription className="max-w-[62ch] text-black/60 text-lg leading-relaxed dark:text-white/60">
        {page.data.description}
      </DocsDescription>
      <DocsBody>
        <MDX
          components={{
            ...defaultMdxComponents,
            a: createRelativeLink(source, page),
            pre: DocsPre,
            AgentEndpoints,
            AgentsLink,
            AgentPrompts,
            AgentRules,
            CategoryIndex,
            Command,
            KokonutMcp,
            McpSetup,
            Note,
            SetupChoice,
            Preview: DocsPreview,
            PreviewClient: DocsPreviewClient,
            PreviewTemplate,
            ProPeek,
            ProShowcase,
            ProShowcaseIntro,
            ProTemplates,
            Release,
            WhatIncluded,
          }}
        />
        {part && !proCategory ? (
          <ProNext category={params.slug?.[0]} slug={params.slug?.at(-1)} />
        ) : null}
        {part ? (
          <ComponentGuide
            aka={page.data.aka}
            docsPath={page.path}
            hasUsage={toc.some((item) => item.url === "#usage")}
            part={part}
            when={page.data.when}
          />
        ) : null}
        <SponsorLine shown={[part, proCategory].some(Boolean)} />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return await source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) {
    return notFound();
  }

  const ogImage = {
    url: ogImagePath(params.slug),
    width: 1200,
    height: 630,
    alt: page.data.title,
  };

  // Component and category pages say what they are in the search result
  // title, so "AI Input Selector" also answers "react chat input component".
  const isComponent = getParts().some((p) => p.url === page.url);
  const isCategory = getCategories().some(
    (c) => `/docs/${c.slug}` === page.url
  );
  let title = page.data.seoTitle ?? page.data.title;
  if (isComponent) {
    title = `${searchName(page.data.title, page.data.aka)} - React Component`;
  } else if (isCategory) {
    title = `${page.data.title} for React and Tailwind CSS`;
  }
  let kind: "component" | "pro" | "page" = "page";
  if (isProPeekUrl(page.url)) {
    kind = "pro";
  } else if (isComponent) {
    kind = "component";
  }
  const description = metaDescription(page.data.description, kind);

  return {
    title,
    description,
    alternates: {
      canonical: `${siteConfig.url}${page.url}`,
      types:
        page.url === CHANGELOG_URL
          ? { "application/rss+xml": "/changelog.xml" }
          : undefined,
    },
    openGraph: {
      title: `${page.data.title} | ${siteConfig.name}`,
      description,
      url: page.url,
      siteName: siteConfig.name,
      type: "article",
      locale: "en_US",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      creator: "@dorianbaffier",
      title: `${page.data.title} | ${siteConfig.name}`,
      description,
      images: [ogImage],
    },
  };
}

import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import { notFound } from "next/navigation";
import {
  ProLink,
  ProPage,
  ProShelf,
  RowList,
} from "@/components/prototypes/library-views";
import {
  categoryUrl,
  getLibrary,
  isVariant,
  type LibraryCategory,
  VARIANTS,
  type Variant,
} from "@/lib/prototype-library";

interface Props {
  params: Promise<{ variant: string; slug?: string[] }>;
}

// Every page is prerendered, like the docs: the filter and the Pro shelf are
// path segments (/a/cards/pro, /b/cards/pro), not query strings.
export function generateStaticParams() {
  const library = getLibrary();
  return VARIANTS.flatMap((variant) => [
    { variant, slug: [] },
    ...library.all.flatMap((category) => [
      { variant, slug: [category.slug] },
      { variant, slug: [category.slug, "free"] },
      { variant, slug: [category.slug, "pro"] },
    ]),
    ...library.pro.map((part) => ({ variant, slug: ["pro", part.name] })),
  ]);
}

export default async function Page({ params }: Props) {
  const { variant, slug = [] } = await params;
  if (!isVariant(variant)) {
    notFound();
  }
  const library = getLibrary();

  if (slug.length === 0) {
    return <IndexView library={library} variant={variant} />;
  }

  if (slug[0] === "pro" && slug[1]) {
    const part = library.pro.find((p) => p.name === slug[1]);
    if (!part) {
      notFound();
    }
    const category = library.all.find((c) => c.slug === part.category);
    return (
      <DocsPage breadcrumb={{ enabled: false }} full>
        <ProPage category={category} part={part} variant={variant} />
      </DocsPage>
    );
  }

  const category = library.all.find((c) => c.slug === slug[0]);
  const view = slug[1];
  if (
    !category ||
    slug.length > 2 ||
    (view !== undefined && view !== "free" && view !== "pro")
  ) {
    notFound();
  }
  return (
    <CategoryView
      category={category}
      filter={view ?? "all"}
      shelf={view === "pro" ? "pro" : "free"}
      variant={variant}
    />
  );
}

function count(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function IndexView({
  library,
  variant,
}: {
  library: ReturnType<typeof getLibrary>;
  variant: Variant;
}) {
  const free = library.shared.reduce((n, c) => n + c.free.length, 0);
  const pro = library.pro.length;
  const cell = (category: LibraryCategory, shelf?: "pro") => ({
    href:
      shelf === "pro"
        ? `${categoryUrl(variant, category.slug)}/pro`
        : categoryUrl(variant, category.slug),
    title: category.title,
    free: shelf === "pro" ? 0 : category.free.length,
    pro: shelf === "pro" || variant !== "b" ? category.pro.length : 0,
  });

  return (
    <DocsPage breadcrumb={{ enabled: false }} full>
      <DocsTitle>Components</DocsTitle>
      <DocsDescription>
        {variant === "b"
          ? `${free} free and open-source components, and ${pro} more in Kokonut UI Pro.`
          : `One library: ${free} free and open-source components, ${pro} more with Pro.`}
      </DocsDescription>
      <DocsBody>
        {variant === "b" ? (
          <>
            <IndexGrid
              cells={library.shared.map((c) => cell(c))}
              heading="Free and open source"
            />
            <IndexGrid
              cells={library.all
                .filter((c) => c.pro.length > 0)
                .map((c) => cell(c, "pro"))}
              heading="Kokonut UI Pro"
            />
          </>
        ) : null}
        {variant === "a" ? (
          <IndexGrid cells={library.all.map((c) => cell(c))} />
        ) : null}
        {variant === "c" ? (
          <>
            <IndexGrid cells={library.shared.map((c) => cell(c))} />
            <IndexGrid
              cells={library.proOnly.map((c) => cell(c))}
              heading="Only in Pro"
            />
          </>
        ) : null}
      </DocsBody>
    </DocsPage>
  );
}

function IndexGrid({
  cells,
  heading,
}: {
  cells: { href: string; title: string; free: number; pro: number }[];
  heading?: string;
}) {
  return (
    <section className="not-prose mt-8">
      {heading ? (
        <h2 className="mb-3 font-medium text-[15px] text-black tracking-[-0.01em] dark:text-white">
          {heading}
        </h2>
      ) : null}
      <ul className="grid grid-cols-2 gap-px border border-black/[0.13] bg-black/[0.13] sm:grid-cols-3 dark:border-white/[0.14] dark:bg-white/[0.14]">
        {cells.map((c) => (
          <li className="bg-white dark:bg-black" key={c.href}>
            <a
              className="flex h-full flex-col gap-2 px-4 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
              href={c.href}
            >
              <span className="font-medium text-[15px] text-black tracking-[-0.01em] dark:text-white">
                {c.title}
              </span>
              <span className="home-mono flex gap-3 text-[11.5px] text-black/55 dark:text-white/50">
                {c.free > 0 ? <span>{count(c.free, "free part")}</span> : null}
                {c.pro > 0 ? (
                  <span className="text-[#FF2D55]">{c.pro} Pro</span>
                ) : null}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CategoryView({
  category,
  filter,
  shelf,
  variant,
}: {
  category: LibraryCategory;
  filter: string;
  shelf: "free" | "pro";
  variant: Variant;
}) {
  const proOnly = category.free.length === 0;

  if (variant === "b") {
    const onPro = shelf === "pro" || proOnly;
    return (
      <DocsPage breadcrumb={{ enabled: false }} full>
        <DocsTitle>
          {onPro ? `${category.title} in Pro` : category.title}
        </DocsTitle>
        <DocsDescription>
          {onPro
            ? `${count(category.pro.length, "component")} from Kokonut UI Pro.`
            : `${count(category.free.length, "free component")}, MIT licensed.`}
        </DocsDescription>
        <DocsBody>
          {onPro ? (
            <ProShelf parts={category.pro} variant={variant} />
          ) : (
            <RowList
              rows={category.free.map((part) => ({
                kind: "free" as const,
                part,
              }))}
              variant={variant}
            />
          )}
        </DocsBody>
      </DocsPage>
    );
  }

  if (variant === "a") {
    const rows = [
      ...category.free.map((part) => ({ kind: "free" as const, part })),
      ...category.pro.map((part) => ({ kind: "pro" as const, part })),
    ]
      .filter((row) => filter === "all" || row.kind === filter)
      .sort((x, y) => x.part.title.localeCompare(y.part.title));
    return (
      <DocsPage breadcrumb={{ enabled: false }} full>
        <DocsTitle>{category.title}</DocsTitle>
        <DocsDescription>
          {proOnly
            ? `${count(category.pro.length, "component")}, all in Pro.`
            : `${count(category.free.length, "free component")} and ${category.pro.length} in Pro, listed together.`}
        </DocsDescription>
        <DocsBody>
          <FilterTabs
            base={categoryUrl(variant, category.slug)}
            current={filter}
          />
          <RowList rows={rows} variant={variant} />
        </DocsBody>
      </DocsPage>
    );
  }

  // C: free parts first, then this category's Pro parts under one rule.
  return (
    <DocsPage breadcrumb={{ enabled: false }} full>
      <DocsTitle>{category.title}</DocsTitle>
      <DocsDescription>
        {proOnly
          ? `${count(category.pro.length, "component")}, only in Pro.`
          : `${count(category.free.length, "free component")}, MIT licensed.${category.pro.length > 0 ? ` ${category.pro.length} more in Pro.` : ""}`}
      </DocsDescription>
      <DocsBody>
        {proOnly ? null : (
          <RowList
            rows={category.free.map((part) => ({
              kind: "free" as const,
              part,
            }))}
            variant={variant}
          />
        )}
        {category.pro.length > 0 ? (
          <section className="not-prose mt-12 scroll-mt-24" id="pro">
            {proOnly ? null : (
              <div className="mb-4 flex items-baseline gap-3 border-black/[0.13] border-t pt-4 dark:border-white/[0.14]">
                <span className="home-mono text-[#FF2D55] text-[11.5px]">
                  PRO
                </span>
                <span className="font-medium text-[15px] text-black tracking-[-0.01em] dark:text-white">
                  {category.pro.length} more {category.title.toLowerCase()} in
                  Kokonut UI Pro
                </span>
                <ProLink className="ml-auto" />
              </div>
            )}
            <ProShelf parts={category.pro} variant={variant} />
          </section>
        ) : null}
      </DocsBody>
    </DocsPage>
  );
}

const FILTERS = [
  { id: "all", name: "All" },
  { id: "free", name: "Free" },
  { id: "pro", name: "Pro" },
];

function FilterTabs({ base, current }: { base: string; current: string }) {
  return (
    <div className="not-prose mt-6 inline-flex gap-1 rounded-full border border-black/[0.13] p-1 dark:border-white/[0.14]">
      {FILTERS.map((f) => (
        <a
          aria-current={f.id === current ? "page" : undefined}
          className={
            f.id === current
              ? "rounded-full bg-black px-3 py-1 text-[12.5px] text-white dark:bg-white dark:text-black"
              : "rounded-full px-3 py-1 text-[12.5px] text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white"
          }
          href={f.id === "all" ? base : `${base}/${f.id}`}
          key={f.id}
        >
          {f.name}
        </a>
      ))}
    </div>
  );
}

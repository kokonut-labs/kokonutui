import type * as PageTree from "fumadocs-core/page-tree";
import { getParts, type Part } from "@/components/landing/home/parts";
import { getProPeek, peekStill } from "@/lib/pro-peeks";
import { PRO_SHOWCASE, showcaseStill } from "@/lib/pro-showcase";

// Prototype only: how one library of free and Pro components could be
// browsed once both sites share kokonutui.com. Every Pro part here is a
// still copied from the Pro repo; no Pro code ships with this site.

export const VARIANTS = ["a", "b", "c"] as const;
export type Variant = (typeof VARIANTS)[number];

export const VARIANT_NAMES: Record<Variant, string> = {
  a: "Mixed",
  b: "Two shelves",
  c: "One library",
};

export const isVariant = (value: string): value is Variant =>
  (VARIANTS as readonly string[]).includes(value);

export const BASE = "/prototypes/library";

export interface ProPart {
  name: string;
  title: string;
  line: string;
  /** A free category's slug, or a Pro-only group's id. */
  category: string;
  still: (theme: "light" | "dark") => string;
}

export interface LibraryCategory {
  slug: string;
  title: string;
  free: Part[];
  pro: ProPart[];
}

// Free categories in the order the docs list them.
const FREE_ORDER = [
  "ai",
  "cards",
  "inputs",
  "buttons",
  "media",
  "navigation",
  "feedback",
  "texts",
  "backgrounds",
];

const FREE_TITLES: Record<string, string> = {
  ai: "AI",
  cards: "Cards",
  inputs: "Inputs",
  buttons: "Buttons",
  media: "Media",
  navigation: "Navigation",
  feedback: "Feedback",
  texts: "Text",
  backgrounds: "Backgrounds",
};

// Kinds of part only Pro has, in the order its docs list them.
const PRO_ONLY = [
  { slug: "heroes", title: "Heroes" },
  { slug: "sections", title: "Sections" },
  { slug: "app-ui", title: "App UI" },
  { slug: "forms-and-dialogs", title: "Forms and dialogs" },
  { slug: "pricing", title: "Pricing" },
  { slug: "pages", title: "Pages" },
];

// Where a Pro part lands when its kind also exists for free.
const SHARED_HOME: Record<string, string> = {
  "image-generation-card": "ai",
  "slash-command-menu": "ai",
  "audio-player-card": "media",
  "pay-button": "buttons",
};
const GROUP_HOME: Record<string, string> = {
  cards: "cards",
  inputs: "inputs",
};

function proParts(): ProPart[] {
  const parts: ProPart[] = [];
  const seen = new Set<string>();
  for (const group of PRO_SHOWCASE) {
    for (const item of group.items) {
      seen.add(item.name);
      parts.push({
        name: item.name,
        title: item.title,
        line: item.line,
        category: SHARED_HOME[item.name] ?? GROUP_HOME[group.id] ?? group.id,
        still: (theme) => showcaseStill(item.name, theme),
      });
    }
  }
  // The one peek the showcase page doesn't carry.
  const slash = getProPeek("slash-command-menu");
  if (slash && !seen.has(slash.name)) {
    parts.push({
      name: slash.name,
      title: "Slash Command Menu",
      line: slash.features.join(". "),
      category: "ai",
      still: (theme) => peekStill(slash.name, theme),
    });
  }
  return parts;
}

export function getLibrary() {
  const free = getParts();
  const pro = proParts();
  const shared: LibraryCategory[] = FREE_ORDER.map((slug) => ({
    slug,
    title: FREE_TITLES[slug] ?? slug,
    free: free.filter((part) => part.categorySlug === slug),
    pro: pro.filter((part) => part.category === slug),
  }));
  const proOnly: LibraryCategory[] = PRO_ONLY.map(({ slug, title }) => ({
    slug,
    title,
    free: [],
    pro: pro.filter((part) => part.category === slug),
  }));
  return { shared, proOnly, all: [...shared, ...proOnly], pro };
}

export const proUrl = (variant: Variant, name: string) =>
  `${BASE}/${variant}/pro/${name}`;
export const categoryUrl = (variant: Variant, slug: string) =>
  `${BASE}/${variant}/${slug}`;

const PRO_TAG = "PRO";

function page(
  name: string,
  url: string,
  tag?: string
): PageTree.Item & { tag?: string } {
  return { type: "page", name, url, tag };
}

/**
 * The sidebar for each layout. Tags are drawn by the layout (it owns the
 * styles), so rows only say which one they carry.
 */
export function getTree(variant: Variant): {
  name: string;
  children: PageTree.Node[];
} {
  const { shared, proOnly } = getLibrary();
  const intro: PageTree.Node[] = [
    page("Introduction", "/docs"),
    page("All components", `${BASE}/${variant}`),
  ];

  const freeRows = (category: LibraryCategory) =>
    category.free.map((part) => page(part.title, part.url));

  if (variant === "a") {
    const folders = [...shared, ...proOnly].map(
      (category): PageTree.Folder => ({
        type: "folder",
        name: category.title,
        defaultOpen: true,
        index: page(category.title, categoryUrl(variant, category.slug)),
        children: [
          ...freeRows(category),
          ...category.pro.map((part) =>
            page(part.title, proUrl(variant, part.name), PRO_TAG)
          ),
        ],
      })
    );
    return { name: "Library", children: [...intro, ...folders] };
  }

  if (variant === "b") {
    const freeFolders = shared.map(
      (category): PageTree.Folder => ({
        type: "folder",
        name: category.title,
        defaultOpen: true,
        index: page(category.title, categoryUrl(variant, category.slug)),
        children: freeRows(category),
      })
    );
    const proFolders = [...shared, ...proOnly]
      .filter((category) => category.pro.length > 0)
      .map(
        (category): PageTree.Folder => ({
          type: "folder",
          name: category.title,
          defaultOpen: false,
          index: page(
            category.title,
            `${categoryUrl(variant, category.slug)}/pro`
          ),
          children: category.pro.map((part) =>
            page(part.title, proUrl(variant, part.name))
          ),
        })
      );
    return {
      name: "Library",
      children: [
        ...intro,
        { type: "separator", name: "Free and open source" },
        ...freeFolders,
        { type: "separator", name: "Kokonut UI Pro" },
        ...proFolders,
        page("Templates", "/docs/templates"),
      ],
    };
  }

  // C: one list of categories. A shared category ends on a single row that
  // counts its Pro parts; kinds only Pro has sit together at the bottom.
  const sharedFolders = shared.map(
    (category): PageTree.Folder => ({
      type: "folder",
      name: category.title,
      defaultOpen: true,
      index: page(category.title, categoryUrl(variant, category.slug)),
      children: [
        ...freeRows(category),
        ...(category.pro.length > 0
          ? [
              page(
                `${category.pro.length} more in Pro`,
                `${categoryUrl(variant, category.slug)}#pro`,
                "more"
              ),
            ]
          : []),
      ],
    })
  );
  const proFolders = proOnly.map(
    (category): PageTree.Folder => ({
      type: "folder",
      name: category.title,
      defaultOpen: false,
      index: page(category.title, categoryUrl(variant, category.slug)),
      children: category.pro.map((part) =>
        page(part.title, proUrl(variant, part.name))
      ),
    })
  );
  return {
    name: "Library",
    children: [
      ...intro,
      ...sharedFolders,
      { type: "separator", name: "Only in Pro" },
      ...proFolders,
      page("Templates", "/docs/templates"),
    ],
  };
}

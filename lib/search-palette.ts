import type * as PageTree from "fumadocs-core/page-tree";
import { getParts } from "@/components/landing/home/parts";
import { isRecentlyUpdatedPage } from "@/lib/changelog";
import { isProPeekUrl } from "@/lib/pro-peeks";
import { PRO_SHOWCASE_PAGE } from "@/lib/pro-showcase";
import { PRO_TEMPLATES_PAGE } from "@/lib/pro-templates";
import { source } from "@/lib/source";

// What the Cmd K palette knows before anyone types: every docs page with its
// catalog code and tags, in sidebar order. Served once as static JSON by
// app/api/search/palette, so no page carries it in its HTML.

export type PaletteTag = "New" | "Updated" | "Pro";

export interface PalettePage {
  url: string;
  title: string;
  description?: string;
  /** Catalog code ("AI-04") for a free component, as in the sidebar. */
  code?: string;
  /** Registry name, for the install command. Free components only. */
  name?: string;
  /** The category's short title ("AI", "Cards"). */
  category?: string;
  tag?: PaletteTag;
}

export interface PaletteCategory {
  title: string;
  url: string;
  /** Two-letter prefix of its catalog codes. */
  prefix: string;
  /** Free components and Pro peeks, in sidebar order. */
  pages: string[];
  /** How many of its parts are new, as the sidebar folder says. */
  fresh: number;
}

export interface PaletteData {
  categories: PaletteCategory[];
  /** Top-level docs pages: installation, agents, changelog, templates. */
  guides: string[];
  pages: Record<string, PalettePage>;
}

const DOCS = "/docs/";

export const proPage = (url: string) =>
  url === PRO_TEMPLATES_PAGE || url === PRO_SHOWCASE_PAGE || isProPeekUrl(url);

function pageFacts(url: string, title: string): PalettePage {
  const page = source.getPage(
    url === "/docs" ? [] : url.slice(DOCS.length).split("/")
  );
  let tag: PaletteTag | undefined;
  if (proPage(url)) {
    tag = "Pro";
  } else if (isRecentlyUpdatedPage(url)) {
    tag = "Updated";
  }
  return {
    url,
    title: page?.data.title ?? title,
    description: page?.data.description,
    tag,
  };
}

type Parts = Map<string, ReturnType<typeof getParts>[number]>;

/** One sidebar folder: its pages go into `pages`, its row is returned. */
function readCategory(
  folder: PageTree.Folder,
  parts: Parts,
  pages: Record<string, PalettePage>
): PaletteCategory | undefined {
  const title = typeof folder.name === "string" ? folder.name : "Components";
  const urls: string[] = [];
  let prefix = "";
  let fresh = 0;

  for (const child of folder.children) {
    if (child.type !== "page" || !child.url.startsWith(DOCS)) {
      continue;
    }
    urls.push(child.url);
    const part = parts.get(child.url);
    if (!part) {
      // A Pro peek: listed with the free parts, tagged Pro.
      pages[child.url] = {
        ...pageFacts(child.url, String(child.name)),
        category: title,
      };
      continue;
    }
    prefix ||= part.code.split("-")[0];
    fresh += part.isNew ? 1 : 0;
    let tag: PaletteTag | undefined;
    if (part.isNew) {
      tag = "New";
    } else if (part.updated) {
      tag = "Updated";
    }
    pages[child.url] = {
      url: child.url,
      title: part.title,
      description: part.description,
      code: part.code,
      name: part.name,
      category: title,
      tag,
    };
  }

  const url = folder.index?.url ?? urls[0]?.split("/").slice(0, 3).join("/");
  if (urls.length === 0 || !url) {
    return;
  }
  return { title, url, prefix, pages: urls, fresh };
}

export function getPaletteData(): PaletteData {
  const parts: Parts = new Map(getParts().map((part) => [part.url, part]));
  const pages: Record<string, PalettePage> = {};
  const categories: PaletteCategory[] = [];
  const guides: string[] = [];

  for (const node of source.getPageTree().children) {
    if (node.type === "page") {
      pages[node.url] = pageFacts(node.url, String(node.name));
      guides.push(node.url);
    } else if (node.type === "folder") {
      const category = readCategory(node, parts, pages);
      if (category) {
        categories.push(category);
      }
    }
  }

  return { categories, guides, pages };
}

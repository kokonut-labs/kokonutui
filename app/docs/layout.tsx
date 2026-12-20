import type * as PageTree from "fumadocs-core/page-tree";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getParts } from "@/components/landing/home/parts";
import { LEAF, MONO } from "@/components/landing/home/styles";
import { SidebarKeptFreeBy } from "@/components/landing/products/sidebar-kept-free-by";
import { StarCount } from "@/components/star/star-count";
import { StarIcon } from "@/components/star/star-icon";
import { siteConfig } from "@/config/site";
import { isRecentlyUpdatedPage } from "@/lib/changelog";
import { isProPeekUrl } from "@/lib/pro-peeks";
import { PRO_SHOWCASE_PAGE } from "@/lib/pro-showcase";
import { PRO_TEMPLATES_PAGE } from "@/lib/pro-templates";
import { source } from "@/lib/source";
import { cn } from "@/lib/utils";
import { baseOptions } from "../layout.config";

export const metadata: Metadata = {
  title: {
    template: "%s | Kokonut UI",
    default: "Kokonut UI: Open-Source AI Components for React",
  },
};

/** A sidebar row's name with a small mono tag on the right. */
function tagged(name: PageTree.Node["name"], tag: string, color = LEAF) {
  return (
    <span
      className="flex w-full min-w-0 items-baseline justify-between gap-2"
      key="name"
    >
      <span className="min-w-0 truncate">{name}</span>
      <span
        className={cn(MONO, "shrink-0 whitespace-nowrap text-[10.5px]", color)}
      >
        {tag}
      </span>
    </span>
  );
}

/** A folder's tag: how many of its pages are new, else how many updated. */
function folderTag(
  children: PageTree.Node[],
  tags: Map<string, "New" | "Updated">
) {
  let added = 0;
  let updated = 0;
  for (const child of children) {
    const tag = child.type === "page" ? tags.get(child.url) : undefined;
    if (tag === "New") {
      added += 1;
    } else if (tag === "Updated") {
      updated += 1;
    }
  }
  if (added > 0) {
    return `${added} new`;
  }
  return updated > 0 ? `${updated} updated` : undefined;
}

/**
 * The sidebar reads like the homepage's index: each component is listed by
 * its catalog code instead of an icon. Only the category says how many of
 * its parts are new or updated; component rows stay plain, and the
 * category page tags each one.
 */
function withCodes(tree: PageTree.Root): PageTree.Root {
  const parts = getParts();
  const codes = new Map(parts.map((part) => [part.url, part.code]));
  const tags = new Map<string, "New" | "Updated">();
  for (const part of parts) {
    if (part.isNew) {
      tags.set(part.url, "New");
    } else if (part.updated) {
      tags.set(part.url, "Updated");
    }
  }

  const visit = (node: PageTree.Node): PageTree.Node => {
    if (node.type === "folder") {
      // Folders start open, and still carry the count of new or updated
      // parts inside.
      const tag = folderTag(node.children, tags);
      return {
        ...node,
        defaultOpen: true,
        name: tag ? tagged(node.name, tag) : node.name,
        children: node.children.map(visit),
      };
    }
    // Templates and the Pro peeks are Pro, and the sidebar says so before
    // anyone clicks; the pages themselves stay on this site.
    if (
      node.type === "page" &&
      (node.url === PRO_TEMPLATES_PAGE ||
        node.url === PRO_SHOWCASE_PAGE ||
        isProPeekUrl(node.url))
    ) {
      return { ...node, name: tagged(node.name, "PRO", "text-[#FF2D55]") };
    }
    // Guide pages with news, like the Agents page when the MCP server landed.
    if (node.type === "page" && isRecentlyUpdatedPage(node.url)) {
      return { ...node, name: tagged(node.name, "Updated") };
    }
    const code = node.type === "page" ? codes.get(node.url) : undefined;
    if (!code || node.type !== "page") {
      return node;
    }
    return {
      ...node,
      icon: (
        <span
          className={cn(
            MONO,
            "w-[5ch] shrink-0 text-[11px] text-black/55 dark:text-white/50"
          )}
          key={code}
        >
          {code}
        </span>
      ),
    };
  };

  return { ...tree, children: tree.children.map(visit) };
}

/**
 * PROTOTYPE (star ask C): the docs never showed the star count. One row at
 * the foot of the sidebar, above "Kept free by".
 */
function SidebarStar() {
  return (
    <a
      className="group/star mt-3 flex h-8 items-center justify-between rounded-lg pr-2.5 pl-2 text-[12px] text-black/70 outline-none ring-1 ring-black/[0.08] transition-[background-color,box-shadow,color] duration-150 ease-out hover:bg-black/[0.03] hover:text-black hover:ring-black/[0.14] focus-visible:ring-2 focus-visible:ring-black/25 dark:text-white/70 dark:ring-white/[0.1] dark:focus-visible:ring-white/35 dark:hover:bg-white/[0.04] dark:hover:text-white dark:hover:ring-white/[0.18]"
      data-star-variant="c"
      href={siteConfig.links.github}
      rel="noopener noreferrer"
      target="_blank"
    >
      <span className="flex items-center gap-2">
        <StarIcon className="size-3.5" />
        Star on GitHub
      </span>
      <Suspense fallback={null}>
        <StarCount
          className={cn(MONO, "text-[11px] text-black/55 dark:text-white/50")}
        />
      </Suspense>
    </a>
  );
}

export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <DocsLayout
      {...baseOptions()}
      // Rows keep Next's default prefetch: the ones on screen are fetched in
      // the background (about 20, 10 KB each), so a click doesn't wait.
      sidebar={{
        footer: (
          <>
            <SidebarStar />
            <SidebarKeptFreeBy />
          </>
        ),
      }}
      tree={withCodes(source.getPageTree())}
    >
      {children}
    </DocsLayout>
  );
}

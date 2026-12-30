import type * as PageTree from "fumadocs-core/page-tree";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { LockIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { MONO } from "@/components/landing/home/styles";
import { LibraryBar } from "@/components/prototypes/library-bar";
import { getTree, isVariant } from "@/lib/prototype-library";
import { cn } from "@/lib/utils";
import { baseOptions } from "../../../layout.config";

export const metadata: Metadata = {
  title: "Library prototype | Kokonut UI",
  robots: { index: false, follow: false },
};

const PRO_RED = "text-[#FF2D55]";

function tagged(name: ReactNode, tag: string, className: string) {
  return (
    <span className="flex w-full min-w-0 items-baseline justify-between gap-2">
      <span className="min-w-0 truncate">{name}</span>
      <span className={cn(MONO, "shrink-0 text-[10.5px]", className)}>
        {tag}
      </span>
    </span>
  );
}

/** Draws each row's tag: PRO in red, or a quiet lock. */
function drawTags(nodes: PageTree.Node[]): PageTree.Node[] {
  return nodes.map((node) => {
    if (node.type === "folder") {
      return { ...node, children: drawTags(node.children) };
    }
    if (node.type !== "page" || !("tag" in node) || !node.tag) {
      return node;
    }
    const { tag, ...rest } = node as PageTree.Item & { tag: string };
    if (tag === "lock") {
      return {
        ...rest,
        name: (
          <span className="flex w-full min-w-0 items-center justify-between gap-2">
            <span className="min-w-0 truncate">{rest.name}</span>
            <LockIcon
              aria-label="Pro"
              className="size-3 shrink-0 text-black/35 dark:text-white/35"
            />
          </span>
        ),
      };
    }
    return { ...rest, name: tagged(rest.name, tag, PRO_RED) };
  });
}

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  if (!isVariant(variant)) {
    notFound();
  }
  const tree = getTree(variant);

  return (
    <DocsLayout
      {...baseOptions()}
      tree={{ name: tree.name, children: drawTags(tree.children) }}
    >
      {children}
      <Suspense>
        <LibraryBar />
      </Suspense>
    </DocsLayout>
  );
}

import { DocsLayout } from "fumadocs-ui/layouts/docs";
import type { Metadata } from "next";
import { SidebarKeptFreeBy } from "@/components/landing/products/sidebar-kept-free-by";
import { sidebarTree } from "@/lib/docs-tree";
import { baseOptions } from "../layout.config";

export const metadata: Metadata = {
  title: {
    template: "%s | Kokonut UI",
    default: "Kokonut UI: Open-Source UI and AI Components for React",
  },
};

export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <DocsLayout
      {...baseOptions()}
      // Rows keep Next's default prefetch: the ones on screen are fetched in
      // the background (about 20, 10 KB each), so a click doesn't wait.
      sidebar={{ footer: <SidebarKeptFreeBy /> }}
      tree={sidebarTree()}
    >
      {children}
    </DocsLayout>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { preloadDemo } from "@/components/mdx/lazy-demo";

const SIDEBARS = "#nd-sidebar, #nd-sidebar-mobile";

// Long enough that sweeping the pointer down the list doesn't prefetch every
// row it crosses, short next to the usual gap between pointing and clicking.
const HOVER_DELAY_MS = 30;

/** The docs page a link points to, and whether it sits in the sidebar. */
function docsLink(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return null;
  }
  const link = target.closest("a[href^='/docs']");
  const href = link?.getAttribute("href")?.split("#")[0];
  return href ? { href, inSidebar: Boolean(link?.closest(SIDEBARS)) } : null;
}

/**
 * Gets a docs page ready when someone points at, presses or focuses a link
 * to it: after a short hover, and at once on press or focus, so a quick
 * click doesn't wait for the hover delay.
 *
 * - Sidebar rows don't prefetch as they scroll into view (that was about 80
 *   requests per page view), and `prefetch: false` on a Next link also turns
 *   off its hover prefetch, so sidebar rows are prefetched here.
 * - Every docs link also starts loading the page's demo components. Without
 *   that the demo's code was only requested once the new page rendered, and
 *   React held the whole page back about 300ms waiting for it.
 */
export function DocsLinkIntent({
  demos,
}: {
  /** Demo paths per page URL, from each page's `demos` export. */
  demos: Record<string, string[]>;
}) {
  const router = useRouter();

  useEffect(() => {
    let pending: string | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const warm = ({
      href,
      inSidebar,
    }: {
      href: string;
      inSidebar: boolean;
    }) => {
      // Other links prefetch themselves.
      if (inSidebar) {
        router.prefetch(href);
      }
      for (const demo of demos[href] ?? []) {
        // A failed load shows up where the demo renders, not here.
        preloadDemo(demo).catch(() => undefined);
      }
    };
    const onPointerOver = (event: PointerEvent) => {
      const link = docsLink(event.target);
      if ((link?.href ?? null) === pending) {
        return;
      }
      clearTimeout(timer);
      pending = link?.href ?? null;
      if (link) {
        timer = setTimeout(() => warm(link), HOVER_DELAY_MS);
      }
    };
    const onPress = (event: Event) => {
      const link = docsLink(event.target);
      if (link) {
        clearTimeout(timer);
        warm(link);
      }
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointerdown", onPress, { passive: true });
    document.addEventListener("focusin", onPress);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("focusin", onPress);
    };
  }, [router, demos]);

  return null;
}

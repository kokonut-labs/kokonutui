import { defineConfig } from "fumadocs-mdx/config";
import { remarkLazyDemos } from "./lib/mdx/remark-lazy-demos";

// Global MDX options only: the docs collection itself is declared with the
// macro API in `lib/source.ts`.
export default defineConfig({
  mdxOptions: {
    // Demos load where they render instead of shipping with every page.
    remarkPlugins: (plugins) => [remarkLazyDemos, ...plugins],
  },
});

import type { LLMsOptions } from "fumadocs-core/mdx-plugins/remark-llms";
import { loader } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";
import { icons } from "lucide-react";
import { createElement } from "react";
import { z } from "zod";

/**
 * Docs pages are almost entirely JSX — the install command, source code and
 * usage live inside the `Preview` components rather than in Markdown prose.
 * Keeping them as placeholders lets `lib/get-llm-text.ts` swap in the real
 * component source at render time, so the `.md` endpoints carry actual
 * content instead of an empty shell.
 */
const llmsOptions: LLMsOptions = {
  // Placeholders need the string form of the processed Markdown.
  output: "string",
  // The page's own blocks (commands, notes, the agent setup, the changelog)
  // are rendered as Markdown there too, so no raw JSX reaches the `.md`.
  mdxAsPlaceholder: [
    "Preview",
    "PreviewClient",
    "PreviewTemplate",
    "ProTemplates",
    "ProShowcase",
    "ProShowcaseIntro",
    "ProPeek",
    "Command",
    "Note",
    "McpSetup",
    "KokonutMcp",
    "AgentsLink",
    "AgentRules",
    "AgentPrompts",
    "AgentEndpoints",
    "Release",
    "SetupChoice",
  ],
  // Heading ids would print as `[#slug]` after every heading.
  headingIds: false,
};

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    // Real per-page git timestamps, so the sitemap reports accurate
    // <lastmod> values instead of the build time for every page.
    lastModified: true,
    postprocess: {
      includeProcessedMarkdown: llmsOptions,
    },
    schema: pageSchema.extend({
      /**
       * Search-only synonyms ("glow", "cta", "shimmer"…) folded into the
       * Orama index by `app/api/search/route.ts` — component pages have
       * almost no prose, so title + description alone miss these terms.
       */
      keywords: z.array(z.string()).optional(),
      /** The title in search results, when the page's own is too short to say what it's about. */
      seoTitle: z.string().optional(),
      /**
       * What people call the component when they search or prompt for it
       * ("swipeable card stack" for Throw Deck). The first leads the page
       * title; all of them read in the install paragraph and feed search.
       */
      aka: z.array(z.string()).optional(),
      /**
       * What the component is for and which one fits better otherwise, with
       * other components as `registry-name`. Agents read it to choose, and
       * `check:registry` checks the names.
       */
      when: z.string().optional(),
    }),
  },
});

/**
 * Comparison and "best of" pages. They answer a search rather than document
 * a component, so they live at /compare under the homepage layout instead
 * of in the docs.
 */
const compare = defineDocs({
  dir: "content/compare",
  docs: {
    lastModified: true,
    schema: pageSchema.extend({
      keywords: z.array(z.string()).optional(),
    }),
  },
});

export const compareSource = loader({
  baseUrl: "/compare",
  source: compare.toFumadocsSource(),
});

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
  icon(icon) {
    if (!icon) {
      return;
    }

    if (icon in icons) {
      return createElement(icons[icon as keyof typeof icons]);
    }
  },
});

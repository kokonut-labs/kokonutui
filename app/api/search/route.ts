import { createFromSource } from "fumadocs-core/search/server";
import { source } from "@/lib/source";

// Exports the prebuilt Orama index once (staticGET) instead of running a
// search per keystroke — the client downloads it and searches in-browser.
// staticGET never reads the request, so the route is prerendered at build.
export const { staticGET: GET } = createFromSource(source, {
  // https://docs.orama.com/docs/orama-js/supported-languages
  language: "english",
  // Results come back in relevance order and nothing sorts by a field, so
  // the sort index (about a third of the file) is dead weight.
  sort: { enabled: false },
  async buildIndex(page) {
    const { title, description, keywords = [], aka = [] } = page.data;
    const terms = [...aka, ...keywords];
    const structuredData = await page.data.structuredData();

    return {
      id: page.url,
      title,
      description,
      url: page.url,
      structuredData: {
        // Docs pages open with an empty `#` placeholder heading — keep it
        // out of the index so it can't surface as a blank result.
        headings: structuredData.headings.filter((heading) =>
          heading.content.trim()
        ),
        // Component pages have almost no prose, so the search names and
        // keywords ("glow", "cta", …) are indexed as an extra content record.
        contents: [
          // Demo elements (`<Demo(...) />`) carry no words anyone searches.
          ...structuredData.contents.filter(
            (block) => !block.content.trimStart().startsWith("<")
          ),
          ...(terms.length
            ? [{ heading: undefined, content: terms.join(", ") }]
            : []),
        ],
      },
    };
  },
});

import { getParts } from "@/components/landing/home/parts";
import { siteConfig } from "@/config/site";
import {
  CHANGELOG_URL,
  formatReleaseDate,
  RELEASES,
  type Release,
  releaseAnchor,
} from "@/lib/changelog";

const PAGE = `${siteConfig.url}${CHANGELOG_URL}`;

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};
const escapeXml = (text: string) =>
  text.replace(/[&<>"]/g, (character) => ENTITIES[character]);

/** "3 new components and 2 improved", or "Library updates". */
function summaryOf({ added, improved }: Release) {
  const parts = [
    added.length > 0
      ? `${added.length} new component${added.length === 1 ? "" : "s"}`
      : "",
    improved.length > 0 ? `${improved.length} improved` : "",
  ].filter(Boolean);
  return parts.join(" and ") || "Library updates";
}

/** The changelog as an RSS feed, from the same releases as the page. */
export function GET() {
  const parts = new Map(getParts().map((part) => [part.name, part]));

  const items = RELEASES.map((release) => {
    const link = `${PAGE}#${releaseAnchor(release.date)}`;
    const lines = [
      ...[...release.added, ...release.improved].flatMap((entry) => {
        const part = parts.get(entry.name);
        const text = entry.note ?? part?.description ?? "";
        return part
          ? `<li><a href="${siteConfig.url}${part.url}">${escapeXml(part.title)}</a>: ${escapeXml(text)}</li>`
          : [];
      }),
      ...(release.library ?? []).map(
        (change) => `<li>${escapeXml(change.note)}</li>`
      ),
    ];
    return `    <item>
      <title>${formatReleaseDate(release.date)}: ${summaryOf(release)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${new Date(`${release.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(`<ul>${lines.join("")}</ul>`)}</description>
    </item>`;
  });

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${siteConfig.name} changelog</title>
    <link>${PAGE}</link>
    <atom:link href="${siteConfig.url}/changelog.xml" rel="self" type="application/rss+xml"/>
    <description>New and updated ${siteConfig.name} components, release by release.</description>
    <language>en</language>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(feed, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

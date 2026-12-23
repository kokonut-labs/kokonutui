import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getLLMText } from "@/lib/get-llm-text";
import { source } from "@/lib/source";

export async function GET(
  _req: Request,
  { params }: RouteContext<"/llms.mdx/docs/[[...slug]]">
) {
  const { slug } = await params;
  const page = source.getPage(slug);

  if (!page) {
    notFound();
  }

  return new Response(await getLLMText(page), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // The same text as the page, so search engines should rank the page.
      Link: `<${siteConfig.url}${page.url}>; rel="canonical"`,
      "Cache-Control": "public, max-age=0, s-maxage=3600, must-revalidate",
    },
  });
}

export function generateStaticParams() {
  return source.generateParams();
}

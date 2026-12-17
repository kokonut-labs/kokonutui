import { getBrandFacts } from "@/lib/brand-facts";

/**
 * The /brand-facts page as JSON, for AI assistants and tools that want the
 * facts without the page around them.
 */
export function GET() {
  return Response.json(getBrandFacts(), {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=3600, must-revalidate",
    },
  });
}

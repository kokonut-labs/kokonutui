import { getPaletteData } from "@/lib/search-palette";

// The Cmd K palette's page list. It never reads the request, so it is
// prerendered at build like /api/search, and fetched once on first open.
export function GET() {
  return Response.json(getPaletteData());
}

import { getParts } from "@/components/landing/home/parts";
import { readComponentSource } from "@/lib/get-llm-text";
import type { PreviewPart } from "./preview";

/**
 * The packages a demo's registry entry installs, shown on its plate, and its
 * source for Copy code. The source is public, so it ships with the page
 * rather than being fetched on click.
 */
export async function plateFor(link: string): Promise<PreviewPart | undefined> {
  const part = getParts().find((p) => p.name === link);
  if (!part) {
    return;
  }
  const source = await readComponentSource(link).catch(() => undefined);
  return { dependencies: part.dependencies, source, url: part.url };
}

import { getAddedDates, getUpdatedDates, isRecent } from "@/lib/changelog";
import { component as registry } from "@/registry/registry-components";
import { getCategories } from "./get-categories";

/** One component, with everything the catalog shows about it. */
export interface Part {
  /** Catalog code, e.g. "BT-05": category prefix and position in it. */
  code: string;
  name: string;
  title: string;
  description?: string;
  /** What people search for, when the title and description don't say it. */
  term?: string;
  url: string;
  category: string;
  categorySlug: string;
  /** npm packages the registry installs alongside it. */
  dependencies: string[];
  /** shadcn/ui primitives it builds on. */
  registryDependencies: string[];
  /** Files the CLI writes into your project. */
  files: string[];
  /** The changelog release that added it (YYYY-MM-DD), when it has one. */
  added?: string;
  /** Added in a recent release, so lists mark it as new. */
  isNew: boolean;
  /** The recent release that reworked it (YYYY-MM-DD), when it isn't new. */
  updated?: string;
}

// Two letters per docs category, for the catalog's part codes.
const CODES: Record<string, string> = {
  ai: "AI",
  backgrounds: "BG",
  buttons: "BT",
  cards: "CD",
  feedback: "FB",
  inputs: "IN",
  landing: "LP",
  media: "MD",
  navigation: "NV",
  texts: "TX",
};

/** Every component in docs order, with its catalog code and registry facts. */
export function getParts(): Part[] {
  const categories = getCategories();
  const entries = new Map(registry.map((entry) => [entry.name, entry]));
  const addedDates = getAddedDates();
  const updatedDates = getUpdatedDates();

  const parts: Part[] = categories.flatMap((category) =>
    category.items.map((item, i) => {
      const entry = entries.get(item.name);
      const added = addedDates.get(item.name);
      const prefix =
        CODES[category.slug] ?? category.slug.slice(0, 2).toUpperCase();
      return {
        code: `${prefix}-${String(i + 1).padStart(2, "0")}`,
        name: item.name,
        title: item.title,
        description: item.description,
        term: item.term,
        url: item.url,
        category: category.title,
        categorySlug: category.slug,
        dependencies: entry?.dependencies ?? [],
        registryDependencies: entry?.registryDependencies ?? [],
        files:
          entry?.files?.map((file) =>
            typeof file === "string" ? file : file.path
          ) ?? [],
        added,
        isNew: added ? isRecent(added) : false,
        updated: updatedDates.get(item.name),
      };
    })
  );

  return parts;
}

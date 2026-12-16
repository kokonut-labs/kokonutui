/** Each word starts with a capital; the rest stays, so "AI" and "3D" hold. */
function titleCase(text: string) {
  return text
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * The name a component page goes by in search results: the term people
 * type, with the component's own name beside it when the two differ, so
 * "Throw Deck" answers "swipeable card stack".
 */
export function searchName(title: string, aka?: string[]) {
  const term = aka?.[0];
  if (!term) {
    return title;
  }
  const lowerTerm = term.toLowerCase();
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes(lowerTerm)) {
    return title;
  }
  if (lowerTerm.includes(lowerTitle)) {
    return titleCase(term);
  }
  return `${titleCase(term)} (${title})`;
}

// Search engines want 120 to 160 characters of description; Bing flags
// anything shorter. Short page descriptions get the longest of these that
// still fits, so the page itself keeps its one-line description.
const MIN_DESCRIPTION = 120;
const MAX_DESCRIPTION = 160;
const TAILS = {
  component: [
    "A free, open-source React component for Tailwind CSS. Install it with the shadcn CLI.",
    "Free and open-source, for React and Tailwind CSS.",
    "Free, open-source React component.",
  ],
  pro: [
    "A React and Tailwind CSS component, installed with the shadcn CLI.",
    "For React and Tailwind CSS.",
  ],
  page: [
    "Kokonut UI is a free, open-source React and Tailwind CSS component library.",
    "Free, open-source React and Tailwind CSS components.",
    "Free and open source.",
  ],
};

/** The meta description: the page's own, lengthened when search engines would call it too short. */
export function metaDescription(
  description: string | undefined,
  kind: keyof typeof TAILS
) {
  if (!description || description.length >= MIN_DESCRIPTION) {
    return description;
  }
  const tail = TAILS[kind].find(
    (text) => description.length + 1 + text.length <= MAX_DESCRIPTION
  );
  return tail ? `${description} ${tail}` : description;
}

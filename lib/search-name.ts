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

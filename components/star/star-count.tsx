import { getGithubStars } from "@/lib/github-stars";

const COMPACT = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * The repo's star count, short ("2.5K"). It is read through a cached call,
 * so it renders with the static page; it renders nothing when GitHub
 * doesn't answer.
 */
export async function StarCount({ className }: { className?: string }) {
  const stars = await getGithubStars();
  if (stars === null) {
    return null;
  }
  return (
    <span className={className}>
      {COMPACT.format(stars)}
      <span className="sr-only"> stars</span>
    </span>
  );
}

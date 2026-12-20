import { cacheLife, cacheTag } from "next/cache";

async function fetchGithubStars(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://api.github.com/repos/kokonut-labs/kokonutui"
    );
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { stargazers_count?: number };
    return typeof data.stargazers_count === "number"
      ? data.stargazers_count
      : null;
  } catch {
    return null;
  }
}

/**
 * The repo's star count, refreshed daily; null when GitHub doesn't answer.
 * A failed call is kept for minutes, not a day: long enough not to spend
 * GitHub's hourly limit on retries, short enough that the count comes back.
 */
export async function getGithubStars(): Promise<number | null> {
  "use cache";
  cacheTag("github-stars");
  const stars = await fetchGithubStars();
  if (stars === null) {
    cacheLife("minutes");
  } else {
    cacheLife("days");
  }
  return stars;
}

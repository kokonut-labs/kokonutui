import { cacheLife, cacheTag } from "next/cache";

/** Throws when GitHub doesn't answer, so a failed call is never the cached one. */
async function fetchGithubStars(): Promise<number> {
  "use cache";
  cacheLife("days");
  cacheTag("github-stars");

  const res = await fetch(
    "https://api.github.com/repos/kokonut-labs/kokonutui"
  );
  if (!res.ok) {
    throw new Error(`GitHub answered ${res.status}`);
  }
  const data = (await res.json()) as { stargazers_count?: number };
  if (typeof data.stargazers_count !== "number") {
    throw new Error("GitHub sent no star count");
  }
  return data.stargazers_count;
}

/** The repo's star count, refreshed daily; null when GitHub doesn't answer. */
export async function getGithubStars(): Promise<number | null> {
  try {
    return await fetchGithubStars();
  } catch {
    return null;
  }
}

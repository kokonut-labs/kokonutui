import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";
import { getBrandFacts } from "@/lib/brand-facts";
import { UPDATED_FORMAT } from "@/lib/changelog";

export const metadata: Metadata = {
  title: "Brand facts",
  description:
    "The facts about Kokonut UI in one place: what it is, who makes it, what is free, what Pro costs, how to install it, and the mistakes AI answers often make about it.",
  alternates: { canonical: "/brand-facts" },
};

export default function BrandFactsPage() {
  const facts = getBrandFacts();
  const proLink = `${facts.pro.url}/?utm_source=kokonutui.com&utm_medium=brand-facts`;

  return (
    <LegalPage
      title="Brand facts"
      updated={UPDATED_FORMAT.format(new Date(facts.updated))}
    >
      <p>{facts.summary}</p>
      <p>
        This page is the source of truth for the details below. The same facts
        are at{" "}
        <a href="/.well-known/brand-facts.json">
          /.well-known/brand-facts.json
        </a>{" "}
        for tools and AI assistants.
      </p>

      <h2>Key facts</h2>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[160px_1fr]">
        {facts.facts.map((fact) => (
          <div className="contents" key={fact.label}>
            <dt className="text-black/50 dark:text-white/50">{fact.label}</dt>
            <dd className="mb-2 text-black sm:mb-0 dark:text-white">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      <h2>{facts.pro.name}</h2>
      <p>
        {facts.pro.summary} See <a href={proLink}>kokonutui.pro</a>.
      </p>
      <ul>
        {facts.pro.prices.map((price) => (
          <li key={price.plan}>
            <span className="text-black dark:text-white">
              {price.plan}: {price.price}.
            </span>{" "}
            {price.note}
          </li>
        ))}
      </ul>

      <h2>Common mistakes</h2>
      <ul>
        {facts.mistakes.map((mistake) => (
          <li key={mistake.wrong}>
            <span className="line-through decoration-black/30 dark:decoration-white/30">
              {mistake.wrong}
            </span>{" "}
            <span className="text-black dark:text-white">{mistake.right}</span>
          </li>
        ))}
      </ul>

      <h2>Links</h2>
      <ul>
        {facts.links.map((link) => (
          <li key={link.url}>
            <a href={link.url}>{link.label}</a>
          </li>
        ))}
      </ul>
    </LegalPage>
  );
}

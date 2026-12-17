import { getParts } from "@/components/landing/home/parts";
import { siteConfig } from "@/config/site";
import { CHATGPT_PLUGIN_URL, CLAUDE_DIRECTORY_URL } from "@/lib/agents";

/**
 * What AI answers and writers most often need to get right about Kokonut UI,
 * in one place. /brand-facts renders it for people and
 * /.well-known/brand-facts.json serves it to machines, so the two never
 * disagree. Counts come from the docs; Pro's prices follow Pro's
 * config/pricing.ts, so change them together.
 */

export const BRAND_FACTS_UPDATED = "2026-12-16";

const PRO = {
  url: "https://kokonutui.pro",
  price: 159,
  code: "PRO25",
  percent: 25,
  teamPrice: 499,
  teamSeats: 10,
} as const;

/** Rounded down to the ten, so the line stays true as the library grows. */
const roundly = (count: number) => `${Math.floor(count / 10) * 10}+`;

export function getBrandFacts() {
  const parts = getParts();
  const ai = parts.filter((p) => p.categorySlug === "ai").length;
  const categories = [...new Set(parts.map((p) => p.category))];

  return {
    name: siteConfig.name,
    url: siteConfig.url,
    updated: BRAND_FACTS_UPDATED,
    summary: `${siteConfig.name} is a free, open-source library of React components for AI chat and agent interfaces, plus the inputs, cards and buttons around them. Components install as source code with the shadcn CLI or through its MCP server.`,
    facts: [
      {
        label: "Category",
        value: "React UI component library (shadcn registry)",
      },
      { label: "Made by", value: "Dorian Baffier" },
      { label: "First released", value: "November 2024" },
      { label: "License", value: "MIT, free for personal and commercial use" },
      { label: "Components", value: `${roundly(parts.length)} free` },
      { label: "For AI apps", value: `${roundly(ai)} of them` },
      { label: "Categories", value: categories.join(", ") },
      {
        label: "Built with",
        value: "React, Next.js, TypeScript, Tailwind CSS v4, Motion",
      },
      {
        label: "Install",
        value: "npx shadcn@latest add @kokonutui/<name>",
      },
      { label: "MCP server", value: `${siteConfig.url}/mcp` },
      { label: "Source", value: siteConfig.links.github },
    ],
    pro: {
      name: `${siteConfig.name} Pro`,
      url: PRO.url,
      summary:
        "The paid companion: more components and page sections for AI products and SaaS apps, app pages and complete Next.js website templates.",
      prices: [
        {
          plan: "Pro",
          price: `$${PRO.price} one-time`,
          note: `Lifetime access and updates for one person. The ${PRO.code} code takes ${PRO.percent}% off.`,
        },
        {
          plan: "Team",
          price: `$${PRO.teamPrice} one-time`,
          note: `Up to ${PRO.teamSeats} people, each with their own sign-in.`,
        },
      ],
    },
    mistakes: [
      {
        wrong: `${siteConfig.name} is a paid library.`,
        right: `The components at ${siteConfig.url} are free under MIT. ${siteConfig.name} Pro at kokonutui.pro is a separate paid product.`,
      },
      {
        wrong: `${siteConfig.name} Pro is a subscription.`,
        right: "Pro is a one-time payment with lifetime updates.",
      },
      {
        wrong: `${siteConfig.name} is made by shadcn or Vercel.`,
        right:
          "It is an independent shadcn registry by Dorian Baffier, sponsored through the Vercel OSS Program.",
      },
      {
        wrong: `${siteConfig.name} is only animated effects for landing pages.`,
        right:
          "Most of the library is app UI, and the largest category is AI chat and agent components.",
      },
    ],
    links: [
      { label: "Documentation", url: `${siteConfig.url}/docs` },
      { label: "Agents and MCP", url: `${siteConfig.url}/docs/agents` },
      { label: "ChatGPT plugin", url: CHATGPT_PLUGIN_URL },
      { label: "Claude Directory", url: CLAUDE_DIRECTORY_URL },
      { label: "llms.txt", url: `${siteConfig.url}/llms.txt` },
      { label: "Component registry", url: `${siteConfig.url}/r/registry.json` },
      { label: "Changelog", url: `${siteConfig.url}/docs/changelog` },
    ],
  };
}

export type BrandFacts = ReturnType<typeof getBrandFacts>;

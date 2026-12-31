// The Kokonut UI Pro templates, copied from `lib/data/templates.json` in the
// Pro repo. The docs show them on one page here, so the sidebar never sends
// anyone off-site; leaving is a button the reader chooses to press.

export interface ProTemplate {
  blurb: string;
  category: string;
  name: string;
  /** A still of the home page; templates without one show the video. */
  poster?: string;
  previewLink: string;
  price: number;
  slug: string;
  video: string;
}

export const PRO_TEMPLATES_PAGE = "/docs/templates";

export const PRO_TEMPLATE_LIST: ProTemplate[] = [
  {
    slug: "murmur",
    name: "Murmur",
    category: "AI apps",
    blurb:
      "An AI chat app that runs: streaming answers with thinking, documents that write themselves beside the chat, memory, history and share links, on the AI SDK.",
    price: 59,
    video: "https://cdn.kokonutui.pro/templates/murmur/murmur-demo-3.mp4",
    poster: "/landing/pro-murmur-3.webp",
    previewLink: "https://murmur-template.vercel.app/",
  },
  {
    slug: "fleet",
    name: "Fleet",
    category: "AI agents",
    blurb:
      "A launch site for an AI agent product: a browser where agents split one request, work their own tabs and come back with a plan to approve.",
    price: 59,
    video: "https://cdn.kokonutui.pro/templates/fleet/fleet-demo-2.mp4",
    poster: "/landing/pro-fleet-2.webp",
    previewLink: "https://fleet-template-omega.vercel.app/",
  },
  {
    slug: "marlow",
    name: "Marlow",
    category: "Portfolio",
    blurb:
      "A portfolio for product designers and design engineers, with case studies and a lab of interactions.",
    price: 59,
    video: "https://cdn.kokonutui.pro/templates/marlow/marlow-demo.mp4",
    poster: "/landing/pro-marlow-3.webp",
    previewLink: "https://marlow-template.vercel.app/",
  },
  {
    slug: "agenta",
    name: "Agenta",
    category: "Startups",
    blurb: "Futuristic, with a modern design rich in small details.",
    price: 59,
    video: "https://cdn.kokonutui.pro/templates/agenta/agenta-demo.mp4",
    poster: "/landing/pro-agenta-2.webp",
    previewLink: "https://template-agenta.vercel.app/",
  },
  {
    slug: "lume",
    name: "Lume",
    category: "Startups",
    blurb: "Clean and minimal, for startups building AI, agents and SaaS.",
    price: 59,
    video: "https://cdn.kokonutui.pro/templates/lume/lume-demo.mp4",
    poster: "/landing/pro-lume-2.webp",
    previewLink: "https://template-lume.vercel.app/",
  },
  {
    slug: "sonae",
    name: "Sonae",
    category: "AI agents",
    blurb: "Clean and modern, for AI agents.",
    price: 59,
    video: "https://cdn.kokonutui.pro/sonae-demo.mp4",
    poster: "/landing/pro-sonae-2.webp",
    previewLink: "https://template-sonae.vercel.app/",
  },
  {
    slug: "futur",
    name: "Futur",
    category: "Commerce",
    blurb: "A modern template for selling physical products.",
    price: 49,
    video: "https://cdn.kokonutui.pro/templates/futur/futur-demo.mp4",
    poster: "/landing/pro-futur-2.webp",
    previewLink: "https://futur-template.vercel.app/",
  },
];

/** The Pro homepage, tagged with the template that sent the visitor. */
export const proTemplateUrl = (slug: string, medium = "docs-templates") =>
  `https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=${medium}&utm_content=${slug}`;

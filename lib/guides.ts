/**
 * Guides and comparisons that answer a search rather than document a
 * component. They stay out of the docs sidebar and are linked from the
 * footer instead, so search engines and AI crawlers still reach them.
 */
export const GUIDES = [
  { label: "Build an AI chat UI", href: "/docs/ai-chat-ui" },
  { label: "Use with shadcn chat", href: "/docs/shadcn-chat" },
  { label: "Use with the AI SDK", href: "/docs/ai-sdk" },
  {
    label: "Best AI chat UI libraries",
    href: "/docs/best-ai-chat-ui-libraries",
  },
  { label: "shadcn/ui alternatives", href: "/docs/shadcn-ui-alternatives" },
  { label: "Kokonut vs AI Elements", href: "/docs/kokonut-ui-vs-ai-elements" },
  {
    label: "Kokonut vs Aceternity UI",
    href: "/docs/kokonut-ui-vs-aceternity-ui",
  },
  { label: "Kokonut vs React Bits", href: "/docs/kokonut-ui-vs-react-bits" },
  { label: "Brand facts", href: "/brand-facts" },
] as const;

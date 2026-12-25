/**
 * Guides and comparisons that answer a search rather than document a
 * component. The guides stay out of the docs sidebar and the comparisons
 * live at /compare, so the footer links them all for search engines and AI
 * crawlers.
 */
export const GUIDES = [
  { label: "Build an AI chat UI", href: "/docs/ai-chat-ui" },
  { label: "Use with shadcn chat", href: "/docs/shadcn-chat" },
  { label: "Use with the AI SDK", href: "/docs/ai-sdk" },
  {
    label: "Best AI chat UI libraries",
    href: "/compare/best-ai-chat-ui-libraries",
  },
  {
    label: "Best animated libraries",
    href: "/compare/best-animated-react-component-libraries",
  },
  {
    label: "Best shadcn registries",
    href: "/compare/best-shadcn-registries",
  },
  { label: "Magic UI alternatives", href: "/compare/magic-ui-alternatives" },
  {
    label: "Aceternity UI alternatives",
    href: "/compare/aceternity-ui-alternatives",
  },
  { label: "shadcn/ui alternatives", href: "/compare/shadcn-ui-alternatives" },
  {
    label: "Kokonut vs AI Elements",
    href: "/compare/kokonut-ui-vs-ai-elements",
  },
  {
    label: "Kokonut vs Aceternity UI",
    href: "/compare/kokonut-ui-vs-aceternity-ui",
  },
  { label: "Kokonut vs React Bits", href: "/compare/kokonut-ui-vs-react-bits" },
  { label: "Kokonut vs Magic UI", href: "/compare/kokonut-ui-vs-magic-ui" },
  { label: "All comparisons", href: "/compare" },
  { label: "Brand facts", href: "/brand-facts" },
] as const;

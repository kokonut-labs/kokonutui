import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { RootProvider } from "fumadocs-ui/provider/next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import { CopyToast } from "@/components/copy-toast";
import LazySearchDialog, {
  SearchIntent,
} from "@/components/search-dialog-lazy";
import { StarCount } from "@/components/star/star-count";
import { StarLab } from "@/components/star/star-lab";
import { TrackClicks } from "@/components/track-clicks";
import { META_THEME_COLORS, siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});

// Codes, labels and commands are set in a monospace face, on the homepage
// and the docs alike.
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-home-mono",
});

export const metadata: Metadata = {
  title: `${siteConfig.name}: Open-Source AI Components for React`,
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  keywords: [
    "AI components",
    "AI chat UI",
    "AI agent UI",
    "generative UI",
    "React components",
    "Tailwind CSS components",
    "shadcn registry",
    "shadcn MCP",
    "Next.js",
    "Motion",
  ],
  robots: "index, follow",
  alternates: {
    canonical: siteConfig.url,
  },
  authors: [{ name: "Dorian Baffier", url: "https://x.com/dorianbaffier" }],
  creator: "Dorian Baffier",
  openGraph: {
    title: `${siteConfig.name}: AI components that feel right`,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@dorianbaffier",
    title: `${siteConfig.name}: AI components that feel right`,
    description: siteConfig.description,
  },
};

const structuredData = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteConfig.url}/#website`,
      name: siteConfig.name,
      url: siteConfig.url,
      description: siteConfig.description,
      publisher: { "@id": `${siteConfig.url}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      name: siteConfig.name,
      url: siteConfig.url,
      logo: `${siteConfig.url}/icon.png`,
      sameAs: [siteConfig.links.twitter, siteConfig.links.github],
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${siteConfig.url}/#library`,
      name: siteConfig.name,
      description: siteConfig.description,
      url: siteConfig.url,
      codeRepository: siteConfig.links.github,
      programmingLanguage: ["TypeScript", "React"],
      runtimePlatform: "React",
      license: "https://opensource.org/licenses/MIT",
      isAccessibleForFree: true,
      publisher: { "@id": `${siteConfig.url}/#organization` },
    },
  ],
});

export const viewport: Viewport = {
  themeColor: [
    {
      media: "(prefers-color-scheme: light)",
      color: META_THEME_COLORS.light,
    },
    {
      media: "(prefers-color-scheme: dark)",
      color: META_THEME_COLORS.dark,
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          geist.variable,
          geistMono.variable,
          geist.className,
          "antialiased"
        )}
      >
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static schema.org JSON-LD built from siteConfig
          dangerouslySetInnerHTML={{ __html: structuredData }}
          type="application/ld+json"
        />
        <RootProvider
          search={{ SearchDialog: LazySearchDialog, preload: false }}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            disableTransitionOnChange
            enableSystem
          >
            {children}
          </ThemeProvider>
        </RootProvider>
        <SearchIntent />
        {/* PROTOTYPE (star ask B): the count for the toast's ask. */}
        <CopyToast
          stars={
            <Suspense fallback={null}>
              <StarCount />
            </Suspense>
          }
        />
        {/* PROTOTYPE: the switch between the star ask options. */}
        <StarLab />
        <Analytics />
        <TrackClicks />
        <SpeedInsights />
      </body>
    </html>
  );
}

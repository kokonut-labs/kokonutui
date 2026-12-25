import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What kokonutui.com and the Kokonut UI MCP server collect, why, and for how long. No accounts, no cookies, nothing sold.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="5 December 2026">
      <p>
        This policy covers kokonutui.com, its docs, the component registry and
        the Kokonut UI MCP server at <code>https://kokonutui.com/mcp</code>.
        Kokonut UI is free and run by Dorian Baffier. Kokonut UI Pro, at
        kokonutui.pro, has{" "}
        <a href="https://kokonutui.pro/privacy-policy?utm_source=kokonutui.com&utm_medium=privacy">
          its own policy
        </a>
        .
      </p>

      <h2>The short version</h2>
      <ul>
        <li>There are no accounts, and nothing asks for your name or email.</li>
        <li>The site and the MCP server set no cookies.</li>
        <li>We don&apos;t sell or share personal data, and we run no ads.</li>
      </ul>

      <h2>The website</h2>
      <p>
        The site uses Vercel Web Analytics and Speed Insights to count page
        views and measure load times. They work without cookies and report
        aggregated numbers, such as which pages are visited and from which
        country. We also count clicks on a few buttons (copying a command,
        opening GitHub or Pro), without the text you copied.
      </p>

      <h2>The MCP server</h2>
      <p>
        The MCP server answers two read-only tools: a component search and a
        component lookup. To answer, it reads what your AI client sends: the
        search words or component name, and the client&apos;s name and version.
        It needs no sign-in and never asks for files, chat history or other data
        from your client.
      </p>
      <p>
        We don&apos;t store the questions you ask. When a request fails, the
        server logs the error so we can fix it. We may count how often each tool
        is called and by which client, without the search text.
      </p>

      <h2>Hosting and logs</h2>
      <p>
        The site and server run on Vercel. Like any web host, Vercel keeps
        request logs (IP address, user agent, URL, time) for a short period to
        run and secure the service. See{" "}
        <a href="https://vercel.com/legal/privacy-policy">
          Vercel&apos;s privacy policy
        </a>
        .
      </p>

      <h2>Your choices</h2>
      <p>
        You can use the site with an ad or tracker blocker, and you can stop
        using the MCP server by removing it from your client. To ask about or
        delete any data tied to you, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, the date above changes with it. See also the{" "}
        <Link href="/terms">Terms of Use</Link>.
      </p>
    </LegalPage>
  );
}

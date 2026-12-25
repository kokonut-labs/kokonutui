import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "The terms for using kokonutui.com, the Kokonut UI components and the Kokonut UI MCP server.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="5 December 2026">
      <p>
        These terms cover kokonutui.com, the component registry and the Kokonut
        UI MCP server at <code>https://kokonutui.com/mcp</code>. Kokonut UI Pro
        has{" "}
        <a href="https://kokonutui.pro/tos?utm_source=kokonutui.com&utm_medium=terms">
          its own terms
        </a>
        .
      </p>

      <h2>The components</h2>
      <p>
        The components are free and open source under the{" "}
        <a href="https://github.com/kokonut-labs/kokonutui/blob/main/LICENSE">
          MIT License
        </a>
        . Once installed, they are your code, in personal and commercial
        projects alike.
      </p>

      <h2>The site and the MCP server</h2>
      <p>
        Both are free to use, by people and by AI agents, with no account.
        Please use them at a reasonable rate: don&apos;t flood the server with
        automated requests or try to disrupt it. We may limit traffic that does.
      </p>

      <h2>No warranty</h2>
      <p>
        Everything here is provided as is, without warranty of any kind. We work
        to keep it accurate and online but can&apos;t promise it always will be,
        and we may change or retire any part of it. To the extent the law
        allows, we aren&apos;t liable for losses from using it.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or problems: open an issue on{" "}
        <a href="https://github.com/kokonut-labs/kokonutui/issues">GitHub</a> or
        email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. How we
        handle data is in the <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </LegalPage>
  );
}

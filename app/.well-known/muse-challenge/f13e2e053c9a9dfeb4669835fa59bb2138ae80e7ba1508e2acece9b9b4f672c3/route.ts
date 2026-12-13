/**
 * Domain check for Meta Muse's connector directory. Muse fetches this URL and
 * expects the line below as plain text, with a 200 and no redirect. A route
 * rather than a file in public/ so the Content-Type is text/plain, not the
 * octet-stream an extensionless static file would get.
 */
export function GET() {
  return new Response(
    "muse-challenge=f13e2e053c9a9dfeb4669835fa59bb2138ae80e7ba1508e2acece9b9b4f672c3",
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    }
  );
}

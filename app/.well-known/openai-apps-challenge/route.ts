/**
 * Domain check for the ChatGPT plugin directory. OpenAI gives the token when
 * a submission starts; it goes in OPENAI_APPS_CHALLENGE on Vercel and this
 * returns it as plain text, nothing else.
 */
export function GET() {
  const token = process.env.OPENAI_APPS_CHALLENGE?.trim();
  return token
    ? new Response(token, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    : new Response("Not found", { status: 404 });
}

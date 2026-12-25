const LABEL_LENGTH = 60;

/** Names a code region after its first line. */
export function codeLabel(code: string) {
  const first = code.trim().split("\n", 1)[0].trim();
  if (!first) {
    return "Code";
  }
  return first.length > LABEL_LENGTH
    ? `Code: ${first.slice(0, LABEL_LENGTH)}…`
    : `Code: ${first}`;
}

/**
 * Splits a title like `Zaručnički prsten 'Obećanje'` into the plain prefix
 * and the quoted part (rendered in italic, quotes stripped).
 * Falls back to `{ prefix: title, italic: null }` when no quotes are found.
 */
export function splitTitle(title: string): {
  prefix: string;
  italic: string | null;
} {
  const match = title.match(/^(.*?)['"‘’“”]([^'"‘’“”]+)['"‘’“”]\s*$/);
  if (!match) {
    return { prefix: title, italic: null };
  }
  const [, prefix, italic] = match;
  return { prefix: prefix.trim(), italic: italic.trim() };
}

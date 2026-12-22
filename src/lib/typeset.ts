const NBSP = '\u00a0';

/** Croatian quotes, a real ellipsis, and no line that ends in a one-letter word or splits a date. */
export function typeset(s: string) {
  return s
    .replace(/"([^"]+)"/g, '„$1“')
    .replace(/\.{3}/g, '…')
    .replace(/(?<=\d\.) (?=\d|godin)/g, NBSP)
    .replace(/(?<=(?:^|[\s„])[aiouskAIOUSK]) (?=\S)/g, NBSP);
}

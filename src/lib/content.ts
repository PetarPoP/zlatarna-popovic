// Reads the site's content from EmDash, in the shape of `defaults` in src/zlatarna/content.js.
import { getEmDashCollection } from 'emdash';
import { asset, defaults } from '../zlatarna/content.js';
import { typeset } from './typeset';

type Data = Record<string, unknown>;
type Row = { id: string; data: Data };
type Hours = ([number, number] | null)[];
export type Content = Omit<typeof defaults, 'hours'> & { hours: Hours };

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** An uploaded picture, or else the one from the design that the entry names. */
function picture(d: Data) {
  const key = (d.image as { meta?: { storageKey?: string } } | null)?.meta?.storageKey;
  if (key) return `/_emdash/api/media/file/${key}`;
  const file = text(d.design_image);
  return /^[\w-]+\.(webp|png)$/.test(file) ? asset(file) : '';
}

async function all(name: string) {
  const { entries, error, cacheHint } = await getEmDashCollection(name, { limit: 500 });
  if (error) throw error;
  return { rows: entries as unknown as Row[], tags: cacheHint.tags ?? [] };
}

const place = (d: Data) => (typeof d.order === 'number' ? d.order : Number.MAX_SAFE_INTEGER);
const inOrder = (rows: Row[]) => [...rows].sort((a, b) => place(a.data) - place(b.data));

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** "9-18" as [9, 18]. An empty field means closed. */
function toHours(v: unknown): Hours[number] {
  const [open, close] = (/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/.exec(text(v)) ?? []).slice(1).map(Number);
  return open < close && close <= 24 ? [open, close] : null;
}

const toPiece = ({ id, data: d }: Row) => ({
  id,
  name: typeset(text(d.title)),
  note: typeset(text(d.note)),
  category: text(d.category) || 'Ostalo',
  featured: Boolean(d.featured),
  src: picture(d),
});

const toExample = ({ data: d }: Row) => ({ label: text(d.title), src: picture(d) });

/** The page's texts: what the CMS says, or the design's own text for a field left empty. */
function toTexts(d: Data) {
  const say = (field: string, original: string) => typeset(text(d[field]) || original);
  const { story, textEngraving, photoEngraving, stones, watch, booking } = defaults;
  const ideas = text(d.engraving_ideas).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  return {
    story: story.map((step, i) => ({ ...step, title: say(`story${i + 1}_title`, step.title), text: say(`story${i + 1}_text`, step.text) })),
    textEngraving: {
      title: say('engraving_title', textEngraving.title),
      text: say('engraving_text', textEngraving.text),
      start: text(d.engraving_start) || textEngraving.start,
      ideas: ideas.length ? ideas : textEngraving.ideas,
    },
    photoEngraving: { title: say('photo_title', photoEngraving.title), text: say('photo_text', photoEngraving.text) },
    piecesTitle: say('pieces_title', defaults.piecesTitle),
    stonesTitle: say('stones_title', defaults.stonesTitle),
    stones: stones.map((stone) => ({ ...stone, text: say(`stone_${stone.id}`, stone.text) })),
    watch: { titles: watch.titles.map((title, i) => say(`watch_title${i + 1}`, title)), text: say('watch_text', watch.text) },
    booking: { title: say('booking_title', booking.title), text: say('booking_text', booking.text) },
  };
}

const toShop = (d: Data) => ({
  address: text(d.address) || defaults.shop.address,
  phone: text(d.phone) || defaults.shop.phone,
  email: text(d.email),
});

/**
 * All published content and the cache tags EmDash clears when it changes.
 * `ready` is false until the CMS is set up; the page then shows the design's own content.
 */
export async function loadContent(): Promise<{ content: Content; tags: string[]; ready: boolean }> {
  const found = await Promise.all(['shop', 'texts', 'pieces', 'examples'].map(all)).catch((reason: unknown) => {
    // Before the setup wizard has run there are no collections to read.
    console.warn('CMS content is not available:', reason);
    return null;
  });
  const [shops, pages, pieces, pictures] = found?.map((c) => c.rows) ?? [];
  if (!found || !shops[0]) {
    const { photoEngraving, ...texts } = toTexts({});
    const content = { ...defaults, ...texts, photoEngraving: { ...defaults.photoEngraving, ...photoEngraving } };
    return { content: content as Content, tags: [], ready: false };
  }
  const shop = shops[0].data;
  const { photoEngraving, ...texts } = toTexts(pages[0]?.data ?? {});
  const examples = inOrder(pictures).map(toExample).filter((e) => e.src);
  return {
    tags: [...new Set(found.flatMap((c) => c.tags))],
    ready: true,
    content: {
      ...texts,
      shop: toShop(shop),
      hours: DAYS.map((day) => toHours(shop[day])),
      pieces: inOrder(pieces).map(toPiece).filter((p) => p.src),
      photoEngraving: { ...photoEngraving, examples: examples.length ? examples : defaults.photoEngraving.examples },
    },
  };
}

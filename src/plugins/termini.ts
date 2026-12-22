// "Termini" in the CMS: booking requests from the site. Registered in astro.config.mjs.
import type { Block, BlockInteraction, BlockResponse } from '@emdash-cms/blocks';
import { definePlugin } from 'emdash';
import { getDb, type Booking } from '../lib/bookings';

const STATUSES = ['novi', 'potvrđen', 'obavljen', 'otkazan'];
const SHOWN = 100;

type Row = Booking & { id: number; created_at: string; status: string };

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('hr-HR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });
/** "2026-12-28 09:05:00" (UTC from D1) in Livno time. */
const when = (utc: string) => new Date(`${utc.replace(' ', 'T')}Z`).toLocaleString('hr-HR', { timeZone: 'Europe/Sarajevo', dateStyle: 'short', timeStyle: 'short' });

const bookingBlock = (b: Row): Block => ({
  type: 'accordion',
  label: `${b.status.toUpperCase()} · ${day(b.date)} u ${b.time} · ${b.name}`,
  default_open: b.status === 'novi',
  blocks: [
    {
      type: 'fields',
      fields: [
        { label: 'Telefon', value: b.phone },
        { label: 'E-mail', value: b.email || '-' },
        { label: 'Zbog čega', value: b.service },
        { label: 'Napomena', value: b.note || '-' },
        { label: 'Poslano', value: when(b.created_at) },
      ],
    },
    {
      type: 'actions',
      elements: [
        ...STATUSES.filter((s) => s !== b.status).map((s) => ({ type: 'button' as const, label: `Označi: ${s}`, action_id: `status:${s}`, value: b.id, style: 'secondary' as const })),
        {
          type: 'button',
          label: 'Obriši upit',
          action_id: 'delete',
          value: b.id,
          style: 'danger',
          confirm: { title: 'Obrisati ovaj upit?', text: 'Ime, telefon, e-mail i napomena brišu se zauvijek.', confirm: 'Obriši upit', deny: 'Odustani', style: 'danger' },
        },
      ],
    },
  ],
});

async function page(): Promise<BlockResponse> {
  const db = await getDb();
  const { results } = await db.prepare(`SELECT * FROM bookings ORDER BY status = 'novi' DESC, id DESC LIMIT ?`).bind(SHOWN).all<Row>();
  return {
    blocks: [
      { type: 'header', text: 'Termini' },
      { type: 'context', text: results.length ? `Zadnjih ${SHOWN} upita, novi su na vrhu. Termin vrijedi tek kad ga potvrdite telefonom.` : 'Još nema upita.' },
      ...results.map(bookingBlock),
    ],
  };
}

async function act(action: string, id: number) {
  const db = await getDb();
  if (action === 'delete') {
    await db.prepare('DELETE FROM bookings WHERE id = ?').bind(id).run();
    return 'Upit je obrisan.';
  }
  const status = action.replace(/^status:/, '');
  if (!STATUSES.includes(status)) return undefined;
  await db.prepare('UPDATE bookings SET status = ? WHERE id = ?').bind(status, id).run();
  return `Termin je označen: ${status}.`;
}

async function bookingsPage(input: BlockInteraction): Promise<BlockResponse> {
  if (input.type !== 'block_action') return page();
  const message = Number.isInteger(input.value) ? await act(input.action_id, input.value as number) : undefined;
  return { ...(await page()), toast: message ? { type: 'success', message } : { type: 'error', message: 'Promjena nije spremljena. Osvježite stranicu.' } };
}

export function createPlugin() {
  return definePlugin({
    id: 'termini',
    version: '1.0.0',
    routes: {
      admin: {
        permission: 'content:edit_any',
        handler: (ctx) => bookingsPage(ctx.input as BlockInteraction),
      },
    },
    admin: { pages: [{ path: '/termini', label: 'Termini', icon: 'calendar' }] },
  });
}

import type { APIRoute } from 'astro';
import { waitUntil } from 'cloudflare:workers';
import { mailBooking } from '../../lib/booking-mail';
import { findProblem, getDb, isTooMany, readBooking, saveBooking } from '../../lib/bookings';
import { loadContent } from '../../lib/content';

const answer = (status: number, message?: string) => Response.json({ ok: status === 200, message }, { status, headers: { 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Other sites can't send this type without the browser asking first, and that request is refused.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return answer(415);
  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!data || typeof data !== 'object') return answer(400);
  // Only robots fill in the hidden field. They get the usual answer.
  if (data.website) return answer(200);

  const booking = readBooking(data);
  const { content } = await loadContent();
  const problem = findProblem(booking, content.hours);
  if (problem) return answer(422, problem);

  try {
    const db = await getDb();
    if (await isTooMany(db, clientAddress)) return answer(429, 'Poslali ste više upita zaredom. Probajte ponovno za sat vremena.');
    await saveBooking(db, booking);
    // The request is saved, so the visitor needn't wait for the mail or hear that it failed.
    waitUntil(mailBooking(booking).catch((reason: unknown) => console.error('Booking mail not sent:', reason)));
    return answer(200);
  } catch (reason) {
    console.error('Booking not saved:', reason);
    return answer(500);
  }
};

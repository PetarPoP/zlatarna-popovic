// Tells the shop about a new booking request. Both addresses must match the MAIL binding in cloudflare.config.ts.
import { env } from 'cloudflare:workers';
import { NAME } from '../zlatarna/content.js';
import type { Booking } from './bookings';

const TO = 'info@zlatarnapopovic.com';
const FROM = 'termini@zlatarnapopovic.com';

/** "2026-12-28" as "28. 12. 2026." */
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('hr-HR', { timeZone: 'UTC' });

/** Answering the mail writes to the visitor. */
export function mailBooking(b: Booking) {
  // A line break isn't allowed in a mail's headers.
  const name = b.name.replace(/\s+/g, ' ');
  return (env as { MAIL: SendEmail }).MAIL.send({
    to: TO,
    from: { email: FROM, name: NAME },
    replyTo: { email: b.email, name },
    subject: `Upit za termin: ${name}, ${day(b.date)} u ${b.time}`,
    text: [
      `Ime: ${name}`,
      `Telefon: ${b.phone}`,
      `E-mail: ${b.email}`,
      `Zbog čega: ${b.service}`,
      `Termin: ${day(b.date)} u ${b.time}`,
      '',
      b.note,
      '',
      'Termin vrijedi tek kad ga potvrdite.',
    ].join('\n'),
  });
}

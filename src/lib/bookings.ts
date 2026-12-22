// Booking requests. They share the D1 database with EmDash but are not CMS content, so no public API returns them.
import { env } from 'cloudflare:workers';
import { TIME_ZONE, isEmail, services } from '../zlatarna/content.js';
import { timesOn } from '../zlatarna/hours.js';
import type { Content } from './content';

const TABLES = [
  `CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL DEFAULT (datetime('now')), status TEXT NOT NULL DEFAULT 'novi', service TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS booking_attempts (visitor TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE INDEX IF NOT EXISTS booking_attempts_visitor ON booking_attempts (visitor, created_at)`,
];

let tables: Promise<unknown> | undefined;

/** The D1 database, with the tables created if this is the first call. */
export async function getDb() {
  const db = env.DB as D1Database;
  tables ??= db.batch(TABLES.map((sql) => db.prepare(sql))).catch((reason: unknown) => {
    // Don't remember a failure: the next request tries again.
    tables = undefined;
    throw reason;
  });
  await tables;
  return db;
}

export interface Booking {
  service: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  note: string;
}

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function readBooking(d: Record<string, unknown>): Booking {
  return {
    service: clip(d.service, 60),
    date: clip(d.date, 10),
    time: clip(d.time, 5),
    name: clip(d.name, 80),
    phone: clip(d.phone, 40),
    email: clip(d.email, 120),
    note: clip(d.note, 500),
  };
}

const YEAR = 366 * 24 * 60 * 60 * 1000;

/** The weekday of a real calendar day after today (by the clock in Livno) and within a year, or -1. */
function bookableWeekday(date: string, now: Date) {
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return -1;
  const today = now.toLocaleDateString('sv-SE', { timeZone: TIME_ZONE });
  return date > today && day.getTime() < now.getTime() + YEAR ? day.getUTCDay() : -1;
}

/** What is wrong with a booking, in words for the visitor, or undefined when it is fine. */
export function findProblem(b: Booking, hours: Content['hours'], now = new Date()) {
  if (!Object.values(services).includes(b.service)) return 'Odaberite zbog čega dolazite.';
  const weekday = bookableWeekday(b.date, now);
  if (weekday < 0 || !timesOn(hours[weekday]).includes(b.time)) return 'Taj termin nije moguće odabrati. Odaberite drugi dan ili sat.';
  if (!b.name || b.phone.replace(/\D/g, '').length < 6) return 'Upišite ime i broj telefona.';
  if (!isEmail(b.email) || !b.note) return 'Upišite e-mail adresu i napomenu.';
  return undefined;
}

const PER_HOUR = 5;

/** Counts the visitor's tries. The address is kept only as a hash that changes daily, and for one day at most. */
export async function isTooMany(db: D1Database, ip: string) {
  const secret = (env as { SETUP_KEY?: string }).SETUP_KEY ?? '';
  const text = `${secret}|${new Date().toISOString().slice(0, 10)}|${ip}`;
  const visitor = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const tries = await db.prepare(`SELECT count(*) AS n FROM booking_attempts WHERE visitor = ? AND created_at > datetime('now', '-1 hour')`).bind(visitor).first<number>('n');
  // A refused try is not written down: it would prolong the wait and use up the database's daily writes.
  if ((tries ?? 0) >= PER_HOUR) return true;
  await db.batch([
    db.prepare(`DELETE FROM booking_attempts WHERE created_at < datetime('now', '-1 day')`),
    db.prepare('INSERT INTO booking_attempts (visitor) VALUES (?)').bind(visitor),
  ]);
  return false;
}

export const saveBooking = (db: D1Database, b: Booking) =>
  db.prepare('INSERT INTO bookings (service, date, time, name, phone, email, note) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(b.service, b.date, b.time, b.name, b.phone, b.email, b.note).run();

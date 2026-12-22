import { useEffect, useRef, useState } from 'react';
import AnimatedText from './AnimatedText.jsx';
import { services } from './content.js';
import { useContent } from './content-context.js';
import { hoursText, timesOn } from './hours.js';
import { sendBooking } from './send-booking.js';

const MONTHS = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];
const DAYS = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const SHORT_DAYS = ['po', 'ut', 'sr', 'če', 'pe', 'su', 'ne'];
const MONTHS_AHEAD = 11; // the server takes bookings up to a year ahead

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const longDate = (d) => `${DAYS[d.getDay()]}, ${d.getDate()}.\u00a0${d.getMonth() + 1}.\u00a0${d.getFullYear()}.`;
const phoneLink = (phone) => `tel:${phone.replaceAll(' ', '')}`;

const Arrow = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={d} /></svg>
);

function Calendar({ value, onChange }) {
  const { hours } = useContent();
  const [today, setToday] = useState(null); // known only in the browser
  const [ahead, setAhead] = useState(0); // months from now
  useEffect(() => setToday(new Date(new Date().setHours(0, 0, 0, 0))), []);
  if (!today) return <div className="calendar" />;

  const first = new Date(today.getFullYear(), today.getMonth() + ahead, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1));

  return (
    <div className="calendar">
      <div className="month">
        <button type="button" aria-label="Prethodni mjesec" disabled={ahead === 0} onClick={() => setAhead(ahead - 1)}><Arrow d="M12.5 4 6.5 10l6 6" /></button>
        <p aria-live="polite">{MONTHS[first.getMonth()]} {first.getFullYear()}.</p>
        <button type="button" aria-label="Sljedeći mjesec" disabled={ahead === MONTHS_AHEAD} onClick={() => setAhead(ahead + 1)}><Arrow d="m7.5 4 6 6-6 6" /></button>
      </div>
      <div className="weekdays" aria-hidden="true">{SHORT_DAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="days">
        {days.map((day, i) => (
          <button
            key={isoDate(day)}
            type="button"
            style={i === 0 ? { gridColumnStart: ((day.getDay() + 6) % 7) + 1 } : undefined}
            disabled={day <= today || !hours[day.getDay()]}
            aria-label={`${day.getDate()}. ${MONTHS[day.getMonth()]}, ${DAYS[day.getDay()]}`}
            aria-pressed={value !== null && isoDate(day) === isoDate(value)}
            onClick={() => onChange(day)}
          >
            {day.getDate()}
          </button>
        ))}
      </div>
    </div>
  );
}

function Times({ day, value, onChange }) {
  const { hours } = useContent();
  if (!day) return <p className="soft">Prvo odaberite dan.</p>;
  return (
    <div className="choices">
      {timesOn(hours[day.getDay()]).map((time) => (
        <button key={time} type="button" aria-pressed={time === value} onClick={() => onChange(time)}>{time}</button>
      ))}
    </div>
  );
}

/** A text field with its error right below it. */
function Field({ label, name, error, className, ...input }) {
  return (
    <div className={className}>
      <label>
        {label}
        <input className="field" name={name} aria-invalid={error ? true : undefined} aria-describedby={`${name}-error`} {...input} />
      </label>
      <p className="error" id={`${name}-error`} role="alert">{error}</p>
    </div>
  );
}

// What to say about each thing that is still missing, in the order of the form
const CHECKS = [
  ['service', (b) => b.service, 'Odaberite zbog čega dolazite.'],
  ['date', (b) => b.date, 'Odaberite dan.'],
  ['time', (b) => b.time, 'Odaberite sat.'],
  ['name', (b) => b.name, 'Upišite ime, da znamo koga očekujemo.'],
  ['phone', (b) => b.phone.replace(/\D/g, '').length >= 6, 'Upišite broj telefona na koji vam možemo potvrditi termin.'],
];
const findErrors = (booking) => Object.fromEntries(CHECKS.filter(([, isGood]) => !isGood(booking)).map(([field, , message]) => [field, message]));

function Contact() {
  const { shop, hours } = useContent();
  return (
    <dl>
      <div><dt>Salon</dt><dd>{shop.address}</dd></div>
      <div><dt>Radno vrijeme</dt>{hoursText(hours).map((line) => <dd key={line}>{line}</dd>)}</div>
      <div>
        <dt>Kontakt</dt>
        <dd><a className="link" href={phoneLink(shop.phone)}>{shop.phone}</a></dd>
        {shop.email && <dd><a className="link" href={`mailto:${shop.email}`}>{shop.email}</a></dd>}
      </div>
    </dl>
  );
}

function BookingForm({ request, onDone }) {
  const { shop } = useContent();
  const [service, setService] = useState('');
  const [day, setDay] = useState(null);
  const [time, setTime] = useState('');
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(null);
  const [sending, setSending] = useState(false);
  const form = useRef(null);
  const note = useRef(null);

  useEffect(() => {
    if (!request) return;
    if (request.service) setService(request.service);
    note.current.value = request.note;
  }, [request]);

  const clear = (field) => setErrors(({ [field]: _, ...rest }) => rest);
  const summary = [service, day && longDate(day), time && `u ${time}`].filter(Boolean).join(', ');

  const submit = async (event) => {
    event.preventDefault();
    if (sending) return;
    const typed = Object.fromEntries([...new FormData(form.current)].map(([key, value]) => [key, value.trim()]));
    const booking = { service, date: day ? isoDate(day) : '', time, ...typed };
    const found = findErrors(booking);
    setErrors(found);
    setFailure(null);
    const [firstWrong] = Object.keys(found);
    if (firstWrong) {
      form.current.querySelector(`[data-field=${firstWrong}] button:not(:disabled), input[name=${firstWrong}]`)?.focus();
      return;
    }
    setSending(true);
    try {
      await sendBooking(booking);
      onDone(`Hvala, ${booking.name}. Vaš upit: ${summary}. Javit ćemo se na ${booking.phone} s potvrdom.`);
    } catch (reason) {
      console.error(reason);
      setSending(false);
      setFailure(<>{reason.userMessage ?? 'Upit nije poslan.'} Možete nas i nazvati na <a href={phoneLink(shop.phone)}>{shop.phone}</a>.</>);
    }
  };

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <fieldset data-field="service">
        <legend>Zbog čega dolazite?</legend>
        <div className="choices services">
          {Object.values(services).map((s) => (
            <button key={s} type="button" aria-pressed={s === service} onClick={() => { setService(s); clear('service'); }}>{s}</button>
          ))}
        </div>
        <p className="error" role="alert">{errors.service}</p>
      </fieldset>
      <div className="when">
        <div data-field="date">
          <Calendar value={day} onChange={(d) => { setDay(d); setTime(''); clear('date'); }} />
          <p className="error" role="alert">{errors.date}</p>
        </div>
        <fieldset data-field="time">
          <legend>Sat</legend>
          <Times day={day} value={time} onChange={(t) => { setTime(t); clear('time'); }} />
          <p className="error" role="alert">{day && errors.time}</p>
        </fieldset>
      </div>
      <div className="fields">
        <Field label="Ime i prezime" name="name" type="text" autoComplete="name" maxLength={80} error={errors.name} onChange={() => clear('name')} />
        <Field label="Telefon" name="phone" type="tel" autoComplete="tel" maxLength={40} error={errors.phone} onChange={() => clear('phone')} />
        <div className="full"><label>Napomena<input ref={note} className="field" type="text" name="note" maxLength={500} /></label></div>
        {/* Only robots fill this in */}
        <div className="only-read" aria-hidden="true"><label>Web<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
      </div>
      <p className="error" role="alert">{failure}</p>
      <div className="send">
        <div>
          <p aria-live="polite">{summary || 'Odaberite uslugu, dan i sat.'}</p>
          <p className="soft small">Ime i telefon koristimo samo za dogovor termina.</p>
        </div>
        <button className="button green" type="submit" aria-disabled={sending} aria-busy={sending}><span>Pošalji upit</span></button>
      </div>
    </form>
  );
}

// request = { service, note } chosen elsewhere on the page
export default function Booking({ request }) {
  const { booking } = useContent();
  const [answer, setAnswer] = useState('');
  const thanks = useRef(null);

  // The page gets shorter when the form goes away: keep the answer in view
  useEffect(() => {
    if (answer) thanks.current.scrollIntoView({ block: 'center' });
  }, [answer]);

  return (
    <section className="booking" id="termin">
      <div className="wide booking-grid">
        <div>
          <AnimatedText className="display title" effect="roll">{booking.title}</AnimatedText>
          <AnimatedText as="p" className="body" effect="words">{booking.text}</AnimatedText>
          <Contact />
        </div>
        <div>
          <p ref={thanks} className="thanks" role="status">{answer}</p>
          {!answer && <BookingForm request={request} onDone={setAnswer} />}
        </div>
      </div>
    </section>
  );
}

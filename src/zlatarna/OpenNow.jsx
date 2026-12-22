import { useEffect, useState } from 'react';
import { TIME_ZONE } from './content.js';
import { useContent } from './content-context.js';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ON_DAY = ['u nedjelju', 'u ponedjeljak', 'u utorak', 'u srijedu', 'u četvrtak', 'u petak', 'u subotu'];

// Uses the clock in Livno, wherever the visitor is
function status(hours) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const read = (type) => parts.find((p) => p.type === type).value;
  const day = WEEK.indexOf(read('weekday'));
  const hour = Number(read('hour'));
  const today = hours[day];
  if (today && hour >= today[0] && hour < today[1]) return `Salon je sada otvoren, danas do ${today[1]}:00.`;
  if (today && hour < today[0]) return `Salon se danas otvara u ${today[0]}:00.`;
  const wait = [1, 2, 3, 4, 5, 6, 7].find((n) => hours[(day + n) % 7]);
  if (!wait) return 'Salon je trenutno zatvoren.';
  const next = (day + wait) % 7;
  return `Salon je zatvoren, otvara se ${wait === 1 ? 'sutra' : ON_DAY[next]} u ${hours[next][0]}:00.`;
}

export default function OpenNow() {
  const { hours } = useContent();
  const [text, setText] = useState('');
  useEffect(() => {
    setText(status(hours));
    const timer = setInterval(() => setText(status(hours)), 60000);
    return () => clearInterval(timer);
  }, [hours]);
  return <p className="open-now">{text}</p>;
}

// Opening hours: one entry per weekday, 0 is Sunday, each [open, close] in hours (8.5 is 8:30) or null when closed.
// The page, the booking form and the server all read them from here.

const NAMES = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** 8.5 as "8:30". */
export function clock(hours) {
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** The bookable times of one day, an hour apart, e.g. ['8:30', '9:30']. The last one leaves a full hour before closing. */
export const timesOn = (day) => (day ? Array.from({ length: Math.floor(day[1] - day[0]) }, (_, i) => clock(day[0] + i)) : []);

/** Lines for people. Neighbouring days with the same hours share a line; closed days are left out. */
export function hoursText(hours) {
  const groups = [];
  for (const day of MONDAY_FIRST) {
    const time = hours[day]?.join() ?? '';
    const last = groups.at(-1);
    if (last?.time === time) last.to = day;
    else groups.push({ time, from: day, to: day });
  }
  return groups
    .filter((group) => group.time)
    .map(({ from, to }) => {
      const days = from === to ? NAMES[from] : `${NAMES[from]} do ${NAMES[to].toLowerCase()}`;
      const [open, close] = hours[from];
      return `${days} ${clock(open)}–${clock(close)}`;
    });
}

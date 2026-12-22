// Opening hours: one entry per weekday, 0 is Sunday, each [open, close] in whole hours or null when closed.
// The page, the booking form and the server all read them from here.

const NAMES = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** The bookable times of one day, e.g. ['9:00', '10:00']. */
export const timesOn = (day) => (day ? Array.from({ length: day[1] - day[0] }, (_, i) => `${day[0] + i}:00`) : []);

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
      return `${days} ${open}:00–${close}:00`;
    });
}

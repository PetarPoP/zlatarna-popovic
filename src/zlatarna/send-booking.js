// booking = { service, date: '2026-12-28', time: '10:00', name, phone, note, website }
export async function sendBooking(booking) {
  const response = await fetch('/api/termin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(booking),
  });
  if (response.ok) return;
  // The server's own words when it has any, for example that the day is no longer free to pick.
  const { message } = await response.json().catch(() => ({}));
  throw Object.assign(new Error(`Booking failed: ${response.status}`), { userMessage: message });
}

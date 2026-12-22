// Security headers for the pages the Worker renders. Static files get theirs from public/_headers.
import { defineMiddleware } from 'astro:middleware';

const HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export const onRequest = defineMiddleware(async (_, next) => {
  const page = await next();
  const response = new Response(page.body, page);
  for (const [name, value] of Object.entries(HEADERS)) if (!response.headers.has(name)) response.headers.set(name, value);
  return response;
});

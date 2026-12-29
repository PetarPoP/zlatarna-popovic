import type { APIRoute } from 'astro';
import { PRIVACY, SHOW_GALLERY } from '../zlatarna/content.js';

export const GET: APIRoute = ({ site }) => {
  const urls = ['/', ...(SHOW_GALLERY ? ['/gallery'] : []), PRIVACY.href].map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};

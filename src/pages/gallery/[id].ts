import type { APIRoute } from 'astro';

// The previous site had a page for each piece.
export const GET: APIRoute = ({ redirect }) => redirect('/gallery', 301);

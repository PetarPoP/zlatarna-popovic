export const ADMIN_COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 30;

export function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** True when `token` matches ADMIN_TOKEN. An unset ADMIN_TOKEN never matches. */
export function isValidAdminToken(token: string | null | undefined) {
  const expected = process.env.ADMIN_TOKEN;
  return Boolean(expected && token && safeEqual(token, expected));
}

export function isAdminRequest(request: Request) {
  return isValidAdminToken(readCookie(request, ADMIN_COOKIE));
}

export function adminCookie(token: string, secure: boolean) {
  return `${ADMIN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function clearAdminCookie() {
  return `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
}

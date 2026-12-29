import { cache, exports } from 'cloudflare:workers';
import { EmDashWorker } from '@emdash-cms/cloudflare/worker';

export { EmDashRoom, EmDashRoomSite, PluginBridge } from '@emdash-cms/cloudflare/worker';

// Whoever finishes the setup wizard first becomes the admin, so it opens only with the
// SETUP_KEY secret. Without that secret the wizard stays locked.
const SETUP = /^\/_emdash\/(admin|api)\/setup(\/|$)/;

/** The path as the router reads it, so "/_emdash//api/%73etup" can't slip past the lock. */
function plainPath(path: string) {
  let plain = path;
  try {
    for (let next = decodeURIComponent(plain); next !== plain; next = decodeURIComponent(plain)) plain = next;
  } catch {
    // A broken escape: compare what was decoded so far.
  }
  return new URL(plain.replace(/[\\/]+/g, '/'), 'http://site').pathname.toLowerCase();
}

const refuse = () =>
  new Response('Postavljanje je zaključano.', {
    status: 403,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });

/** The answer to a setup request without the key, or undefined when it may go on. */
function guardSetup(request: Request, key: string | undefined) {
  const url = new URL(request.url);
  if (import.meta.env.DEV || !SETUP.test(plainPath(url.pathname))) return undefined;
  if (!key) return refuse();
  const secret = encodeURIComponent(key);
  if (url.searchParams.get('key') === key) {
    const cookie = `setup=${secret}; Path=/_emdash; Max-Age=3600; HttpOnly; Secure; SameSite=Strict`;
    return new Response(null, { status: 303, headers: { Location: url.pathname, 'Set-Cookie': cookie, 'Cache-Control': 'no-store' } });
  }
  const saved = /(?:^|;\s*)setup=([^;]+)/.exec(request.headers.get('cookie') ?? '')?.[1];
  return saved === secret ? undefined : refuse();
}

type Env = Cloudflare.Env & {
  SETUP_KEY?: string;
  SESSION: KVNamespace;
  CF_VERSION_METADATA: { id: string };
};

const DEPLOYED = 'deployed-version';

export default class Site extends EmDashWorker {
  declare env: Env;

  async fetch(request: Request) {
    const url = new URL(request.url);
    if (url.hostname !== 'localhost' && url.origin !== import.meta.env.SITE) {
      // The page cache doesn't tell the addresses apart: a kept redirect would send the main one to itself.
      return new Response(null, { status: 301, headers: { Location: import.meta.env.SITE + url.pathname + url.search, 'Cache-Control': 'no-store' } });
    }
    return guardSetup(request, this.env.SETUP_KEY) ?? super.fetch(request);
  }

  scheduled(controller: ScheduledController) {
    this.ctx.waitUntil(this.clearAfterDeploy());
    return super.scheduled(controller);
  }

  /** Cached pages outlive a deploy, so the first cron run of a new version clears them. */
  async clearAfterDeploy() {
    const { id } = this.env.CF_VERSION_METADATA;
    if ((await this.env.SESSION.get(DEPLOYED)) === id) return;
    // A cron run has its own cache; the pages are in the one of the default entrypoint.
    await (exports as unknown as { default: Pick<Site, 'purgePages'> }).default.purgePages();
    await this.env.SESSION.put(DEPLOYED, id);
  }

  async purgePages() {
    const { success, errors } = await cache.purge({ purgeEverything: true });
    if (!success) throw new Error(`Cache purge failed: ${errors.map((e) => e.message).join(', ')}`);
  }
}

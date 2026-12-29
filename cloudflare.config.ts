import { bindings, defineConfig, exports, triggers } from 'cf/config';

const name = 'zlatarna-popovic';

export default defineConfig({
  // A deploy with a login for another account fails.
  accountId: 'd7822a73471119e59033125122f073ce',
  worker: {
    name,
    compatibilityDate: '2026-02-24',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/worker.ts',
    // src/worker.ts sends visitors of the www and workers.dev addresses to the first one.
    domains: ['zlatarnapopovic.com', 'www.zlatarnapopovic.com'],
    workersDev: true,
    // Serves finished pages without running the Worker, which matters on the Free plan's CPU limit.
    cache: { enabled: true },
    observability: { enabled: true },
    // EmDash's own upkeep and scheduled publishing.
    triggers: [triggers.scheduled({ schedule: '* * * * *' })],
    env: {
      // By id: the token of Cloudflare's Git builds can't look a database up by name.
      // The database `zlatarna-popovic` belongs to the previous site.
      DB: bindings.d1({ id: '8b4e6644-47b4-487d-b0a1-6cf4b5dff3a3' }),
      SESSION: bindings.kv({ id: '80f933a71860452fb778618a937efbf0' }),
      MEDIA:bindings.r2({ name: `${name}-media` }),
      // Tells src/worker.ts that a new version is live, so it can clear the page cache.
      CF_VERSION_METADATA: bindings.versionMetadata(),
      // New booking requests. The destination has to be a verified address in Email Routing.
      MAIL: bindings.sendEmail({ destinationAddress: 'info@zlatarnapopovic.com', allowedSenderAddresses: ['termini@zlatarnapopovic.com'] }),
      EMDASH_ROOMS: bindings.durableObject({ worker: name, exportName: 'EmDashRoom' }),
    },
    exports: {
      EmDashRoom: exports.durableObject({ storage: 'sqlite' }),
    },
  },
});

// Bindings the app reads from `cloudflare:workers` (configured in wrangler.jsonc).
declare module "cloudflare:workers" {
  export const env: {
    DB?: ConstructorParameters<typeof import("@prisma/adapter-d1").PrismaD1>[0];
  };
}

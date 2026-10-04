import { env } from "cloudflare:workers";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "@/generated/prisma/client";

// The database is the Cloudflare D1 binding `DB` (see wrangler.jsonc).
// The client is created on first use, after the Worker has its environment.
function createClient() {
  if (!env.DB) {
    throw new Error("D1 binding DB is not configured");
  }
  return new PrismaClient({ adapter: new PrismaD1(env.DB) });
}

let client: PrismaClient | undefined;

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    client ??= createClient();
    return Reflect.get(client, property);
  },
});

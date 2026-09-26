import { PrismaNeonHttp } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

// The Neon HTTP driver sends each query as a stateless fetch, so one client
// can serve many requests on Cloudflare Workers (a WebSocket pool cannot).
// The client is created on first use, after the Worker has its environment.
function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  return new PrismaClient({
    adapter: new PrismaNeonHttp(connectionString, {}),
  });
}

let client: PrismaClient | undefined;

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    client ??= createClient();
    return Reflect.get(client, property);
  },
});

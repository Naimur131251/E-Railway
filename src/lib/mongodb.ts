import { Db, MongoClient } from "mongodb";

/**
 * Native MongoDB helper for the Next.js app.
 * Better Auth (client) and the Express server share the same database
 * (e_railway_db — the name comes from the MONGODB_URI path).
 */
const uri = process.env.MONGODB_URI;

export function dbNameFromUri(u: string | undefined): string {
  if (!u) return "e_railway_db";
  try {
    const name = new URL(u).pathname.replace(/^\//, "");
    return name || "e_railway_db";
  } catch {
    return "e_railway_db";
  }
}
export const dbName = dbNameFromUri(uri);
export const isDbConfigured = Boolean(uri);

declare global {
  var _erailwayMongoClientPromise: Promise<MongoClient> | undefined;
  var _erailwayAuthMongoClient: MongoClient | undefined;
}

export function getAuthMongoClient(): MongoClient | null {
  if (!uri) return null;
  if (!globalThis._erailwayAuthMongoClient) {
    globalThis._erailwayAuthMongoClient = new MongoClient(uri, {
      maxPoolSize: 10,
      maxIdleTimeMS: 60_000,
      serverSelectionTimeoutMS: 30_000,
    });
  }
  return globalThis._erailwayAuthMongoClient;
}

function createClientPromise(): Promise<MongoClient> {
  if (!uri) {
    throw new Error(
      "MONGODB_URI সেট করা নেই — client/.env.local-এ MONGODB_URI দিন।",
    );
  }
  const client = getAuthMongoClient()!;
  return client.connect();
}

export function getMongoClient(): Promise<MongoClient> {
  if (!globalThis._erailwayMongoClientPromise) {
    const promise = createClientPromise();
    globalThis._erailwayMongoClientPromise = promise;
    promise.catch(() => {
      if (globalThis._erailwayMongoClientPromise === promise) {
        globalThis._erailwayMongoClientPromise = undefined;
      }
    });
  }
  return globalThis._erailwayMongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(dbName);
}

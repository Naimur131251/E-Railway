import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { memoryAdapter } from "better-auth/adapters/memory";
import { dbName, getAuthMongoClient } from "./mongodb";

/**
 * E-Railway Better Auth (client-side auth, shared e_railway_db).
 *
 * - Passenger: mobile number + 4-digit PIN. No email — internally the
 *   account email is `<phone>@passenger.erailway.local` (never shown),
 *   the PIN is the credential password, and POST /api/pin-login
 *   resolves phone -> synthetic email and signs in.
 * - Operator/Admin: real email + password (staff tab on login page).
 *   Staff accounts are created by an admin, never via public register.
 * - role / phoneNumber are user additionalFields; role is input:false
 *   so nobody can self-assign admin at sign-up.
 * - Without MONGODB_URI a memory adapter placeholder keeps public
 *   pages rendering; auth then does not persist (Bangla error shown
 *   by the pin-login / register UI paths).
 */
function createDatabase() {
  const client = getAuthMongoClient();
  if (!client) {
    console.warn(
      "[auth] MONGODB_URI is not set — using in-memory placeholder. " +
        "Set MONGODB_URI in client/.env.local (local) / Vercel env (live).",
    );
    return memoryAdapter({ user: [], session: [], account: [], verification: [] });
  }
  return mongodbAdapter(client.db(dbName), { client, transaction: false });
}

export const auth = betterAuth({
  appName: "E-Railway",
  baseURL: process.env.BETTER_AUTH_URL,
  // Secret comes from BETTER_AUTH_SECRET env (Better Auth fallback).
  database: createDatabase(),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // Passenger credential IS the 4-digit PIN.
    minPasswordLength: 4,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "passenger",
        input: false,
      },
      phoneNumber: {
        type: "string",
        required: false,
        input: true,
      },
      // Optional email only for Forgot-PIN OTP — never used for login.
      recoveryEmail: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,
  },
});

export const passengerEmail = (phone: string) =>
  `${phone}@passenger.erailway.local`;
export const isSyntheticEmail = (email?: string | null) =>
  Boolean(email && email.endsWith("@passenger.erailway.local"));

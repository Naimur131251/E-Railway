import { NextResponse } from "next/server";
import { APIError } from "better-auth";
import { auth, passengerEmail } from "@/lib/auth";
import { getDb, isDbConfigured } from "@/lib/mongodb";

/**
 * POST /api/pin-login — passenger login by mobile number + 4-digit PIN.
 * Resolves phone -> synthetic email, signs in via Better Auth core,
 * forwards the session cookie. Generic errors (no account probing).
 * Brute-force lock: 3 failed attempts -> 5 minutes per phone
 * (pin_login_locks, unknown numbers counted too; success clears).
 */
const GENERIC_ERROR = "মোবাইল নম্বর বা পিন ভুল হয়েছে। আবার চেষ্টা করুন।";
const LOCKED_ERROR = "অনেকবার ভুল পিন দেওয়া হয়েছে — কিছুক্ষণ পর আবার চেষ্টা করুন।";
const MAX_FAILED = 3;
const LOCK_MS = 5 * 60 * 1000;
const PHONE_RE = /^01[3-9]\d{8}$/;

type Db = Awaited<ReturnType<typeof getDb>>;

async function readLock(db: Db, phone: string) {
  const doc = await db.collection("pin_login_locks").findOne({ phoneNumber: phone });
  if (doc?.lockedUntil && new Date(doc.lockedUntil) > new Date()) {
    return Math.ceil((new Date(doc.lockedUntil).getTime() - Date.now()) / 1000);
  }
  return 0;
}
async function registerFailure(db: Db, phone: string) {
  const locks = db.collection("pin_login_locks");
  const doc = await locks.findOne({ phoneNumber: phone });
  const failedCount = (doc?.failedCount ?? 0) + 1;
  const now = new Date();
  if (failedCount >= MAX_FAILED) {
    await locks.updateOne(
      { phoneNumber: phone },
      { $set: { failedCount: 0, lockedUntil: new Date(now.getTime() + LOCK_MS), updatedAt: now } },
      { upsert: true },
    );
    return Math.ceil(LOCK_MS / 1000);
  }
  await locks.updateOne(
    { phoneNumber: phone },
    { $set: { failedCount, lockedUntil: doc?.lockedUntil ?? null, updatedAt: now } },
    { upsert: true },
  );
  return 0;
}
const locked = (retryAfterSeconds: number) =>
  NextResponse.json(
    { error: LOCKED_ERROR, code: "PIN_LOCKED", retryAfterSeconds },
    { status: 429 },
  );

export async function POST(request: Request) {
  if (!isDbConfigured) {
    return NextResponse.json(
      { error: "ডাটাবেস কনফিগার করা নেই (MONGODB_URI) — লগইন করা যাচ্ছে না।" },
      { status: 503 },
    );
  }
  let body: { phoneNumber?: string; pin?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক তথ্য পাঠানো হয়নি।" }, { status: 400 });
  }
  const phone = String(body.phoneNumber || "").trim();
  const pin = String(body.pin || "");
  if (!PHONE_RE.test(phone) || !/^\d{4}$/.test(pin)) {
    return NextResponse.json(
      { error: "১১ ডিজিটের মোবাইল নম্বর ও ৪ ডিজিটের পিন দিন।" },
      { status: 400 },
    );
  }

  let db: Db;
  try {
    db = await getDb();
  } catch {
    return NextResponse.json(
      { error: "ডাটাবেসে সংযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 503 },
    );
  }

  const retry = await readLock(db, phone);
  if (retry > 0) return locked(retry);

  const user = await db.collection("user").findOne({ phoneNumber: phone });
  if (!user) {
    const r = await registerFailure(db, phone);
    return r > 0 ? locked(r) : NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  try {
    const { headers, response } = await auth.api.signInEmail({
      body: { email: user.email || passengerEmail(phone), password: pin },
      headers: request.headers,
      returnHeaders: true,
    });
    await db.collection("pin_login_locks").deleteOne({ phoneNumber: phone }).catch(() => {});
    const res = NextResponse.json({
      user: {
        id: response.user.id,
        name: response.user.name,
        phone,
        email: "",
        role: (response.user as { role?: string }).role || "passenger",
      },
    });
    const setCookies =
      typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
    if (setCookies.length) {
      for (const c of setCookies) res.headers.append("set-cookie", c);
    } else {
      const c = headers.get("set-cookie");
      if (c) res.headers.set("set-cookie", c);
    }
    return res;
  } catch (error) {
    if (error instanceof APIError) {
      const r = await registerFailure(db, phone);
      return r > 0 ? locked(r) : NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }
    console.error("[pin-login] failed:", error);
    return NextResponse.json({ error: "লগইন করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}

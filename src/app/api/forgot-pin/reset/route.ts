import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { getDb, isDbConfigured } from "@/lib/mongodb";
import { PHONE_RE, EASY_PINS, OTP_MAX_ATTEMPTS, otpMatches } from "@/lib/pin-reset";

/**
 * POST /api/forgot-pin/reset — step 2 of Forgot PIN.
 * Body: { phoneNumber, otp, newPin }
 * Verifies the emailed OTP (hashed, 10-min expiry, 5 attempts), sets
 * the new PIN as the Better Auth credential password, deletes the OTP,
 * clears any PIN-login lock and revokes existing sessions.
 */
const GENERIC_ERROR = "কোডটি ভুল হয়েছে বা মেয়াদ শেষ হয়ে গেছে। আবার কোড নিন।";

export async function POST(request: Request) {
  if (!isDbConfigured) {
    return NextResponse.json(
      { error: "ডাটাবেস কনফিগার করা নেই (MONGODB_URI)।" },
      { status: 503 },
    );
  }
  let body: { phoneNumber?: string; otp?: string; newPin?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক তথ্য পাঠানো হয়নি।" }, { status: 400 });
  }
  const phone = String(body.phoneNumber || "").trim();
  const otp = String(body.otp || "").trim();
  const newPin = String(body.newPin || "");
  if (!PHONE_RE.test(phone)) {
    return NextResponse.json({ error: "১১ ডিজিটের মোবাইল নম্বর লিখুন।" }, { status: 400 });
  }
  if (!/^\d{6}$/.test(otp)) {
    return NextResponse.json({ error: "ইমেইলে পাওয়া ৬ ডিজিটের কোডটি লিখুন।" }, { status: 400 });
  }
  if (!/^\d{4}$/.test(newPin)) {
    return NextResponse.json({ error: "নতুন পিন ৪ ডিজিটের হতে হবে।" }, { status: 400 });
  }
  if (EASY_PINS.includes(newPin)) {
    return NextResponse.json(
      { error: "এই পিনটি খুব সহজ — অন্য একটি ৪ ডিজিটের পিন বেছে নিন।" },
      { status: 400 },
    );
  }

  let db;
  try {
    db = await getDb();
  } catch {
    return NextResponse.json(
      { error: "ডাটাবেসে সংযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 503 },
    );
  }

  const otps = db.collection("pin_reset_otps");
  const doc = await otps.findOne({ phoneNumber: phone });
  if (!doc || !doc.expiresAt || new Date(doc.expiresAt) <= new Date()) {
    if (doc) await otps.deleteOne({ phoneNumber: phone }).catch(() => {});
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }
  if ((doc.attempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    await otps.deleteOne({ phoneNumber: phone }).catch(() => {});
    return NextResponse.json(
      { error: "অনেকবার ভুল কোড দেওয়া হয়েছে। আবার নতুন কোড নিন।" },
      { status: 429 },
    );
  }
  if (!otpMatches(phone, otp, String(doc.otpHash || ""))) {
    const attempts = (doc.attempts ?? 0) + 1;
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await otps.deleteOne({ phoneNumber: phone }).catch(() => {});
      return NextResponse.json(
        { error: "অনেকবার ভুল কোড দেওয়া হয়েছে। আবার নতুন কোড নিন।" },
        { status: 429 },
      );
    }
    await otps.updateOne({ phoneNumber: phone }, { $set: { attempts } });
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const user = await db.collection("user").findOne({ phoneNumber: phone });
  if (!user) {
    await otps.deleteOne({ phoneNumber: phone }).catch(() => {});
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const ctx = await auth.$context;
  const hash = await ctx.password.hash(newPin);
  const targetId = String(user._id);
  const r = await db.collection("account").updateOne(
    {
      // Better Auth mongo adapter stores userId as ObjectId.
      userId: (ObjectId.isValid(targetId)
        ? new ObjectId(targetId)
        : targetId) as never,
      providerId: "credential",
    },
    { $set: { password: hash, updatedAt: new Date() } },
  );
  if (!r.matchedCount) {
    return NextResponse.json(
      { error: "পিন বদলানো যায়নি। অ্যাডমিনের সাথে যোগাযোগ করুন।" },
      { status: 500 },
    );
  }

  await otps.deleteOne({ phoneNumber: phone }).catch(() => {});
  await db.collection("pin_login_locks").deleteOne({ phoneNumber: phone }).catch(() => {});
  await db
    .collection("session")
    .deleteMany({
      userId: (ObjectId.isValid(targetId)
        ? new ObjectId(targetId)
        : targetId) as never,
    })
    .catch(() => {});
  return NextResponse.json({ ok: true });
}

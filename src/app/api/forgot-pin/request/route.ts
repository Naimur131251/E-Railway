import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/mongodb";
import {
  PHONE_RE,
  EMAIL_RE,
  OTP_TTL_MS,
  OTP_RESEND_COOLDOWN_MS,
  isMailConfigured,
  generateOtp,
  hashOtp,
  maskEmail,
  sendOtpEmail,
} from "@/lib/pin-reset";

/**
 * POST /api/forgot-pin/request — step 1 of Forgot PIN.
 * Body: { phoneNumber }
 * Sends a 6-digit OTP to the passenger's recovery email (if one was
 * given at registration). Privacy: the response never confirms whether
 * the number has an account; a masked email is returned only when a
 * code was actually sent. Without Gmail env it says so honestly.
 */
const GENERIC_OK =
  "এই নম্বরের অ্যাকাউন্টে পিন ফেরত পাওয়ার ইমেইল থাকলে সেখানে ৬ ডিজিটের কোড পাঠানো হয়েছে।";

export async function POST(request: Request) {
  if (!isDbConfigured) {
    return NextResponse.json(
      { error: "ডাটাবেস কনফিগার করা নেই (MONGODB_URI)।" },
      { status: 503 },
    );
  }
  let body: { phoneNumber?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক তথ্য পাঠানো হয়নি।" }, { status: 400 });
  }
  const phone = String(body.phoneNumber || "").trim();
  if (!PHONE_RE.test(phone)) {
    return NextResponse.json(
      { error: "১১ ডিজিটের মোবাইল নম্বর লিখুন, 01 দিয়ে শুরু।" },
      { status: 400 },
    );
  }
  if (!isMailConfigured()) {
    return NextResponse.json(
      {
        error:
          "ইমেইল সার্ভিস এখনো চালু করা হয়নি, তাই কোড পাঠানো যাচ্ছে না। অ্যাডমিনের সাথে যোগাযোগ করুন — অ্যাডমিন নতুন পিন সেট করে দিতে পারবেন।",
        code: "MAIL_NOT_CONFIGURED",
      },
      { status: 503 },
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

  const user = await db.collection("user").findOne({ phoneNumber: phone });
  const recoveryEmail = String(user?.recoveryEmail || "").trim().toLowerCase();
  // Unknown number / no recovery email: same generic answer, no probing.
  if (!user || !EMAIL_RE.test(recoveryEmail)) {
    return NextResponse.json({ ok: true, message: GENERIC_OK });
  }

  const otps = db.collection("pin_reset_otps");
  const existing = await otps.findOne({ phoneNumber: phone });
  const now = new Date();
  if (
    existing?.createdAt &&
    now.getTime() - new Date(existing.createdAt).getTime() < OTP_RESEND_COOLDOWN_MS
  ) {
    const retryAfterSeconds = Math.ceil(
      (OTP_RESEND_COOLDOWN_MS -
        (now.getTime() - new Date(existing.createdAt).getTime())) /
        1000,
    );
    return NextResponse.json(
      {
        error: `কোড আবার পাঠাতে ${retryAfterSeconds} সেকেন্ড অপেক্ষা করুন।`,
        code: "OTP_COOLDOWN",
        retryAfterSeconds,
      },
      { status: 429 },
    );
  }

  const otp = generateOtp();
  try {
    await sendOtpEmail(recoveryEmail, otp);
  } catch (e) {
    console.error("[forgot-pin] send failed:", e);
    return NextResponse.json(
      { error: "কোড পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।" },
      { status: 502 },
    );
  }
  await otps.updateOne(
    { phoneNumber: phone },
    {
      $set: {
        phoneNumber: phone,
        otpHash: hashOtp(phone, otp),
        attempts: 0,
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
        createdAt: now,
      },
    },
    { upsert: true },
  );
  return NextResponse.json({
    ok: true,
    message: `কোড পাঠানো হয়েছে ${maskEmail(recoveryEmail)} ঠিকানায়। ১০ মিনিটের মধ্যে কোডটি ব্যবহার করুন।`,
    maskedEmail: maskEmail(recoveryEmail),
  });
}

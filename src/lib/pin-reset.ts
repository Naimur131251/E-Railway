import crypto from "node:crypto";
import nodemailer from "nodemailer";

/**
 * Forgot-PIN helpers: 6-digit OTP (hashed at rest, 10-minute expiry,
 * 5 attempts, 60-second resend cooldown — enforced in the API routes)
 * delivered to the passenger's optional recovery email via Gmail SMTP.
 * Without GMAIL_USER / GMAIL_APP_PASSWORD the flow reports honestly
 * that email is not configured; it never fakes a send.
 */
export const PHONE_RE = /^01[3-9]\d{8}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EASY_PINS = ["0000", "1234", "1111"];
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

export const isMailConfigured = () =>
  Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

export function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

/** OTP is stored only as a salted SHA-256 hash bound to the phone. */
export function hashOtp(phone: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${phone}:${otp}:${process.env.BETTER_AUTH_SECRET || "erailway"}`)
    .digest("hex");
}

export function otpMatches(phone: string, otp: string, storedHash: string): boolean {
  const a = Buffer.from(hashOtp(phone, otp));
  const b = Buffer.from(storedHash || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** ra***@gmail.com — never reveal the full recovery email. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
  await transporter.sendMail({
    from: `"E-Railway" <${process.env.GMAIL_USER}>`,
    to,
    subject: "E-Railway — পিন ফেরত পাওয়ার কোড",
    text:
      `আপনার E-Railway পিন ফেরত পাওয়ার কোড: ${otp}\n\n` +
      `কোডটি ১০ মিনিটের মধ্যে ব্যবহার করুন। আপনি নিজে এই কোড না চেয়ে থাকলে ` +
      `এই ইমেইলটি উপেক্ষা করুন — আপনার পিন বদলাবে না।`,
  });
}

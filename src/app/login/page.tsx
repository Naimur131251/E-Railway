"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, FlaskConical, Eye, EyeOff, Smartphone, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { inputCls, labelCls, hintCls, btnPrimary, cardCls, FieldError } from "@/components/ui";

const DEMO_PASSENGER = { phone: "01712345678", pin: "1234" };
const DEMO_STAFF = [
  { label: "অ্যাডমিন", email: "admin@erailway.bd", password: "Admin123" },
  { label: "অপারেটর", email: "operator@erailway.bd", password: "Operator123" },
];

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "";
  const pinReset = sp.get("reset") === "1";
  const { setUser, refresh } = useAuth();
  const [tab, setTab] = useState<"passenger" | "staff">("passenger");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(0);
  const showDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== "false";

  const isLocked = lockSeconds > 0;
  useEffect(() => {
    if (!isLocked) return;
    const t = setInterval(() => setLockSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [isLocked]);

  async function go(role: string) {
    await refresh().catch(() => {});
    router.push(next || (role === "passenger" ? "/my-bookings" : "/admin"));
  }

  async function submitPassenger(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^01[3-9]\d{8}$/.test(phone.trim()))
      errs.phone = "১১ ডিজিটের মোবাইল নম্বর লিখুন, 01 দিয়ে শুরু (যেমন: 01712345678)।";
    if (!/^\d{4}$/.test(pin)) errs.pin = "৪ ডিজিটের পিন লিখুন।";
    setErrors(errs);
    if (Object.keys(errs).length || lockSeconds > 0) return;
    setBusy(true); setServerError("");
    try {
      const res = await fetch("/api/pin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone.trim(), pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === "PIN_LOCKED" && data.retryAfterSeconds) {
          setLockSeconds(Number(data.retryAfterSeconds));
        }
        throw new Error(data.error || "লগইন করা যায়নি। আবার চেষ্টা করুন।");
      }
      setUser(data.user as User);
      await go(data.user.role);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "লগইন করা যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  async function submitStaff(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      errs.email = "সঠিক ইমেইল ঠিকানা লিখুন।";
    if (password.length < 6) errs.password = "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError("");
    try {
      const { data, error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !data?.user) throw new Error("ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।");
      const role = (data.user as { role?: string }).role || "passenger";
      setUser({
        id: data.user.id, name: data.user.name, phone: "",
        email: data.user.email, role: role as User["role"],
      });
      await go(role);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "লগইন করা যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  const tabBtn = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold transition ${
      active ? "bg-[#006a4e] text-white shadow-sm" : "text-gray-600 hover:bg-green-50"
    }`;

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className={`${cardCls} p-6 sm:p-8`}>
        <h1 className="text-2xl font-extrabold text-gray-900">লগইন করুন</h1>
        <p className="mt-1 text-sm text-gray-600">টিকিট কাটতে ও আপনার বুকিং দেখতে অ্যাকাউন্টে লগইন করুন।</p>
        {next && <p className="mt-3 rounded-xl bg-green-50 border border-green-100 px-4 py-2.5 text-sm font-semibold text-green-900">লগইন হলেই আপনি যেখানে ছিলেন সেখানেই ফিরে যাবেন — আসন বাছাই হারাবে না।</p>}
        {pinReset && <p className="mt-3 rounded-xl bg-green-50 border border-green-200 px-4 py-2.5 text-sm font-semibold text-green-900">নতুন পিন সেট হয়ে গেছে। এবার নতুন পিন দিয়ে লগইন করুন।</p>}

        <div className="mt-6 flex gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "passenger"}
            className={tabBtn(tab === "passenger")}
            onClick={() => { setTab("passenger"); setServerError(""); setErrors({}); }}>
            <Smartphone size={16} /> যাত্রী
          </button>
          <button type="button" role="tab" aria-selected={tab === "staff"}
            className={tabBtn(tab === "staff")}
            onClick={() => { setTab("staff"); setServerError(""); setErrors({}); }}>
            <Mail size={16} /> অপারেটর / অ্যাডমিন
          </button>
        </div>

        {tab === "passenger" ? (
          <form onSubmit={submitPassenger} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="phone" className={labelCls}>মোবাইল নম্বর</label>
              <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" className={inputCls}
                value={phone} maxLength={11} placeholder="01712345678"
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
              <p className={hintCls}>রেজিস্ট্রেশনের সময় যে নম্বর দিয়েছিলেন</p>
              <FieldError>{errors.phone}</FieldError>
            </div>
            <div>
              <label htmlFor="pin" className={labelCls}>৪ ডিজিটের পিন</label>
              <div className="relative">
                <input id="pin" type={showPin ? "text" : "password"} inputMode="numeric"
                  autoComplete="current-password" className={`${inputCls} pr-11 tracking-[0.5em]`}
                  value={pin} maxLength={4} placeholder="••••"
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
                <button type="button" aria-label={showPin ? "পিন লুকান" : "পিন দেখুন"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                  onClick={() => setShowPin((v) => !v)}>
                  {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <FieldError>{errors.pin}</FieldError>
              <p className="mt-1.5 text-right">
                <Link href="/forgot-pin" className="text-sm font-bold text-[#006a4e] hover:underline">PIN ভুলে গেছেন?</Link>
              </p>
            </div>
            {lockSeconds > 0 ? (
              <p className="rounded-xl bg-red-600 px-4 py-3 text-center font-extrabold text-white">
                অনেকবার ভুল পিন দেওয়া হয়েছে। {Math.floor(lockSeconds / 60)}:
                {String(lockSeconds % 60).padStart(2, "0")} মিনিট পর আবার চেষ্টা করুন।
              </p>
            ) : serverError && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{serverError}</p>
            )}
            <button type="submit" disabled={busy || lockSeconds > 0} className={`${btnPrimary} w-full py-3`}>
              <LogIn size={18} /> {busy ? "লগইন হচ্ছে…" : "লগইন করুন"}
            </button>
            <p className="text-center text-sm text-gray-600">
              অ্যাকাউন্ট নেই?{" "}
              <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-[#006a4e] hover:underline">নতুন অ্যাকাউন্ট খুলুন</Link>
            </p>
            <p className="text-center text-xs text-gray-500">রেজিস্ট্রেশনের সময় ইমেইল না দিয়ে থাকলে অ্যাডমিনের সাথে যোগাযোগ করুন — অ্যাডমিন নতুন পিন সেট করে দিতে পারবেন।</p>
          </form>
        ) : (
          <form onSubmit={submitStaff} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className={labelCls}>ইমেইল</label>
              <input id="email" type="email" autoComplete="email" className={inputCls}
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@erailway.bd" />
              <p className={hintCls}>শুধু অপারেটর ও অ্যাডমিনের জন্য</p>
              <FieldError>{errors.email}</FieldError>
            </div>
            <div>
              <label htmlFor="password" className={labelCls}>পাসওয়ার্ড</label>
              <input id="password" type="password" autoComplete="current-password" className={inputCls}
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              <FieldError>{errors.password}</FieldError>
            </div>
            {serverError && <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{serverError}</p>}
            <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-3`}>
              <LogIn size={18} /> {busy ? "লগইন হচ্ছে…" : "লগইন করুন"}
            </button>
          </form>
        )}

        {showDemo && (
          <div className="mt-6 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
            <p className="flex items-center gap-2 font-extrabold text-amber-900"><FlaskConical size={18} /> ডেমো অ্যাকাউন্ট (শুধু টেস্টের জন্য)</p>
            <p className="mt-1 text-xs text-amber-800">ক্লিক করলেই তথ্য বসে যাবে, তারপর “লগইন করুন” চাপুন।</p>
            <div className="mt-3 space-y-2">
              <button type="button"
                onClick={() => { setTab("passenger"); setPhone(DEMO_PASSENGER.phone); setPin(DEMO_PASSENGER.pin); setServerError(""); }}
                className="flex w-full items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-left text-sm shadow-sm border border-amber-200 hover:border-amber-400">
                <span className="font-bold text-gray-800">যাত্রী (ডেমো)</span>
                <span className="text-gray-600">{DEMO_PASSENGER.phone} / PIN {DEMO_PASSENGER.pin}</span>
              </button>
              {DEMO_STAFF.map((d) => (
                <button key={d.email} type="button"
                  onClick={() => { setTab("staff"); setEmail(d.email); setPassword(d.password); setServerError(""); }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-left text-sm shadow-sm border border-amber-200 hover:border-amber-400">
                  <span className="font-bold text-gray-800">{d.label}</span>
                  <span className="text-gray-600">{d.email} / {d.password}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<p className="py-16 text-center text-gray-500">লোড হচ্ছে…</p>}><LoginInner /></Suspense>;
}

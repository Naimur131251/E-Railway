"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, FlaskConical } from "lucide-react";
import { apiPost } from "@/lib/api";
import type { User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { inputCls, labelCls, hintCls, btnPrimary, cardCls, FieldError } from "@/components/ui";

const DEMO = [
  { label: "অ্যাডমিন", email: "admin@erailway.bd", password: "Admin123" },
  { label: "অপারেটর", email: "operator@erailway.bd", password: "Operator123" },
  { label: "যাত্রী (ডেমো)", email: "demo@erailway.bd", password: "Demo1234" },
];

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "";
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const showDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== "false";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "সঠিক ইমেইল ঠিকানা লিখুন (যেমন: name@gmail.com)।";
    if (password.length < 6) errs.password = "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError("");
    try {
      const data = await apiPost<{ user: User }>("/api/auth/login", { email: email.trim(), password });
      setUser(data.user);
      router.push(next || (data.user.role === "passenger" ? "/my-bookings" : "/admin"));
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "লগইন করা যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className={`${cardCls} p-6 sm:p-8`}>
        <h1 className="text-2xl font-extrabold text-gray-900">লগইন করুন</h1>
        <p className="mt-1 text-sm text-gray-600">টিকিট কাটতে ও আপনার বুকিং দেখতে অ্যাকাউন্টে লগইন করুন।</p>
        {next && <p className="mt-3 rounded-xl bg-green-50 border border-green-100 px-4 py-2.5 text-sm font-semibold text-green-900">লগইন হলেই আপনি যেখানে ছিলেন সেখানেই ফিরে যাবেন — আসন বাছাই হারাবে না।</p>}

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className={labelCls}>ইমেইল</label>
            <input id="email" type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
            <p className={hintCls}>রেজিস্ট্রেশনের সময় যে ইমেইল দিয়েছিলেন</p>
            <FieldError>{errors.email}</FieldError>
          </div>
          <div>
            <label htmlFor="password" className={labelCls}>পাসওয়ার্ড</label>
            <input id="password" type="password" autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <FieldError>{errors.password}</FieldError>
          </div>
          {serverError && <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{serverError}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-3`}>
            <LogIn size={18} /> {busy ? "লগইন হচ্ছে…" : "লগইন করুন"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          অ্যাকাউন্ট নেই?{" "}
          <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-[#006a4e] hover:underline">নতুন অ্যাকাউন্ট খুলুন</Link>
        </p>

        {showDemo && (
          <div className="mt-6 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
            <p className="flex items-center gap-2 font-extrabold text-amber-900"><FlaskConical size={18} /> ডেমো অ্যাকাউন্ট (শুধু টেস্টের জন্য)</p>
            <p className="mt-1 text-xs text-amber-800">যেকোনো একটিতে ক্লিক করলেই ইমেইল-পাসওয়ার্ড বসে যাবে, তারপর “লগইন করুন” চাপুন।</p>
            <div className="mt-3 space-y-2">
              {DEMO.map((d) => (
                <button key={d.email} type="button" onClick={() => { setEmail(d.email); setPassword(d.password); setServerError(""); }}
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

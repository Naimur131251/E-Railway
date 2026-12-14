"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus } from "lucide-react";
import { apiPost } from "@/lib/api";
import type { User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { inputCls, labelCls, hintCls, btnPrimary, cardCls, FieldError } from "@/components/ui";

function RegisterInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "";
  const { setUser } = useAuth();
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 3) errs.name = "আপনার পুরো নাম লিখুন।";
    if (!/^01\d{9}$/.test(form.phone.trim())) errs.phone = "১১ ডিজিটের মোবাইল নম্বর লিখুন, 01 দিয়ে শুরু (যেমন: 01712345678)।";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "সঠিক ইমেইল ঠিকানা লিখুন (যেমন: name@gmail.com)।";
    if (form.password.length < 6) errs.password = "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    if (form.confirm !== form.password) errs.confirm = "দুইবার লেখা পাসওয়ার্ড মিলছে না। আবার লিখুন।";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError("");
    try {
      const data = await apiPost<{ user: User }>("/api/auth/register", {
        name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), password: form.password,
      });
      setUser(data.user);
      router.push(next || "/my-bookings");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "অ্যাকাউন্ট খোলা যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className={`${cardCls} p-6 sm:p-8`}>
        <h1 className="text-2xl font-extrabold text-gray-900">নতুন অ্যাকাউন্ট খুলুন</h1>
        <p className="mt-1 text-sm text-gray-600">একবার অ্যাকাউন্ট খুললেই প্রতিবার সহজে টিকিট কাটতে পারবেন। মাত্র এক মিনিট লাগবে।</p>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="name" className={labelCls}>পুরো নাম</label>
            <input id="name" autoComplete="name" className={inputCls} value={form.name} onChange={set("name")} placeholder="যেমন: মোঃ রাহিম উদ্দিন" />
            <p className={hintCls}>জাতীয় পরিচয়পত্রে (NID) যেভাবে আছে সেভাবে লিখুন</p>
            <FieldError>{errors.name}</FieldError>
          </div>
          <div>
            <label htmlFor="phone" className={labelCls}>মোবাইল নম্বর</label>
            <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" className={inputCls} value={form.phone} onChange={set("phone")} placeholder="01712345678" maxLength={11} />
            <p className={hintCls}>১১ ডিজিট, 01 দিয়ে শুরু — টিকিটের তথ্য এই নম্বরে যাবে</p>
            <FieldError>{errors.phone}</FieldError>
          </div>
          <div>
            <label htmlFor="email" className={labelCls}>ইমেইল</label>
            <input id="email" type="email" autoComplete="email" className={inputCls} value={form.email} onChange={set("email")} placeholder="name@gmail.com" />
            <p className={hintCls}>লগইন করতে এই ইমেইলটাই লাগবে</p>
            <FieldError>{errors.email}</FieldError>
          </div>
          <div>
            <label htmlFor="password" className={labelCls}>পাসওয়ার্ড</label>
            <input id="password" type="password" autoComplete="new-password" className={inputCls} value={form.password} onChange={set("password")} placeholder="কমপক্ষে ৬ অক্ষর" />
            <FieldError>{errors.password}</FieldError>
          </div>
          <div>
            <label htmlFor="confirm" className={labelCls}>পাসওয়ার্ড আবার লিখুন</label>
            <input id="confirm" type="password" autoComplete="new-password" className={inputCls} value={form.confirm} onChange={set("confirm")} placeholder="একই পাসওয়ার্ড আবার" />
            <FieldError>{errors.confirm}</FieldError>
          </div>
          {serverError && <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{serverError}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-3`}>
            <UserPlus size={18} /> {busy ? "অ্যাকাউন্ট খোলা হচ্ছে…" : "অ্যাকাউন্ট খুলুন"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          আগেই অ্যাকাউন্ট আছে?{" "}
          <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-[#006a4e] hover:underline">লগইন করুন</Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<p className="py-16 text-center text-gray-500">লোড হচ্ছে…</p>}><RegisterInner /></Suspense>;
}

"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus, Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthProvider";
import { inputCls, labelCls, hintCls, btnPrimary, cardCls, FieldError } from "@/components/ui";

function RegisterInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "";
  const { setUser, refresh } = useAuth();
  const [form, setForm] = useState({ name: "", phone: "", pin: "", confirm: "", recoveryEmail: "" });
  const [showPin, setShowPin] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const phone = form.phone.trim();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 3) errs.name = "আপনার পুরো নাম লিখুন।";
    if (!/^01[3-9]\d{8}$/.test(phone))
      errs.phone = "১১ ডিজিটের মোবাইল নম্বর লিখুন, 01 দিয়ে শুরু (যেমন: 01712345678)।";
    if (!/^\d{4}$/.test(form.pin)) errs.pin = "৪ ডিজিটের পিন দিন (শুধু সংখ্যা)।";
    if (["0000", "1234", "1111"].includes(form.pin))
      errs.pin = "এই পিনটি খুব সহজ — অন্য একটি ৪ ডিজিটের পিন বেছে নিন।";
    if (form.confirm !== form.pin) errs.confirm = "দুইবার লেখা পিন মিলছে না। আবার লিখুন।";
    const recoveryEmail = form.recoveryEmail.trim().toLowerCase();
    if (recoveryEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail))
      errs.recoveryEmail = "সঠিক ইমেইল ঠিকানা লিখুন, অথবা ঘরটি খালি রাখুন।";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError("");
    try {
      const { data, error } = await authClient.signUp.email({
        name: form.name.trim(),
        // Passenger has no email: internal synthetic email from phone.
        email: `${phone}@passenger.erailway.local`,
        password: form.pin,
        phoneNumber: phone,
        ...(recoveryEmail ? { recoveryEmail } : {}),
      });
      if (error || !data?.user) {
        const msg = error?.message || "";
        throw new Error(
          /exist|already|unique/i.test(msg)
            ? "এই মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে। লগইন করুন।"
            : "অ্যাকাউন্ট খোলা যায়নি। আবার চেষ্টা করুন।",
        );
      }
      setUser({
        id: data.user.id, name: data.user.name, phone, email: "", role: "passenger",
      });
      await refresh().catch(() => {});
      router.push(next || "/my-bookings");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "অ্যাকাউন্ট খোলা যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  const pinField = (
    id: "pin" | "confirm", label: string, placeholder: string,
  ) => (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="relative">
        <input id={id} type={showPin ? "text" : "password"} inputMode="numeric"
          autoComplete="new-password" className={`${inputCls} pr-11 tracking-[0.5em]`}
          value={form[id]} maxLength={4} placeholder={placeholder}
          onChange={(e) => setForm({ ...form, [id]: e.target.value.replace(/\D/g, "") })} />
        <button type="button" aria-label={showPin ? "পিন লুকান" : "পিন দেখুন"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
          onClick={() => setShowPin((v) => !v)}>
          {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <FieldError>{errors[id]}</FieldError>
    </div>
  );

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className={`${cardCls} p-6 sm:p-8`}>
        <h1 className="text-2xl font-extrabold text-gray-900">নতুন অ্যাকাউন্ট খুলুন</h1>
        <p className="mt-1 text-sm text-gray-600">
          শুধু মোবাইল নম্বর আর ৪ ডিজিটের পিন দিয়েই অ্যাকাউন্ট খুলুন। এক মিনিটেই হয়ে যাবে।
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="name" className={labelCls}>পুরো নাম</label>
            <input id="name" autoComplete="name" className={inputCls} value={form.name}
              onChange={set("name")} placeholder="যেমন: মোঃ রাহিম উদ্দিন" />
            <p className={hintCls}>জাতীয় পরিচয়পত্রে (NID) যেভাবে আছে সেভাবে লিখুন</p>
            <FieldError>{errors.name}</FieldError>
          </div>
          <div>
            <label htmlFor="phone" className={labelCls}>মোবাইল নম্বর</label>
            <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" className={inputCls}
              value={form.phone} maxLength={11} placeholder="01712345678"
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} />
            <p className={hintCls}>১১ ডিজিট, 01 দিয়ে শুরু — এই নম্বর দিয়েই লগইন করবেন</p>
            <FieldError>{errors.phone}</FieldError>
          </div>
          {pinField("pin", "৪ ডিজিটের পিন বেছে নিন", "••••")}
          {pinField("confirm", "পিন আবার লিখুন", "একই পিন আবার")}
          <div>
            <label htmlFor="recoveryEmail" className={labelCls}>PIN ফেরত পাওয়ার ইমেইল (ঐচ্ছিক)</label>
            <input id="recoveryEmail" type="email" autoComplete="email" className={inputCls}
              value={form.recoveryEmail} onChange={set("recoveryEmail")} placeholder="you@gmail.com" />
            <p className={hintCls}>পিন ভুলে গেলে এই ইমেইলে কোড পাঠিয়ে নতুন পিন সেট করতে পারবেন। লগইন মোবাইল নম্বর দিয়েই হবে।</p>
            <FieldError>{errors.recoveryEmail}</FieldError>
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

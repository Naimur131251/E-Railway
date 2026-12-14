"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, MailCheck, Eye, EyeOff } from "lucide-react";
import { inputCls, labelCls, hintCls, btnPrimary, cardCls, FieldError } from "@/components/ui";

/**
 * /forgot-pin — passenger PIN recovery.
 * Step 1: mobile number -> OTP emailed to the recovery email given at
 * registration. Step 2: OTP + new PIN -> back to /login.
 * No recovery email on the account? Admin can reset the PIN instead.
 */
function ForgotPinInner() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^01[3-9]\d{8}$/.test(phone.trim()))
      errs.phone = "১১ ডিজিটের মোবাইল নম্বর লিখুন, 01 দিয়ে শুরু (যেমন: 01712345678)।";
    setErrors(errs);
    if (Object.keys(errs).length || cooldown > 0) return;
    setBusy(true); setServerError("");
    try {
      const res = await fetch("/api/forgot-pin/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === "OTP_COOLDOWN" && data.retryAfterSeconds) {
          setCooldown(Number(data.retryAfterSeconds));
          setStep(2);
        }
        throw new Error(data.error || "কোড পাঠানো যায়নি। আবার চেষ্টা করুন।");
      }
      setNotice(data.message || "কোড পাঠানো হয়েছে। ইমেইল চেক করুন।");
      setCooldown(60);
      setStep(2);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "কোড পাঠানো যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  async function resetPin(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^\d{6}$/.test(otp)) errs.otp = "ইমেইলে পাওয়া ৬ ডিজিটের কোডটি লিখুন।";
    if (!/^\d{4}$/.test(pin)) errs.pin = "৪ ডিজিটের নতুন পিন দিন (শুধু সংখ্যা)।";
    if (["0000", "1234", "1111"].includes(pin))
      errs.pin = "এই পিনটি খুব সহজ — অন্য একটি ৪ ডিজিটের পিন বেছে নিন।";
    if (confirm !== pin) errs.confirm = "দুইবার লেখা পিন মিলছে না। আবার লিখুন।";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError("");
    try {
      const res = await fetch("/api/forgot-pin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone.trim(), otp, newPin: pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "পিন বদলানো যায়নি। আবার চেষ্টা করুন।");
      router.push("/login?reset=1");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "পিন বদলানো যায়নি। আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  const pinField = (
    id: "pin" | "confirm", label: string, value: string,
    setValue: (v: string) => void,
  ) => (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="relative">
        <input id={id} type={showPin ? "text" : "password"} inputMode="numeric"
          autoComplete="new-password" className={`${inputCls} pr-11 tracking-[0.5em]`}
          value={value} maxLength={4} placeholder="••••"
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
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
        <h1 className="text-2xl font-extrabold text-gray-900">পিন ভুলে গেছেন?</h1>
        <p className="mt-1 text-sm text-gray-600">
          {step === 1
            ? "আপনার মোবাইল নম্বর দিন — রেজিস্ট্রেশনের সময় দেওয়া ইমেইলে ৬ ডিজিটের কোড পাঠানো হবে।"
            : "ইমেইলে পাওয়া কোড আর নতুন পিন দিয়ে পিন বদলে নিন।"}
        </p>

        {notice && step === 2 && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-2.5 text-sm font-semibold text-green-900">
            <MailCheck size={18} className="mt-0.5 shrink-0" /> {notice}
          </p>
        )}

        {step === 1 ? (
          <form onSubmit={requestCode} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="phone" className={labelCls}>মোবাইল নম্বর</label>
              <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" className={inputCls}
                value={phone} maxLength={11} placeholder="01712345678"
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
              <p className={hintCls}>রেজিস্ট্রেশনের সময় যে নম্বর দিয়েছিলেন</p>
              <FieldError>{errors.phone}</FieldError>
            </div>
            {serverError && <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{serverError}</p>}
            <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-3`}>
              <KeyRound size={18} /> {busy ? "কোড পাঠানো হচ্ছে…" : "ইমেইলে কোড পাঠান"}
            </button>
            <p className="text-center text-xs text-gray-500">
              রেজিস্ট্রেশনের সময় ইমেইল না দিয়ে থাকলে কোড পাওয়া যাবে না — তখন অ্যাডমিনের সাথে যোগাযোগ করুন, অ্যাডমিন নতুন পিন সেট করে দিতে পারবেন।
            </p>
          </form>
        ) : (
          <form onSubmit={resetPin} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="otp" className={labelCls}>৬ ডিজিটের কোড</label>
              <input id="otp" inputMode="numeric" autoComplete="one-time-code"
                className={`${inputCls} tracking-[0.4em] text-center text-lg font-bold`}
                value={otp} maxLength={6} placeholder="••••••"
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
              <p className={hintCls}>কোডটি ১০ মিনিট পর্যন্ত কাজ করবে</p>
              <FieldError>{errors.otp}</FieldError>
            </div>
            {pinField("pin", "নতুন ৪ ডিজিটের পিন", pin, setPin)}
            {pinField("confirm", "নতুন পিন আবার লিখুন", confirm, setConfirm)}
            {serverError && <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{serverError}</p>}
            <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-3`}>
              <KeyRound size={18} /> {busy ? "পিন বদলানো হচ্ছে…" : "নতুন পিন সেট করুন"}
            </button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" className="font-bold text-gray-600 hover:underline"
                onClick={() => { setStep(1); setServerError(""); setNotice(""); }}>
                নম্বর বদলাবো
              </button>
              <button type="button" disabled={busy || cooldown > 0}
                className="font-bold text-[#006a4e] hover:underline disabled:text-gray-400 disabled:no-underline"
                onClick={() => requestCode()}>
                {cooldown > 0 ? `আবার কোড পাঠান (${cooldown} সেকেন্ড)` : "আবার কোড পাঠান"}
              </button>
            </div>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-gray-600">
          পিন মনে পড়েছে?{" "}
          <Link href="/login" className="font-bold text-[#006a4e] hover:underline">লগইন করুন</Link>
        </p>
      </div>
    </div>
  );
}

export default function ForgotPinPage() {
  return <Suspense fallback={<p className="py-16 text-center text-gray-500">লোড হচ্ছে…</p>}><ForgotPinInner /></Suspense>;
}

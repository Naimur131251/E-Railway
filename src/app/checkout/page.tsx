"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Timer, TrainFront, Armchair } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import type { Availability, Booking, SelectedSeat } from "@/lib/types";
import { formatDateBn, taka, toBn } from "@/lib/format";
import { Spinner, ErrorBox, cardCls, inputCls, labelCls, hintCls, btnPrimary, FieldError } from "@/components/ui";
import StepIndicator from "@/components/StepIndicator";
import { useAuth } from "@/components/AuthProvider";

function parseSeats(raw: string): SelectedSeat[] {
  if (!raw) return [];
  return raw.split(",").map((part) => {
    const [className, coach, seat] = part.split("|");
    return { className: className || "", coach: coach || "", seat: seat || "" };
  }).filter((s) => s.className && s.coach && s.seat);
}

function CheckoutInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const trainId = sp.get("trainId") || "", from = sp.get("from") || "", to = sp.get("to") || "", date = sp.get("date") || "";
  const seats = useMemo(() => parseSeats(sp.get("seats") || ""), [sp]);

  const [data, setData] = useState<Availability | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  // login guard
  useEffect(() => {
    if (!authLoading && !user) {
      const current = `/checkout?${sp.toString()}`;
      router.replace(`/login?next=${encodeURIComponent(current)}`);
    }
  }, [authLoading, user, router, sp]);

  useEffect(() => {
    if (user) { setName((v) => v || user.name); setPhone((v) => v || user.phone); }
  }, [user]);

  useEffect(() => {
    if (!trainId) return;
    const q = new URLSearchParams({ date, from, to });
    apiGet<Availability>(`/api/trains/${trainId}/availability?${q.toString()}`)
      .then(setData)
      .catch((e) => setLoadError(e instanceof Error ? e.message : "যাত্রার তথ্য লোড করা যায়নি।"));
  }, [trainId, date, from, to]);

  const fareOf = (className: string) => data?.classes.find((c) => c.name === className)?.fare || 0;
  const ticketFare = seats.reduce((sum, s) => sum + fareOf(s.className), 0);
  const serviceCharge = seats.length * 20;
  const total = ticketFare + serviceCharge;
  const seatPageUrl = `/trains/${trainId}/seats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}${seats[0] ? `&class=${encodeURIComponent(seats[0].className)}` : ""}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "যাত্রীর পুরো নাম লিখুন।";
    if (!/^01\d{9}$/.test(phone.trim())) errs.phone = "১১ ডিজিটের মোবাইল নম্বর লিখুন, 01 দিয়ে শুরু।";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError("");
    try {
      const { booking } = await apiPost<{ booking: Booking }>("/api/bookings", {
        trainId, date, from, to,
        passengerName: name.trim(), passengerPhone: phone.trim(), seats,
      });
      const pay = await apiPost<{ mode: string; redirectUrl: string; booking: Booking }>("/api/payments/init", { bookingId: booking.id });
      if (pay.mode === "demo") router.push(pay.redirectUrl);
      else window.location.href = pay.redirectUrl;
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "বুকিং করা যায়নি। আবার চেষ্টা করুন।");
      setBusy(false);
    }
  }

  if (authLoading || !user) return <div className="mx-auto max-w-5xl px-4"><StepIndicator current={3} /><Spinner text="লগইন যাচাই করা হচ্ছে…" /></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-4">
      <StepIndicator current={3} />
      <h1 className="text-2xl font-extrabold text-gray-900">যাত্রীর তথ্য দিন</h1>
      <p className="mt-1 text-gray-600">টিকিটে যে নাম ও নম্বর থাকবে সেটি লিখুন। তারপর পেমেন্টের ধাপে যাবেন।</p>

      {seats.length === 0 ? (
        <div className={`${cardCls} mt-6 p-8 text-center`}>
          <Armchair className="mx-auto text-gray-400" size={40} />
          <h2 className="mt-3 text-xl font-extrabold">কোনো আসন বেছে নেওয়া হয়নি</h2>
          <p className="mt-2 text-gray-600">আগে ট্রেন খুঁজে আসন বেছে নিন, তারপর এই ধাপে আসুন।</p>
          <Link href="/" className="mt-5 inline-block rounded-xl bg-[#006a4e] px-5 py-2.5 font-bold text-white hover:bg-[#00543e]">ট্রেন খুঁজুন</Link>
        </div>
      ) : loadError ? (
        <div className="mt-6"><ErrorBox message={loadError} onRetry={() => window.location.reload()} /></div>
      ) : !data ? (
        <Spinner text="যাত্রার তথ্য লোড হচ্ছে…" />
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_360px]">
          <form onSubmit={submit} className={`${cardCls} h-fit p-6`} noValidate>
            <h2 className="text-lg font-extrabold text-gray-900">যাত্রীর তথ্য</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="pname" className={labelCls}>যাত্রীর পুরো নাম</label>
                <input id="pname" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: মোঃ রাহিম উদ্দিন" />
                <p className={hintCls}>NID-তে থাকা নামের সাথে মিলিয়ে লিখুন — স্টেশনে যাচাই হতে পারে</p>
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <label htmlFor="pphone" className={labelCls}>যাত্রীর মোবাইল নম্বর</label>
                <input id="pphone" type="tel" inputMode="numeric" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01712345678" maxLength={11} />
                <p className={hintCls}>টিকিট ও যাত্রা-সংক্রান্ত তথ্য এই নম্বরে পাঠানো হবে</p>
                <FieldError>{errors.phone}</FieldError>
              </div>
            </div>

            <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm font-semibold text-amber-900">
              <Timer size={18} className="mt-0.5 shrink-0" />
              বুকিং করলে আপনার আসন ১০ মিনিট hold থাকবে। এই সময়ের মধ্যে পেমেন্ট শেষ করুন, না হলে আসন ছেড়ে দেওয়া হবে।
            </p>

            {serverError && (
              <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-800">
                {serverError}
                <Link href={seatPageUrl} className="mt-1 block font-bold text-[#006a4e] underline">আসন বাছাই পেজে ফিরে অন্য আসন বেছে নিন →</Link>
              </div>
            )}

            <button type="submit" disabled={busy} className={`${btnPrimary} mt-6 w-full py-3.5 text-base`}>
              {busy ? "বুকিং হচ্ছে, অপেক্ষা করুন…" : <>বুকিং করে পেমেন্টে যান <ArrowRight size={18} /></>}
            </button>
          </form>

          <aside className={`${cardCls} h-fit p-6 lg:sticky lg:top-24`}>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-gray-900"><TrainFront size={20} className="text-[#006a4e]" /> যাত্রার সারসংক্ষেপ</h2>
            <p className="mt-3 font-bold text-gray-900">{data.train.name} <span className="text-sm font-semibold text-gray-500">(ট্রেন নং {toBn(data.train.number)})</span></p>
            <p className="mt-1 text-sm text-gray-700">{data.from.nameBn} ({data.from.time}) → {data.to.nameBn} ({data.to.time})</p>
            <p className="text-sm text-gray-600">{formatDateBn(data.date)}</p>

            <ul className="mt-4 space-y-2">
              {seats.map((s) => (
                <li key={`${s.className}|${s.coach}|${s.seat}`} className="flex items-center justify-between rounded-lg bg-green-50 border border-green-100 px-3 py-2 text-sm">
                  <span className="font-semibold">{s.className} • কোচ {s.coach} • আসন {s.seat}</span>
                  <span className="font-bold text-[#006a4e]">{taka(fareOf(s.className))}</span>
                </li>
              ))}
            </ul>
            <Link href={seatPageUrl} className="mt-2 inline-block text-sm font-bold text-[#006a4e] hover:underline">আসন বদলাতে চান?</Link>

            <dl className="mt-5 space-y-2 border-t border-dashed border-gray-200 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-gray-600">টিকিট ভাড়া ({toBn(seats.length)}টি আসন)</dt><dd className="font-semibold">{taka(ticketFare)}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-600">সার্ভিস চার্জ (আসনপ্রতি ৳২০)</dt><dd className="font-semibold">{taka(serviceCharge)}</dd></div>
              <div className="flex justify-between border-t border-gray-200 pt-3 text-base"><dt className="font-extrabold text-gray-900">সর্বমোট</dt><dd className="font-extrabold text-[#006a4e]">{taka(total)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-gray-500">পেমেন্টের ধাপে bKash / Nagad / Rocket / কার্ড বেছে নিতে পারবেন। এর বাইরে আর কোনো খরচ নেই।</p>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return <Suspense fallback={<Spinner text="লোড হচ্ছে…" />}><CheckoutInner /></Suspense>;
}

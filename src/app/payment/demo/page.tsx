"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FlaskConical, Timer, CreditCard, Smartphone, TicketCheck, XCircle, RotateCcw } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import type { Booking } from "@/lib/types";
import { formatDateBn, taka, toBn } from "@/lib/format";
import { Spinner, ErrorBox, cardCls, btnPrimary, btnOutline } from "@/components/ui";
import StepIndicator from "@/components/StepIndicator";

const METHODS = [
  { id: "bkash", label: "bKash", desc: "বিকাশ মোবাইল ব্যাংকিং", icon: Smartphone },
  { id: "nagad", label: "Nagad", desc: "নগদ মোবাইল ব্যাংকিং", icon: Smartphone },
  { id: "card", label: "Card", desc: "ডেবিট / ক্রেডিট কার্ড", icon: CreditCard },
];

function useCountdown(target?: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!target) { setLeft(null); return; }
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(target).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);
  return left;
}

function DemoInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const bookingId = sp.get("bookingId") || "";
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("bkash");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const left = useCountdown(booking?.holdExpiresAt);
  const expired = left !== null && left <= 0 && booking?.status !== "confirmed";

  useEffect(() => {
    if (!bookingId) { setError("বুকিং আইডি পাওয়া যায়নি। “আমার টিকিট” থেকে আবার চেষ্টা করুন।"); return; }
    apiGet<{ booking: Booking }>(`/api/bookings/${bookingId}`)
      .then((d) => setBooking(d.booking))
      .catch((e) => setError(e instanceof Error ? e.message : "বুকিংয়ের তথ্য লোড করা যায়নি।"));
  }, [bookingId]);

  async function confirm(result: "success" | "fail") {
    setBusy(true);
    try {
      const { booking: updated } = await apiPost<{ booking: Booking }>("/api/payments/demo/confirm", { bookingId, method, result });
      if (result === "success") router.push(`/ticket/${updated.id}`);
      else { setBooking(updated); setFailed(true); setBusy(false); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "পেমেন্ট সম্পন্ন করা যায়নি।");
      setBusy(false);
    }
  }

  const mm = left !== null ? String(Math.floor(left / 60)).padStart(2, "0") : "--";
  const ss = left !== null ? String(left % 60).padStart(2, "0") : "--";

  return (
    <div className="mx-auto max-w-2xl px-4 pb-4">
      <StepIndicator current={4} />
      <div className="flex items-start gap-3 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-4">
        <FlaskConical className="mt-0.5 shrink-0 text-amber-700" size={24} />
        <div>
          <p className="font-extrabold text-amber-900">ডেমো পেমেন্ট — আসল টাকা কাটবে না</p>
          <p className="text-sm text-amber-800">SSLCommerz key বসালে আসল পেমেন্ট চালু হবে। এখন টেস্টের জন্য নিচের বাটনে ক্লিক করলেই পেমেন্ট সম্পন্ন ধরা হবে।</p>
        </div>
      </div>

      <div className="mt-5">
        {error && !booking ? <ErrorBox message={error} onRetry={() => window.location.reload()} />
        : !booking ? <Spinner text="বুকিংয়ের তথ্য লোড হচ্ছে…" />
        : booking.status === "confirmed" ? (
          <div className={`${cardCls} p-8 text-center`}>
            <TicketCheck className="mx-auto text-[#006a4e]" size={48} />
            <h1 className="mt-3 text-2xl font-extrabold">এই টিকিটের পেমেন্ট আগেই হয়ে গেছে</h1>
            <p className="mt-2 text-gray-600">PNR: <strong>{booking.pnr}</strong> — টিকিটটি দেখতে নিচের বাটনে ক্লিক করুন।</p>
            <Link href={`/ticket/${booking.id}`} className={`${btnPrimary} mt-5`}>আমার টিকিট দেখুন</Link>
          </div>
        ) : expired || booking.status === "expired" || booking.status === "cancelled" ? (
          <div className={`${cardCls} p-8 text-center`}>
            <Timer className="mx-auto text-[#d92323]" size={48} />
            <h1 className="mt-3 text-2xl font-extrabold">আসন hold-এর সময় শেষ হয়ে গেছে</h1>
            <p className="mt-2 text-gray-600">১০ মিনিটের মধ্যে পেমেন্ট না হওয়ায় আসনগুলো ছেড়ে দেওয়া হয়েছে। চিন্তা নেই — আবার খুঁজে নতুন করে বুকিং করুন।</p>
            <Link href="/" className={`${btnPrimary} mt-5`}>আবার ট্রেন খুঁজুন</Link>
          </div>
        ) : failed ? (
          <div className={`${cardCls} p-8 text-center`}>
            <XCircle className="mx-auto text-[#d92323]" size={48} />
            <h1 className="mt-3 text-2xl font-extrabold">পেমেন্ট ব্যর্থ হয়েছে</h1>
            <p className="mt-2 text-gray-600">কোনো টাকা কাটা হয়নি। আসন hold-এর সময় বাকি থাকলে আবার পেমেন্টের চেষ্টা করতে পারবেন।</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button onClick={() => setFailed(false)} className={btnPrimary}><RotateCcw size={17} /> আবার পেমেন্ট করুন</button>
              <Link href="/my-bookings" className={btnOutline}>আমার টিকিট</Link>
            </div>
          </div>
        ) : (
          <div className={`${cardCls} p-6`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-gray-900">পেমেন্ট করুন</h1>
                <p className="mt-1 text-sm text-gray-600">{booking.trainName} • {booking.from.nameBn} → {booking.to.nameBn} • {formatDateBn(booking.date)}</p>
                <p className="text-sm text-gray-600">PNR: <strong>{booking.pnr}</strong> • আসন: {booking.seats.map((s) => `${s.coach}-${s.seat}`).join(", ")}</p>
              </div>
              {left !== null && (
                <div className={`rounded-xl px-3.5 py-2 text-center ${left < 120 ? "bg-red-50 text-[#d92323]" : "bg-green-50 text-[#006a4e]"}`}>
                  <p className="flex items-center gap-1 text-xs font-bold"><Timer size={13} /> আসন hold বাকি</p>
                  <p className="text-xl font-extrabold tabular-nums">{toBn(mm)}:{toBn(ss)}</p>
                </div>
              )}
            </div>

            <dl className="mt-5 space-y-2 rounded-xl bg-[#f4f7f2] p-4 text-sm">
              <div className="flex justify-between"><dt className="text-gray-600">টিকিট ভাড়া</dt><dd className="font-semibold">{taka(booking.fare.ticketFare)}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-600">সার্ভিস চার্জ</dt><dd className="font-semibold">{taka(booking.fare.serviceCharge)}</dd></div>
              <div className="flex justify-between border-t border-gray-200 pt-2 text-base"><dt className="font-extrabold">সর্বমোট পরিশোধ</dt><dd className="font-extrabold text-[#006a4e]">{taka(booking.fare.total)}</dd></div>
            </dl>

            <p className="mt-6 font-bold text-gray-900">পেমেন্ট মাধ্যম বেছে নিন</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {METHODS.map((m) => (
                <label key={m.id} className={`cursor-pointer rounded-xl border-2 p-4 text-center transition ${method === m.id ? "border-[#006a4e] bg-green-50" : "border-gray-200 bg-white hover:border-green-300"}`}>
                  <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="sr-only" />
                  <m.icon className="mx-auto text-[#006a4e]" size={26} />
                  <span className="mt-2 block font-extrabold text-gray-900">{m.label}</span>
                  <span className="block text-xs text-gray-500">{m.desc}</span>
                </label>
              ))}
            </div>

            {error && <p className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{error}</p>}

            <button onClick={() => confirm("success")} disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#006a4e] px-6 py-3.5 text-lg font-extrabold text-white hover:bg-[#00543e] disabled:opacity-50">
              {busy ? "পেমেন্ট হচ্ছে…" : `${taka(booking.fare.total)} পেমেন্ট করুন`}
            </button>
            <button onClick={() => confirm("fail")} disabled={busy} className="mt-3 w-full text-center text-sm font-semibold text-gray-500 underline hover:text-[#d92323] disabled:opacity-50">
              পেমেন্ট ব্যর্থ সিমুলেশন (টেস্টের জন্য)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DemoPaymentPage() {
  return <Suspense fallback={<Spinner text="লোড হচ্ছে…" />}><DemoInner /></Suspense>;
}

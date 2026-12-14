"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Printer, TrainFront, ArrowRight, Ban, Ticket, Info } from "lucide-react";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import type { Booking } from "@/lib/types";
import { formatDateBn, taka, toBn } from "@/lib/format";
import { Spinner, ErrorBox, StatusBadge, btnPrimary, btnOutline } from "@/components/ui";
import StepIndicator from "@/components/StepIndicator";
import { useAuth } from "@/components/AuthProvider";

export default function TicketPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setError("");
    apiGet<{ booking: Booking }>(`/api/bookings/${params.id}`)
      .then((d) => setBooking(d.booking))
      .catch((e) => setError(e instanceof Error ? e.message : "টিকিট লোড করা যায়নি।"));
  }, [params.id]);

  useEffect(() => {
    if (!authLoading && !user) router.replace(`/login?next=${encodeURIComponent(`/ticket/${params.id}`)}`);
    else if (user) load();
  }, [authLoading, user, load, router, params.id]);

  async function cancel() {
    setBusy(true);
    try {
      const { booking: updated } = await apiPatch<{ booking: Booking }>(`/api/bookings/${params.id}/cancel`);
      setBooking(updated);
      setConfirmCancel(false);
      setNotice("টিকিটটি বাতিল করা হয়েছে। রিফান্ড প্রযোজ্য হলে রেলওয়ের নিয়ম অনুযায়ী পেমেন্ট মাধ্যমে ফেরত যাবে।");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "বাতিল করা যায়নি।");
    } finally { setBusy(false); }
  }

  async function payNow() {
    setBusy(true);
    try {
      const pay = await apiPost<{ mode: string; redirectUrl: string }>("/api/payments/init", { bookingId: params.id });
      if (pay.mode === "demo") router.push(pay.redirectUrl);
      else window.location.href = pay.redirectUrl;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "পেমেন্ট শুরু করা যায়নি।");
      setBusy(false);
    }
  }

  const cancellable = booking && (booking.status === "confirmed" || booking.status === "pending_payment" || booking.status === "pending");

  return (
    <div className="mx-auto max-w-3xl px-4 pb-4">
      <div className="print:hidden"><StepIndicator current={5} /></div>
      {authLoading || (!booking && !error) ? <Spinner text="টিকিট লোড হচ্ছে…" />
      : error ? <ErrorBox message={error} onRetry={load} />
      : booking && (
        <>
          {notice && <p className="mb-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 font-semibold text-green-900 print:hidden">{notice}</p>}

          <div className="overflow-hidden rounded-2xl bg-white shadow-md border border-gray-200 print:shadow-none print:border-gray-400">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#006a4e] px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#006a4e]"><TrainFront size={20} /></span>
                <div className="leading-tight">
                  <p className="font-extrabold">E-Railway</p>
                  <p className="text-xs text-green-100">বাংলাদেশ রেলওয়ে ই-টিকিট</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-green-100">PNR নম্বর</p>
                <p className="text-2xl font-extrabold tracking-wider">{booking.pnr}</p>
              </div>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-xl font-extrabold text-gray-900">{booking.trainName}</h1>
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">ট্রেন নং {toBn(booking.trainNumber)}</span>
                <StatusBadge status={booking.status} />
              </div>
              <p className="mt-1 font-semibold text-gray-700">{formatDateBn(booking.date)}</p>

              <div className="mt-5 flex items-center gap-4 rounded-xl bg-[#f4f7f2] p-4">
                <div className="min-w-0">
                  <p className="text-2xl font-extrabold">{booking.from.time}</p>
                  <p className="font-bold text-gray-800">{booking.from.nameBn}</p>
                  <p className="text-sm text-gray-500">{booking.from.name}</p>
                </div>
                <div className="flex flex-1 items-center gap-1 text-[#006a4e]">
                  <span className="h-2 w-2 rounded-full bg-[#006a4e]" /><span className="h-0.5 flex-1 bg-green-300" /><ArrowRight size={18} />
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-2xl font-extrabold">{booking.to.time}</p>
                  <p className="font-bold text-gray-800">{booking.to.nameBn}</p>
                  <p className="text-sm text-gray-500">{booking.to.name}</p>
                </div>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <h2 className="font-extrabold text-gray-900">আসনসমূহ</h2>
                  <table className="mt-2 w-full text-sm">
                    <thead><tr className="border-b border-gray-200 text-left text-gray-500"><th className="py-1.5 pr-2 font-semibold">ক্লাস</th><th className="py-1.5 pr-2 font-semibold">কোচ</th><th className="py-1.5 font-semibold">আসন</th></tr></thead>
                    <tbody>
                      {booking.seats.map((s) => (
                        <tr key={`${s.className}|${s.coach}|${s.seat}`} className="border-b border-gray-100">
                          <td className="py-2 pr-2 font-semibold">{s.className}</td><td className="py-2 pr-2">{s.coach}</td><td className="py-2 font-extrabold text-[#006a4e]">{s.seat}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <h2 className="font-extrabold text-gray-900">যাত্রীর তথ্য</h2>
                  <dl className="mt-2 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-3"><dt className="text-gray-500">নাম</dt><dd className="font-bold text-right">{booking.passengerName}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-gray-500">মোবাইল</dt><dd className="font-semibold">{toBn(booking.passengerPhone)}</dd></div>
                    {booking.paymentMethod && <div className="flex justify-between gap-3"><dt className="text-gray-500">পেমেন্ট মাধ্যম</dt><dd className="font-semibold capitalize">{booking.paymentMethod}</dd></div>}
                  </dl>
                  <h2 className="mt-4 font-extrabold text-gray-900">ভাড়ার বিবরণ</h2>
                  <dl className="mt-2 space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt className="text-gray-500">টিকিট ভাড়া</dt><dd className="font-semibold">{taka(booking.fare.ticketFare)}</dd></div>
                    <div className="flex justify-between"><dt className="text-gray-500">সার্ভিস চার্জ</dt><dd className="font-semibold">{taka(booking.fare.serviceCharge)}</dd></div>
                    <div className="flex justify-between border-t border-dashed border-gray-200 pt-2 text-base"><dt className="font-extrabold">সর্বমোট</dt><dd className="font-extrabold text-[#006a4e]">{taka(booking.fare.total)}</dd></div>
                  </dl>
                </div>
              </div>

              <p className="mt-6 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-900">
                <Info size={17} className="mt-0.5 shrink-0" />
                ট্রেন ছাড়ার অন্তত ৩০ মিনিট আগে স্টেশনে পৌঁছান। সাথে জাতীয় পরিচয়পত্র (NID) ও এই টিকিট (প্রিন্ট বা ফোনে) রাখুন — PNR নম্বর দেখিয়েই যাত্রা করতে পারবেন।
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 print:hidden">
            <button onClick={() => window.print()} className={btnPrimary}><Printer size={17} /> টিকিট প্রিন্ট করুন</button>
            {(booking.status === "pending_payment" || booking.status === "pending") && (
              <button onClick={payNow} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#d92323] px-5 py-2.5 font-bold text-white hover:opacity-90 disabled:opacity-50">
                এখনই পেমেন্ট করুন
              </button>
            )}
            <Link href="/my-bookings" className={btnOutline}><Ticket size={17} /> আমার সব টিকিট</Link>
            {cancellable && !confirmCancel && (
              <button onClick={() => setConfirmCancel(true)} className="inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-5 py-2.5 font-bold text-[#d92323] hover:bg-red-50">
                <Ban size={17} /> টিকিট বাতিল করুন
              </button>
            )}
          </div>

          {confirmCancel && (
            <div className="mt-4 rounded-2xl border-2 border-red-200 bg-red-50 p-5 print:hidden">
              <h2 className="font-extrabold text-red-900">সত্যিই টিকিটটি বাতিল করবেন?</h2>
              <p className="mt-1 text-sm text-red-800">বাতিল করলে আসনগুলো ছেড়ে দেওয়া হবে এবং এই টিকিট দিয়ে আর যাত্রা করা যাবে না। রিফান্ড রেলওয়ের নিয়ম অনুযায়ী প্রযোজ্য হবে।</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={cancel} disabled={busy} className="rounded-xl bg-[#d92323] px-5 py-2.5 font-bold text-white hover:opacity-90 disabled:opacity-50">{busy ? "বাতিল হচ্ছে…" : "হ্যাঁ, বাতিল করুন"}</button>
                <button onClick={() => setConfirmCancel(false)} disabled={busy} className={btnOutline}>না, টিকিট রাখুন</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

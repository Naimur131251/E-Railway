"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ticket, Search, Ban, Eye, CreditCard } from "lucide-react";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import type { Booking } from "@/lib/types";
import { formatDateBn, taka, toBn } from "@/lib/format";
import { Spinner, ErrorBox, StatusBadge, cardCls, btnPrimary } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";

export default function MyBookingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setError("");
    apiGet<{ bookings: Booking[] }>("/api/bookings/my")
      .then((d) => setBookings(d.bookings || []))
      .catch((e) => setError(e instanceof Error ? e.message : "বুকিংয়ের তালিকা লোড করা যায়নি।"));
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.replace(`/login?next=${encodeURIComponent("/my-bookings")}`);
    else if (user) load();
  }, [authLoading, user, load, router]);

  async function cancel(id: string) {
    setBusyId(id);
    try {
      await apiPatch(`/api/bookings/${id}/cancel`);
      setConfirmId("");
      setNotice("টিকিটটি বাতিল করা হয়েছে।");
      load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "বাতিল করা যায়নি।");
    } finally { setBusyId(""); }
  }

  async function payNow(id: string) {
    setBusyId(id);
    try {
      const pay = await apiPost<{ mode: string; redirectUrl: string }>("/api/payments/init", { bookingId: id });
      if (pay.mode === "demo") router.push(pay.redirectUrl);
      else window.location.href = pay.redirectUrl;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "পেমেন্ট শুরু করা যায়নি।");
      setBusyId("");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-gray-900"><Ticket className="text-[#006a4e]" size={26} /> আমার টিকিট</h1>
      <p className="mt-1 text-gray-600">আপনার সব বুকিং এখানে পাবেন — টিকিট দেখুন, পেমেন্ট বাকি থাকলে শেষ করুন, দরকার হলে বাতিল করুন।</p>
      {notice && <p className="mt-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 font-semibold text-green-900">{notice}</p>}

      <div className="mt-6 space-y-4">
        {authLoading || (bookings === null && !error) ? (
          <><Spinner text="আপনার বুকিং লোড হচ্ছে…" />{[1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-white/70 border border-gray-100" />)}</>
        ) : error ? <ErrorBox message={error} onRetry={load} />
        : bookings && bookings.length === 0 ? (
          <div className={`${cardCls} p-10 text-center`}>
            <Ticket className="mx-auto text-gray-300" size={52} />
            <h2 className="mt-3 text-xl font-extrabold text-gray-900">এখনো কোনো টিকিট কাটা হয়নি</h2>
            <p className="mx-auto mt-2 max-w-md text-gray-600">প্রথম টিকিটটি কাটতে হোম পেজ থেকে রুট ও তারিখ বেছে ট্রেন খুঁজুন — মাত্র কয়েক মিনিট লাগবে।</p>
            <Link href="/" className={`${btnPrimary} mt-5`}><Search size={17} /> ট্রেন খুঁজুন</Link>
          </div>
        ) : bookings?.map((b) => {
          const pending = b.status === "pending_payment" || b.status === "pending";
          const cancellable = b.status === "confirmed" || pending;
          return (
            <article key={b.id} className={`${cardCls} p-5`}>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-[#006a4e] px-2.5 py-1 text-sm font-extrabold tracking-wide text-white">PNR {b.pnr}</span>
                <StatusBadge status={b.status} />
                <span className="ml-auto text-lg font-extrabold text-[#006a4e]">{taka(b.fare.total)}</span>
              </div>
              <h2 className="mt-3 font-extrabold text-gray-900">{b.trainName} <span className="text-sm font-semibold text-gray-500">(ট্রেন নং {toBn(b.trainNumber)})</span></h2>
              <p className="mt-0.5 text-gray-700">{b.from.nameBn} ({b.from.time}) → {b.to.nameBn} ({b.to.time})</p>
              <p className="text-sm text-gray-600">{formatDateBn(b.date)} • যাত্রী: {b.passengerName}</p>
              <p className="mt-2 flex flex-wrap gap-1.5">
                {b.seats.map((s) => (
                  <span key={`${s.className}|${s.coach}|${s.seat}`} className="rounded-full bg-green-50 border border-green-100 px-2.5 py-1 text-xs font-bold text-green-900">{s.className} • কোচ {s.coach} • আসন {s.seat}</span>
                ))}
              </p>

              {confirmId === b.id ? (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="font-bold text-red-900">সত্যিই এই টিকিটটি বাতিল করবেন?</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => cancel(b.id)} disabled={busyId === b.id} className="rounded-lg bg-[#d92323] px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">{busyId === b.id ? "বাতিল হচ্ছে…" : "হ্যাঁ, বাতিল করুন"}</button>
                    <button onClick={() => setConfirmId("")} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700">না, রাখুন</button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-dashed border-gray-200 pt-4">
                  <Link href={`/ticket/${b.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#006a4e] px-4 py-2 text-sm font-bold text-white hover:bg-[#00543e]"><Eye size={15} /> টিকিট দেখুন</Link>
                  {pending && (
                    <button onClick={() => payNow(b.id)} disabled={busyId === b.id} className="inline-flex items-center gap-1.5 rounded-lg bg-[#d92323] px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
                      <CreditCard size={15} /> {busyId === b.id ? "অপেক্ষা করুন…" : "এখনই পেমেন্ট করুন"}
                    </button>
                  )}
                  {cancellable && (
                    <button onClick={() => setConfirmId(b.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-bold text-[#d92323] hover:bg-red-50"><Ban size={15} /> বাতিল করুন</button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

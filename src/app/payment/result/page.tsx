"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Ban, Ticket, RotateCcw } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import type { Booking } from "@/lib/types";
import { Spinner, cardCls, btnPrimary, btnOutline } from "@/components/ui";
import StepIndicator from "@/components/StepIndicator";

function ResultInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const bookingId = sp.get("bookingId") || "";
  const statusParam = (sp.get("status") || "").toLowerCase();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!bookingId) return;
    apiGet<{ booking: Booking }>(`/api/bookings/${bookingId}`)
      .then((d) => setBooking(d.booking))
      .catch((e) => setError(e instanceof Error ? e.message : ""));
  }, [bookingId]);

  const success = booking?.status === "confirmed" || statusParam === "success";
  const cancelled = statusParam === "cancel" || statusParam === "cancelled";

  async function retryPayment() {
    setBusy(true);
    try {
      const pay = await apiPost<{ mode: string; redirectUrl: string }>("/api/payments/init", { bookingId });
      if (pay.mode === "demo") router.push(pay.redirectUrl);
      else window.location.href = pay.redirectUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "পেমেন্ট আবার শুরু করা যায়নি।");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-4">
      <StepIndicator current={success ? 5 : 4} />
      {!booking && !error && bookingId ? <Spinner text="পেমেন্টের ফলাফল যাচাই করা হচ্ছে…" /> : (
        <div className={`${cardCls} p-8 text-center`}>
          {success ? <CheckCircle2 className="mx-auto text-[#006a4e]" size={56} />
            : cancelled ? <Ban className="mx-auto text-amber-500" size={56} />
            : <XCircle className="mx-auto text-[#d92323]" size={56} />}
          <h1 className="mt-4 text-2xl font-extrabold text-gray-900">
            {success ? "পেমেন্ট সফল হয়েছে!" : cancelled ? "পেমেন্ট বাতিল করা হয়েছে" : "পেমেন্ট সম্পন্ন হয়নি"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-gray-600">
            {success
              ? `আপনার টিকিট নিশ্চিত হয়েছে${booking ? ` (PNR: ${booking.pnr})` : ""}। টিকিটটি প্রিন্ট করে বা ফোনে সেভ করে রাখুন।`
              : cancelled
                ? "আপনি পেমেন্ট বাতিল করেছেন, কোনো টাকা কাটা হয়নি। আসন hold-এর সময় বাকি থাকলে আবার পেমেন্ট করতে পারবেন।"
                : "পেমেন্টটি সম্পন্ন করা যায়নি এবং কোনো টাকা কাটা হয়নি। আবার চেষ্টা করুন, অথবা “আমার টিকিট” থেকে পেমেন্ট করুন।"}
          </p>
          {error && <p className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {success && bookingId ? (
              <Link href={`/ticket/${bookingId}`} className={btnPrimary}><Ticket size={17} /> আমার টিকিট দেখুন</Link>
            ) : bookingId ? (
              <button onClick={retryPayment} disabled={busy} className={btnPrimary}><RotateCcw size={17} /> {busy ? "অপেক্ষা করুন…" : "আবার পেমেন্ট করুন"}</button>
            ) : null}
            <Link href="/my-bookings" className={btnOutline}>আমার টিকিট</Link>
            <Link href="/" className={btnOutline}>হোমে যান</Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaymentResultPage() {
  return <Suspense fallback={<Spinner text="লোড হচ্ছে…" />}><ResultInner /></Suspense>;
}

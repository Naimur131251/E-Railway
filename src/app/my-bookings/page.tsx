"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ticket, Search } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Spinner, cardCls, btnPrimary } from "@/components/ui";

export default function MyBookingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent("/my-bookings")}`);
  }, [loading, user, router]);
  if (loading || !user) return <div className="mx-auto max-w-5xl px-4 py-8"><Spinner text="লগইন যাচাই করা হচ্ছে…" /></div>;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-gray-900"><Ticket className="text-[#006a4e]" size={26} /> আমার টিকিট</h1>
      <div className={`${cardCls} mt-6 p-8 text-center`}>
        <Ticket className="mx-auto text-gray-400" size={40} />
        <h2 className="mt-3 text-xl font-extrabold">আসসালামু আলাইকুম, {user.name}!</h2>
        <p className="mx-auto mt-2 max-w-md text-gray-600">তোমার অ্যাকাউন্ট তৈরি। আসন বেছে বুকিং করার ব্যবস্থা Phase 4-এ আসবে — তখন তোমার সব টিকিট এখানেই দেখতে পাবে।</p>
        <Link href="/" className={`${btnPrimary} mt-5`}><Search size={17} /> হোমে ফিরে যাও</Link>
      </div>
    </div>
  );
}

"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Ticket, TrainFront, Users, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Spinner, cardCls, btnPrimary } from "@/components/ui";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  if (loading) return <div className="mx-auto max-w-6xl px-4"><Spinner text="অনুমতি যাচাই করা হচ্ছে…" /></div>;

  if (!user || (user.role !== "admin" && user.role !== "operator")) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className={`${cardCls} p-8`}>
          <ShieldAlert className="mx-auto text-[#d92323]" size={48} />
          <h1 className="mt-3 text-2xl font-extrabold text-gray-900">এই পেজে ঢোকার অনুমতি নেই</h1>
          <p className="mt-2 text-gray-600">ড্যাশবোর্ড শুধু অ্যাডমিন ও অপারেটরদের জন্য। আপনি যাত্রী হলে হোম পেজ থেকে টিকিট কাটতে পারবেন।</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {!user && <Link href={`/login?next=${encodeURIComponent("/admin")}`} className={btnPrimary}>লগইন করুন</Link>}
            <Link href="/" className="inline-flex items-center rounded-xl border border-[#006a4e] bg-white px-5 py-2.5 font-bold text-[#006a4e] hover:bg-green-50">হোমে যান</Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { href: "/admin", label: "ড্যাশবোর্ড", icon: LayoutDashboard, exact: true },
    { href: "/admin", label: "বুকিংসমূহ", icon: Ticket, exact: false, hash: true },
    { href: "/admin/trains", label: "ট্রেনসমূহ", icon: TrainFront, exact: false },
    ...(user.role === "admin" ? [{ href: "/admin/users", label: "ব্যবহারকারী", icon: Users, exact: false }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">অ্যাডমিন ড্যাশবোর্ড</h1>
          <p className="text-sm text-gray-600">স্বাগতম, {user.name} — বুকিং, ট্রেন ও ব্যবহারকারী এখান থেকে পরিচালনা করুন।</p>
        </div>
      </div>
      <nav className="mt-5 flex flex-wrap gap-2 border-b border-gray-200 pb-3" aria-label="অ্যাডমিন মেনু">
        {tabs.map((t) => {
          const active = t.exact ? pathname === "/admin" : !t.hash && pathname.startsWith(t.href);
          return (
            <Link key={t.label} href={t.hash ? "/admin#bookings" : t.href}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold ${active ? "bg-[#006a4e] text-white" : "bg-white text-gray-700 border border-gray-200 hover:border-[#006a4e] hover:text-[#006a4e]"}`}>
              <t.icon size={17} /> {t.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}

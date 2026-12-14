"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TrainFront, Ticket, LayoutDashboard, LogOut, Home, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { roleLabel } from "@/lib/format";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isStaff = user && (user.role === "admin" || user.role === "operator");

  const links = (
    <>
      <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-gray-700 hover:bg-green-50 hover:text-[#006a4e]"><Home size={17} /> হোম</Link>
      <Link href="/my-bookings" onClick={() => setOpen(false)} className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-gray-700 hover:bg-green-50 hover:text-[#006a4e]"><Ticket size={17} /> আমার টিকিট</Link>
      {isStaff && (
        <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-gray-700 hover:bg-green-50 hover:text-[#006a4e]"><LayoutDashboard size={17} /> ড্যাশবোর্ড</Link>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur shadow-sm border-b border-gray-100 print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#006a4e] text-white shadow-sm"><TrainFront size={24} /></span>
          <span className="leading-tight">
            <span className="block text-lg font-extrabold text-[#006a4e]">E-Railway</span>
            <span className="block text-[11px] text-gray-500 -mt-0.5">বাংলাদেশ রেলওয়ে ই-টিকিট</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">{links}</nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <span className="text-sm text-gray-400">…</span>
          ) : user ? (
            <>
              <span className="hidden sm:flex items-center gap-2 text-sm">
                <span className="font-bold text-gray-800 max-w-32 truncate">{user.name}</span>
                <span className="rounded-full bg-green-100 border border-green-200 px-2 py-0.5 text-xs font-bold text-green-800">{roleLabel[user.role] || user.role}</span>
              </span>
              <button onClick={async () => { await logout(); router.push("/"); }} className="flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-sm font-bold text-gray-700 hover:border-[#d92323] hover:text-[#d92323]">
                <LogOut size={16} /> লগআউট
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-xl border border-[#006a4e] px-4 py-2 text-sm font-bold text-[#006a4e] hover:bg-green-50">লগইন</Link>
              <Link href="/register" className="hidden sm:block rounded-xl bg-[#006a4e] px-4 py-2 text-sm font-bold text-white hover:bg-[#00543e]">রেজিস্ট্রেশন</Link>
            </>
          )}
          <button className="md:hidden rounded-lg p-2 text-gray-700 hover:bg-gray-100" onClick={() => setOpen(!open)} aria-label="মেনু">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && <nav className="md:hidden border-t border-gray-100 px-4 py-2 flex flex-col">{links}</nav>}
    </header>
  );
}

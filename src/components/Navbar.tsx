"use client";
import Link from "next/link";
import { TrainFront, Home } from "lucide-react";

export default function Navbar() {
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
        <nav className="flex items-center gap-1">
          <Link href="/" className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-gray-700 hover:bg-green-50 hover:text-[#006a4e]"><Home size={17} /> হোম</Link>
        </nav>
      </div>
    </header>
  );
}

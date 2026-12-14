import Link from "next/link";
import { TrainFront, ShieldCheck, Clock, Phone } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 bg-[#04382a] text-green-50 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#006a4e]"><TrainFront size={24} /></span>
            <span className="text-lg font-extrabold">E-Railway</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-green-100/80">
            ঘরে বসেই বাংলাদেশের সব রুটের ট্রেনের টিকিট কাটুন। আসন বেছে নিন, মোবাইল ব্যাংকিং বা কার্ডে পেমেন্ট করুন, টিকিট পেয়ে যান সাথে সাথে।
          </p>
        </div>
        <div>
          <h3 className="font-bold mb-3">দ্রুত লিংক</h3>
          <ul className="space-y-2 text-sm text-green-100/80">
            <li><Link href="/" className="hover:text-white hover:underline">ট্রেন খুঁজুন</Link></li>
            <li><Link href="/my-bookings" className="hover:text-white hover:underline">আমার টিকিট</Link></li>
            <li><Link href="/login" className="hover:text-white hover:underline">লগইন</Link></li>
            <li><Link href="/register" className="hover:text-white hover:underline">নতুন অ্যাকাউন্ট খুলুন</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold mb-3">পেমেন্ট মাধ্যম</h3>
          <div className="flex flex-wrap gap-2">
            {["bKash", "Nagad", "Rocket", "Card"].map((m) => (
              <span key={m} className="rounded-lg bg-white px-3 py-1.5 text-sm font-extrabold text-[#006a4e]">{m}</span>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-green-100/70"><ShieldCheck size={15} className="shrink-0 mt-0.5" /> সব পেমেন্ট নিরাপদ গেটওয়ের মাধ্যমে সম্পন্ন হয়।</p>
        </div>
        <div>
          <h3 className="font-bold mb-3">সাহায্য দরকার?</h3>
          <ul className="space-y-2 text-sm text-green-100/80">
            <li className="flex items-center gap-2"><Clock size={16} /> বুকিংয়ের পর আসন ১০ মিনিট hold থাকে</li>
            <li className="flex items-center gap-2"><Phone size={16} /> হটলাইন: ১৩১ (রেলওয়ে তথ্য)</li>
            <li>ডানদিকের “সাহায্য” বাটনে ক্লিক করে চ্যাটেও জিজ্ঞেস করতে পারেন।</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-sm text-green-100/70">
        © 2026 E-Railway — সর্বস্বত্ব সংরক্ষিত
      </div>
    </footer>
  );
}

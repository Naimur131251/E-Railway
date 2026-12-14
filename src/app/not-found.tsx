import Link from "next/link";
import { TrainFront, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-[#006a4e]">
        <TrainFront size={34} />
      </span>
      <h1 className="mt-5 text-3xl font-extrabold text-gray-900">
        পেজটি পাওয়া যায়নি
      </h1>
      <p className="mt-2 text-gray-600">
        আপনি যে পেজটি খুঁজছেন সেটি হয়তো সরিয়ে ফেলা হয়েছে, অথবা লিংকটি ভুল।
        চিন্তা নেই — হোম পেজ থেকে আবার ট্রেন খুঁজতে পারবেন।
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#006a4e] px-5 py-2.5 font-bold text-white hover:bg-[#00543e]"
      >
        <Home size={18} /> হোম পেজে যান
      </Link>
    </div>
  );
}

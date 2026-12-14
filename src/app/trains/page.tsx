"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Clock, Pencil, SearchX, Home, Armchair } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { TrainSearchResult } from "@/lib/types";
import { formatDateBn, formatDuration, taka, toBn } from "@/lib/format";
import { Spinner, ErrorBox, cardCls } from "@/components/ui";
import StepIndicator from "@/components/StepIndicator";

function TrainsInner() {
  const sp = useSearchParams();
  const from = sp.get("from") || "", to = sp.get("to") || "", date = sp.get("date") || "", cls = sp.get("class") || "";
  const [trains, setTrains] = useState<TrainSearchResult[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setTrains(null); setError("");
    const q = new URLSearchParams({ from, to, date });
    if (cls) q.set("class", cls);
    apiGet<{ trains: TrainSearchResult[] }>(`/api/trains/search?${q.toString()}`)
      .then((d) => setTrains(d.trains || []))
      .catch((e) => setError(e instanceof Error ? e.message : "ট্রেন খোঁজা যায়নি।"));
  }, [from, to, date, cls]);

  useEffect(() => { load(); }, [load]);

  const first = trains?.[0];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-4">
      <StepIndicator current={2} />
      {notice && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 font-semibold text-amber-800">{notice}</p>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            {first ? `${first.from.nameBn} → ${first.to.nameBn}` : "ট্রেনের তালিকা"}
          </h1>
          <p className="mt-1 text-gray-600">
            {formatDateBn(date)}{cls ? ` • ক্লাস: ${cls}` : " • সব ক্লাস"}
            {trains && ` • ${toBn(trains.length)}টি ট্রেন পাওয়া গেছে`}
          </p>
        </div>
        <Link href="/" className="inline-flex items-center gap-1.5 rounded-xl border border-[#006a4e] bg-white px-4 py-2 font-bold text-[#006a4e] hover:bg-green-50">
          <Pencil size={16} /> খোঁজ বদলান
        </Link>
      </div>
      <p className="mt-3 text-sm text-gray-600">পছন্দের ট্রেনের ক্লাসে <strong>“আসন বেছে নিন”</strong> বাটনে ক্লিক করুন — আসন বাছাই Phase 4-এ আসবে।</p>

      <div className="mt-6 space-y-4">
        {error ? (
          <ErrorBox message={error} onRetry={load} />
        ) : trains === null ? (
          <>
            <Spinner text="ট্রেন খোঁজা হচ্ছে…" />
            {[1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-white/70 border border-gray-100" />)}
          </>
        ) : trains.length === 0 ? (
          <div className={`${cardCls} p-8 text-center`}>
            <SearchX className="mx-auto text-gray-400" size={44} />
            <h2 className="mt-3 text-xl font-extrabold text-gray-900">এই রুটে কোনো ট্রেন পাওয়া যায়নি</h2>
            <p className="mx-auto mt-2 max-w-md text-gray-600">
              ঐ তারিখে এই রুটে ট্রেন নাও থাকতে পারে (সাপ্তাহিক ছুটির দিন হতে পারে)। তারিখ বদলে দেখুন, অথবা কাছের অন্য স্টেশন থেকে খুঁজে দেখুন।
            </p>
            <Link href="/" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#006a4e] px-5 py-2.5 font-bold text-white hover:bg-[#00543e]">
              <Home size={17} /> হোমে গিয়ে আবার খুঁজুন
            </Link>
          </div>
        ) : (
          trains.map((t) => (
            <article key={t.id} className={`${cardCls} p-5`}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-gray-900">{t.name}</h2>
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">ট্রেন নং {toBn(t.number)}</span>
              </div>

              <div className="mt-4 flex items-center gap-3 sm:gap-5">
                <div className="min-w-0">
                  <p className="text-2xl font-extrabold text-gray-900">{t.from.time}</p>
                  <p className="truncate text-sm font-semibold text-gray-700">{t.from.nameBn} <span className="font-normal text-gray-500">({t.from.name})</span></p>
                </div>
                <div className="flex flex-1 flex-col items-center text-gray-400">
                  <span className="flex items-center gap-1 text-xs font-semibold text-gray-500"><Clock size={13} /> {formatDuration(t.durationMins)}</span>
                  <span className="my-1 flex w-full items-center gap-1">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#006a4e]" />
                    <span className="h-0.5 flex-1 bg-green-200" />
                    <ArrowRight size={16} className="shrink-0 text-[#006a4e]" />
                  </span>
                  <span className="text-xs">সরাসরি</span>
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-2xl font-extrabold text-gray-900">{t.to.time}</p>
                  <p className="truncate text-sm font-semibold text-gray-700">{t.to.nameBn} <span className="font-normal text-gray-500">({t.to.name})</span></p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 border-t border-dashed border-gray-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                {t.classes.map((c) => (
                  <div key={c.name} className={`rounded-xl border p-3.5 ${c.available > 0 ? "border-green-200 bg-green-50/50" : "border-gray-200 bg-gray-50"}`}>
                    <p className="flex items-center gap-1.5 font-bold text-gray-900"><Armchair size={16} className="text-[#006a4e]" /> {c.name}</p>
                    <p className="mt-1 text-xl font-extrabold text-[#006a4e]">{taka(c.fare)} <span className="text-xs font-semibold text-gray-500">/ আসন</span></p>
                    {c.available > 0 ? (
                      <p className="text-sm font-semibold text-green-700">{toBn(c.available)}টি আসন খালি আছে</p>
                    ) : (
                      <p className="text-sm font-bold text-[#d92323]">আসন নেই</p>
                    )}
                    <button type="button" onClick={() => setNotice("আসন বাছাই ও বুকিং পরের ধাপে (Phase 4) আসবে। এই phase-এ ট্রেন, সময়, ভাড়া আর খালি আসন দেখা যাচ্ছে।")}
                      aria-disabled={c.available === 0}
                      className={`mt-3 block rounded-lg px-3 py-2 text-center text-sm font-bold ${c.available > 0 ? "bg-[#006a4e] text-white hover:bg-[#00543e]" : "pointer-events-none bg-gray-200 text-gray-400"}`}
                    >
                      আসন বেছে নিন
                    </button>
                  </div>
                ))}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

export default function TrainsPage() {
  return <Suspense fallback={<Spinner text="ট্রেন খোঁজা হচ্ছে…" />}><TrainsInner /></Suspense>;
}

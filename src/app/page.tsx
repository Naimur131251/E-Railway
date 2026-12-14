"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search, ArrowLeftRight, MapPin, CalendarDays, Armchair, TrainFront,
  MousePointerClick, CreditCard, TicketCheck, Timer, ShieldCheck, RotateCcw, Loader2, Info,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import type { Station } from "@/lib/types";
import { CLASS_NAMES, addDays, todayDhaka } from "@/lib/format";
import { inputCls, labelCls, hintCls, FieldError } from "@/components/ui";

const POPULAR: [string, string][] = [
  ["Dhaka", "Chattogram"], ["Dhaka", "Khulna"], ["Dhaka", "Sylhet"], ["Dhaka", "Rajshahi"], ["Chattogram", "Dhaka"],
];
const POPULAR_BN: Record<string, string> = { Dhaka: "ঢাকা", Chattogram: "চট্টগ্রাম", Khulna: "খুলনা", Sylhet: "সিলেট", Rajshahi: "রাজশাহী" };

export default function HomePage() {
  const router = useRouter();
  const [stations, setStations] = useState<Station[]>([]);
  const [stationsError, setStationsError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(todayDhaka());
  const [cls, setCls] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiGet<{ stations: Station[] }>("/api/stations")
      .then(({ stations }) => {
        setStations(stations);
        const find = (n: string) => stations.find((s) => s.name.toLowerCase().includes(n.toLowerCase()));
        const dhaka = find("Dhaka"), ctg = find("Chattogram") || find("Chittagong");
        setFrom(dhaka?.id || stations[0]?.id || "");
        setTo(ctg?.id || stations[1]?.id || "");
      })
      .catch((e) => setStationsError(e instanceof Error ? e.message : "স্টেশনের তালিকা লোড করা যায়নি।"));
  }, []);

  const today = useMemo(() => todayDhaka(), []);
  const maxDate = useMemo(() => addDays(today, 30), [today]);

  function goSearch(f: string, t: string) {
    if (!f || !t) { setError("যাত্রা শুরুর ও গন্তব্য স্টেশন দুটোই বেছে নিন।"); return; }
    if (f === t) { setError("শুরুর স্টেশন আর গন্তব্য স্টেশন একই হতে পারবে না। আলাদা দুটি স্টেশন বেছে নিন।"); return; }
    if (!date) { setError("যাত্রার তারিখ বেছে নিন।"); return; }
    setError("");
    const q = new URLSearchParams({ from: f, to: t, date });
    if (cls) q.set("class", cls);
    router.push(`/trains?${q.toString()}`);
  }

  function popularRoute(a: string, b: string) {
    const find = (n: string) => stations.find((s) => s.name.toLowerCase().includes(n.toLowerCase()));
    const fa = find(a), fb = find(b) || (b === "Chattogram" ? find("Chittagong") : undefined);
    if (!fa || !fb) { setError("এই রুটের স্টেশন এখন পাওয়া যাচ্ছে না। উপরের তালিকা থেকে বেছে নিন।"); return; }
    setFrom(fa.id); setTo(fb.id);
    goSearch(fa.id, fb.id);
  }

  const stationOptions = stations.map((s) => (
    <option key={s.id} value={s.id}>{s.nameBn} ({s.name}){s.code ? ` — ${s.code}` : ""}</option>
  ));

  return (
    <div>
      {/* Hero + search */}
      <section className="bg-gradient-to-br from-[#006a4e] via-[#005c43] to-[#04382a] text-white">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold"><TrainFront size={16} /> বাংলাদেশ রেলওয়ে ই-টিকিট</p>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-snug sm:text-4xl">লাইনে না দাঁড়িয়ে, ঘরে বসেই ট্রেনের টিকিট কাটুন</h1>
          <p className="mt-3 max-w-2xl text-green-50/90">রুট আর তারিখ বেছে নিন, পছন্দের আসনটি নিজে সিলেক্ট করুন, bKash / Nagad / কার্ডে পেমেন্ট করলেই টিকিট আপনার হাতে।</p>

          <div className="mt-8 rounded-2xl bg-white p-4 text-gray-800 shadow-xl sm:p-6">
            <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr_1fr_1fr]">
              <div>
                <label htmlFor="from" className={labelCls}><MapPin size={15} className="inline -mt-0.5 text-[#006a4e]" /> কোথা থেকে যাবেন?</label>
                <select id="from" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} disabled={!stations.length}>
                  <option value="">{stations.length ? "স্টেশন বেছে নিন" : "স্টেশন লোড হচ্ছে…"}</option>
                  {stationOptions}
                </select>
                <p className={hintCls}>যে স্টেশন থেকে ট্রেনে উঠবেন</p>
              </div>
              <div className="flex items-end justify-center pb-1 md:pb-7">
                <button type="button" aria-label="স্টেশন অদলবদল করুন" onClick={() => { setFrom(to); setTo(from); }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-green-200 bg-green-50 text-[#006a4e] transition hover:bg-green-100">
                  <ArrowLeftRight size={18} />
                </button>
              </div>
              <div>
                <label htmlFor="to" className={labelCls}><MapPin size={15} className="inline -mt-0.5 text-[#d92323]" /> কোথায় যাবেন?</label>
                <select id="to" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} disabled={!stations.length}>
                  <option value="">{stations.length ? "স্টেশন বেছে নিন" : "স্টেশন লোড হচ্ছে…"}</option>
                  {stationOptions}
                </select>
                <p className={hintCls}>যে স্টেশনে নামবেন</p>
              </div>
              <div>
                <label htmlFor="date" className={labelCls}><CalendarDays size={15} className="inline -mt-0.5 text-[#006a4e]" /> যাত্রার তারিখ</label>
                <input id="date" type="date" className={inputCls} value={date} min={today} max={maxDate} onChange={(e) => setDate(e.target.value)} />
                <p className={hintCls}>আজ থেকে আগামী ৩০ দিনের মধ্যে</p>
              </div>
              <div>
                <label htmlFor="cls" className={labelCls}><Armchair size={15} className="inline -mt-0.5 text-[#006a4e]" /> ক্লাস (ঐচ্ছিক)</label>
                <select id="cls" className={inputCls} value={cls} onChange={(e) => setCls(e.target.value)}>
                  <option value="">সব ক্লাস</option>
                  {CLASS_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <p className={hintCls}>না বাছলেও সব ক্লাস দেখাবে</p>
              </div>
            </div>

            {stationsError && <p className="mt-3 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">{stationsError}</p>}
            <FieldError>{error}</FieldError>

            <button onClick={() => goSearch(from, to)} disabled={!stations.length}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d92323] px-6 py-3.5 text-lg font-extrabold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50 sm:w-auto sm:min-w-64">
              {stations.length ? <Search size={21} /> : <Loader2 size={21} className="animate-spin" />} ট্রেন খুঁজুন
            </button>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-gray-500">জনপ্রিয় রুট:</span>
              {POPULAR.map(([a, b]) => (
                <button key={`${a}-${b}`} onClick={() => popularRoute(a, b)} disabled={!stations.length}
                  className="rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-semibold text-[#006a4e] hover:bg-green-100 disabled:opacity-50">
                  {POPULAR_BN[a]} → {POPULAR_BN[b]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-extrabold text-gray-900">কীভাবে টিকিট কাটবেন?</h2>
        <p className="mt-1 text-gray-600">মাত্র চারটি সহজ ধাপ — প্রথমবার হলেও সমস্যা নেই।</p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Search, title: "১. ট্রেন খুঁজুন", text: "কোথা থেকে কোথায় যাবেন আর তারিখ বেছে নিলেই ঐ দিনের সব ট্রেন, সময় ও ভাড়া দেখতে পাবেন।" },
            { icon: MousePointerClick, title: "২. আসন বেছে নিন", text: "কোচের আসন-মানচিত্র থেকে পছন্দের আসনে ক্লিক করুন। একবারে সর্বোচ্চ ৪টি আসন নেওয়া যায়।" },
            { icon: CreditCard, title: "৩. পেমেন্ট করুন", text: "নাম ও মোবাইল নম্বর দিয়ে bKash, Nagad, Rocket বা কার্ডে পেমেন্ট করুন। বুকিংয়ের পর আসন ১০ মিনিট hold থাকে।" },
            { icon: TicketCheck, title: "৪. টিকিট পেয়ে যান", text: "পেমেন্ট হলেই PNRসহ টিকিট তৈরি। প্রিন্ট করুন বা ফোনে সেভ করে রাখুন, স্টেশনে দেখালেই হবে।" },
          ].map((s) => (
            <div key={s.title} className="rounded-xl bg-white p-5 shadow-sm border border-gray-100">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-[#006a4e]"><s.icon size={22} /></span>
              <h3 className="mt-3 font-bold text-gray-900">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Notices */}
      <section className="mx-auto max-w-6xl px-4 pb-4">
        <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-gray-900"><Info className="text-[#006a4e]" size={22} /> যাত্রীর জন্য জরুরি তথ্য</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            <div className="flex gap-3">
              <Timer className="shrink-0 text-[#006a4e]" size={24} />
              <div><h3 className="font-bold">১০ মিনিট আসন hold</h3><p className="mt-1 text-sm text-gray-600">বুকিং করার পর আপনার আসন ১০ মিনিট সংরক্ষিত থাকবে। এর মধ্যে পেমেন্ট না করলে আসনটি আবার সবার জন্য খুলে যাবে।</p></div>
            </div>
            <div className="flex gap-3">
              <ShieldCheck className="shrink-0 text-[#006a4e]" size={24} />
              <div><h3 className="font-bold">নিরাপদ পেমেন্ট</h3><p className="mt-1 text-sm text-gray-600">bKash, Nagad, Rocket ও ব্যাংক কার্ডে পেমেন্ট করা যায়। প্রতি আসনে মাত্র ৳২০ সার্ভিস চার্জ, এর বাইরে কোনো লুকানো খরচ নেই।</p></div>
            </div>
            <div className="flex gap-3">
              <RotateCcw className="shrink-0 text-[#006a4e]" size={24} />
              <div><h3 className="font-bold">বাতিল ও রিফান্ড</h3><p className="mt-1 text-sm text-gray-600">যাত্রার আগে “আমার টিকিট” থেকে টিকিট বাতিল করা যায়। রিফান্ড রেলওয়ের নিয়ম অনুযায়ী পেমেন্ট মাধ্যমে ফেরত যাবে।</p></div>
            </div>
          </div>
          <p className="mt-5 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-900">
            <strong>মনে রাখুন:</strong> ট্রেন ছাড়ার অন্তত ৩০ মিনিট আগে স্টেশনে পৌঁছান এবং সাথে জাতীয় পরিচয়পত্র (NID) রাখুন। টিকিটের PNR নম্বরটি যত্নে রাখুন।
          </p>
        </div>
      </section>
    </div>
  );
}

"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Armchair, Info, Trash2 } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { Availability, SelectedSeat } from "@/lib/types";
import { formatDateBn, taka, toBn } from "@/lib/format";
import { Spinner, ErrorBox, cardCls, btnPrimary } from "@/components/ui";
import StepIndicator from "@/components/StepIndicator";
import { useAuth } from "@/components/AuthProvider";

const MAX_SEATS = 4;
const keyOf = (s: SelectedSeat) => `${s.className}|${s.coach}|${s.seat}`;

function SeatsInner() {
  const params = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const trainId = params.id;
  const from = sp.get("from") || "", to = sp.get("to") || "", date = sp.get("date") || "", presetClass = sp.get("class") || "";

  const [data, setData] = useState<Availability | null>(null);
  const [error, setError] = useState("");
  const [activeClass, setActiveClass] = useState("");
  const [activeCoach, setActiveCoach] = useState("");
  const [selected, setSelected] = useState<SelectedSeat[]>([]);
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setData(null); setError("");
    const q = new URLSearchParams({ date, from, to });
    apiGet<Availability>(`/api/trains/${trainId}/availability?${q.toString()}`)
      .then((d) => {
        setData(d);
        const cls = d.classes.find((c) => c.name === presetClass) || d.classes[0];
        if (cls) { setActiveClass(cls.name); setActiveCoach(cls.coaches[0]?.name || ""); }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "আসনের তথ্য লোড করা যায়নি।"));
  }, [trainId, date, from, to, presetClass]);

  useEffect(() => { load(); }, [load]);

  const fareOf = useCallback((className: string) => data?.classes.find((c) => c.name === className)?.fare || 0, [data]);
  const total = useMemo(() => selected.reduce((sum, s) => sum + fareOf(s.className), 0), [selected, fareOf]);
  const selectedKeys = useMemo(() => new Set(selected.map(keyOf)), [selected]);

  const currentClass = data?.classes.find((c) => c.name === activeClass);
  const currentCoach = currentClass?.coaches.find((c) => c.name === activeCoach) || currentClass?.coaches[0];

  function toggleSeat(seatLabel: string) {
    const seat: SelectedSeat = { className: activeClass, coach: currentCoach?.name || activeCoach, seat: seatLabel };
    const k = keyOf(seat);
    setNotice("");
    if (selectedKeys.has(k)) {
      setSelected(selected.filter((s) => keyOf(s) !== k));
    } else if (selected.length >= MAX_SEATS) {
      setNotice(`একবারে সর্বোচ্চ ${toBn(MAX_SEATS)}টি আসন বেছে নেওয়া যায়। আরেকটি নিতে হলে আগে একটি আসন বাদ দিন।`);
    } else {
      setSelected([...selected, seat]);
    }
  }

  function continueNext() {
    const seatsParam = selected.map(keyOf).join(",");
    const checkout = `/checkout?trainId=${encodeURIComponent(trainId)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}&seats=${encodeURIComponent(seatsParam)}`;
    if (!user) router.push(`/login?next=${encodeURIComponent(checkout)}`);
    else router.push(checkout);
  }

  // group seats 4 per row
  const rows: { label: string; status: string }[][] = [];
  if (currentCoach) for (let i = 0; i < currentCoach.seats.length; i += 4) rows.push(currentCoach.seats.slice(i, i + 4));

  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 lg:pb-4">
      <StepIndicator current={2} />
      {error ? <ErrorBox message={error} onRetry={load} /> : !data ? (
        <><Spinner text="আসনের মানচিত্র লোড হচ্ছে…" /><div className="h-64 animate-pulse rounded-xl bg-white/70 border border-gray-100" /></>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900">{data.train.name} <span className="text-base font-bold text-gray-500">(ট্রেন নং {toBn(data.train.number)})</span></h1>
              <p className="mt-1 text-gray-600">{data.from.nameBn} ({data.from.time}) → {data.to.nameBn} ({data.to.time}) • {formatDateBn(data.date)}</p>
            </div>
            <Link href={`/trains?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}`} className="font-bold text-[#006a4e] hover:underline">← অন্য ট্রেন দেখুন</Link>
          </div>
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-900">
            <Info size={17} className="mt-0.5 shrink-0" />
            <span>নিচের মানচিত্রে <strong>সাদা আসনগুলো খালি</strong> — পছন্দের আসনে ক্লিক করলেই সেটি সবুজ হয়ে যাবে। একবারে সর্বোচ্চ {toBn(MAX_SEATS)}টি আসন নেওয়া যায়, ভিন্ন ক্লাস/কোচ থেকেও নিতে পারবেন।</span>
          </p>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className={`${cardCls} p-5`}>
              {/* class tabs */}
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="ক্লাস">
                {data.classes.map((c) => {
                  const avail = c.coaches.reduce((n, co) => n + co.seats.filter((s) => s.status === "available").length, 0);
                  return (
                    <button key={c.name} role="tab" aria-selected={activeClass === c.name}
                      onClick={() => { setActiveClass(c.name); setActiveCoach(c.coaches[0]?.name || ""); }}
                      className={`rounded-xl px-4 py-2.5 text-left font-bold border ${activeClass === c.name ? "bg-[#006a4e] text-white border-[#006a4e]" : "bg-white text-gray-700 border-gray-300 hover:border-[#006a4e]"}`}>
                      {c.name}
                      <span className={`block text-xs font-semibold ${activeClass === c.name ? "text-green-100" : "text-gray-500"}`}>{taka(c.fare)} / আসন • {avail > 0 ? `${toBn(avail)}টি খালি` : "আসন নেই"}</span>
                    </button>
                  );
                })}
              </div>

              {/* coach pills */}
              {currentClass && currentClass.coaches.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-bold text-gray-700">কোচ বেছে নিন:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {currentClass.coaches.map((co) => {
                      const avail = co.seats.filter((s) => s.status === "available").length;
                      return (
                        <button key={co.name} onClick={() => setActiveCoach(co.name)}
                          className={`rounded-full px-4 py-1.5 text-sm font-bold border ${currentCoach?.name === co.name ? "bg-[#006a4e] text-white border-[#006a4e]" : "bg-white text-gray-700 border-gray-300 hover:border-[#006a4e]"}`}>
                          কোচ {co.name} <span className="font-semibold opacity-80">({toBn(avail)} খালি)</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* legend */}
              <div className="mt-5 flex flex-wrap gap-4 text-sm text-gray-600">
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-[#006a4e] bg-white" /> খালি আছে</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-[#006a4e]" /> আপনার বেছে নেওয়া</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-gray-300" /> বুক করা / hold</span>
              </div>

              {/* seat map */}
              {currentCoach ? (
                <div className="mt-5 rounded-2xl border border-gray-200 bg-[#fbfdfb] p-4">
                  <p className="mb-4 text-center text-xs font-bold uppercase tracking-wide text-gray-400">— কোচ {currentCoach.name} • সামনের দিক ↑ —</p>
                  <div className="mx-auto w-fit space-y-2">
                    {rows.map((row, ri) => (
                      <div key={ri} className="flex items-center gap-2">
                        {row.map((seat, si) => {
                          const isSel = selectedKeys.has(`${activeClass}|${currentCoach.name}|${seat.label}`);
                          const disabled = seat.status !== "available" && !isSel;
                          return (
                            <span key={seat.label} className="flex items-center gap-2">
                              {si === 2 && <span className="w-6 sm:w-8" aria-hidden />}
                              <button disabled={disabled} onClick={() => toggleSeat(seat.label)}
                                aria-pressed={isSel}
                                title={disabled ? "এই আসনটি বুক করা আছে" : isSel ? "বাদ দিতে ক্লিক করুন" : "বেছে নিতে ক্লিক করুন"}
                                className={`flex h-11 w-12 sm:w-14 flex-col items-center justify-center rounded-lg text-sm font-extrabold transition ${isSel ? "bg-[#006a4e] text-white shadow" : disabled ? "cursor-not-allowed bg-gray-200 text-gray-400" : "border-2 border-[#006a4e] bg-white text-[#006a4e] hover:bg-green-50"}`}>
                                <Armchair size={14} />{seat.label}
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-6 rounded-xl bg-gray-50 px-4 py-6 text-center font-semibold text-gray-600">এই ক্লাসে কোনো কোচ/আসন পাওয়া যায়নি। অন্য ক্লাস বেছে দেখুন।</p>
              )}
              {notice && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900">{notice}</p>}
            </div>

            {/* summary (desktop) */}
            <aside className={`${cardCls} hidden h-fit p-5 lg:block lg:sticky lg:top-24`}>
              <Summary selected={selected} fareOf={fareOf} total={total} onRemove={(s) => setSelected(selected.filter((x) => keyOf(x) !== keyOf(s)))} onContinue={continueNext} authLoading={authLoading} loggedIn={!!user} />
            </aside>
          </div>

          {/* sticky summary (mobile) */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/97 p-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
            <Summary compact selected={selected} fareOf={fareOf} total={total} onRemove={(s) => setSelected(selected.filter((x) => keyOf(x) !== keyOf(s)))} onContinue={continueNext} authLoading={authLoading} loggedIn={!!user} />
          </div>
        </>
      )}
    </div>
  );
}

function Summary({ selected, fareOf, total, onRemove, onContinue, authLoading, loggedIn, compact = false }: {
  selected: SelectedSeat[]; fareOf: (c: string) => number; total: number;
  onRemove: (s: SelectedSeat) => void; onContinue: () => void;
  authLoading: boolean; loggedIn: boolean; compact?: boolean;
}) {
  return (
    <div>
      {!compact && <h2 className="text-lg font-extrabold text-gray-900">আপনার বেছে নেওয়া আসন</h2>}
      {selected.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">এখনো কোনো আসন বেছে নেওয়া হয়নি। মানচিত্র থেকে অন্তত ১টি আসনে ক্লিক করুন।</p>
      ) : (
        <ul className={`${compact ? "flex gap-2 overflow-x-auto pb-1" : "mt-3 space-y-2"}`}>
          {selected.map((s) => (
            <li key={keyOf(s)} className="flex shrink-0 items-center justify-between gap-3 rounded-lg bg-green-50 border border-green-100 px-3 py-2 text-sm">
              <span className="font-semibold text-gray-800">{s.className} • কোচ {s.coach} • আসন {s.seat}</span>
              <span className="flex items-center gap-2 font-bold text-[#006a4e]">{taka(fareOf(s.className))}
                <button onClick={() => onRemove(s)} aria-label="আসন বাদ দিন" className="text-[#d92323] hover:opacity-70"><Trash2 size={15} /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-dashed border-gray-200 pt-3">
        <span className="font-semibold text-gray-600">মোট ভাড়া ({toBn(selected.length)}টি আসন)</span>
        <span className="text-xl font-extrabold text-[#006a4e]">{taka(total)}</span>
      </div>
      <p className="mt-1 text-xs text-gray-500">সার্ভিস চার্জ (আসনপ্রতি ৳২০) পরের ধাপে যোগ হবে।</p>
      <button onClick={onContinue} disabled={selected.length === 0 || authLoading} className={`${btnPrimary} mt-4 w-full py-3`}>
        পরের ধাপ: যাত্রীর তথ্য <ArrowRight size={18} />
      </button>
      {selected.length === 0
        ? <p className="mt-2 text-center text-xs text-gray-500">আগে অন্তত ১টি আসন বেছে নিন</p>
        : !loggedIn && !authLoading && <p className="mt-2 text-center text-xs text-gray-500">পরের ধাপে যেতে লগইন করতে হবে — আসন বাছাই হারাবে না</p>}
    </div>
  );
}

export default function SeatsPage() {
  return <Suspense fallback={<Spinner text="আসনের মানচিত্র লোড হচ্ছে…" />}><SeatsInner /></Suspense>;
}

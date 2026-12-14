"use client";
import { useCallback, useEffect, useState } from "react";
import { Ticket, CheckCircle2, Banknote, CalendarDays, Users, TrainFront, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { AdminSummary, Booking } from "@/lib/types";
import { formatDateBn, taka, toBn, statusLabel } from "@/lib/format";
import { Spinner, ErrorBox, StatusBadge, cardCls, inputCls } from "@/components/ui";

const LIMIT = 10;

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [bookingsError, setBookingsError] = useState("");

  const loadSummary = useCallback(() => {
    apiGet<{ summary: AdminSummary }>("/api/admin/summary")
      .then((d) => setSummary(d.summary))
      .catch((e) => setSummaryError(e instanceof Error ? e.message : "সারসংক্ষেপ লোড করা যায়নি।"));
  }, []);

  const loadBookings = useCallback(() => {
    setBookingsError("");
    const q = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
    if (search.trim()) q.set("search", search.trim());
    if (status) q.set("status", status);
    apiGet<{ bookings: Booking[]; total: number; page: number; pages: number }>(`/api/admin/bookings?${q.toString()}`)
      .then((d) => { setBookings(d.bookings || []); setTotal(d.total || 0); setPages(d.pages || 1); })
      .catch((e) => setBookingsError(e instanceof Error ? e.message : "বুকিং লোড করা যায়নি।"));
  }, [page, search, status]);

  useEffect(() => { loadSummary(); }, [loadSummary]);
  useEffect(() => {
    const id = setTimeout(loadBookings, search ? 400 : 0);
    return () => clearTimeout(id);
  }, [loadBookings, search]);

  const cards = summary ? [
    { icon: Ticket, label: "মোট বুকিং", value: toBn(summary.totalBookings) },
    { icon: CheckCircle2, label: "নিশ্চিত বুকিং", value: toBn(summary.confirmedBookings) },
    { icon: Banknote, label: "মোট আয়", value: taka(summary.revenue) },
    { icon: CalendarDays, label: "আজকের বুকিং", value: toBn(summary.todayBookings) },
    { icon: Users, label: "ব্যবহারকারী", value: toBn(summary.totalUsers) },
    { icon: TrainFront, label: "ট্রেন", value: toBn(summary.totalTrains) },
  ] : [];

  return (
    <div>
      {summaryError ? <ErrorBox message={summaryError} onRetry={loadSummary} />
      : !summary ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-white/70 border border-gray-100" />)}</div>
      : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.label} className={`${cardCls} flex items-center gap-4 p-5`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-[#006a4e]"><c.icon size={24} /></span>
              <div>
                <p className="text-sm font-semibold text-gray-500">{c.label}</p>
                <p className="text-2xl font-extrabold text-gray-900">{c.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <section id="bookings" className="mt-10 scroll-mt-24">
        <h2 className="text-xl font-extrabold text-gray-900">বুকিংসমূহ {bookings && <span className="text-sm font-semibold text-gray-500">(মোট {toBn(total)}টি)</span>}</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="PNR, যাত্রীর নাম বা মোবাইল নম্বর দিয়ে খুঁজুন…" className={`${inputCls} pl-9`} />
          </label>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputCls} sm:w-52`} aria-label="স্ট্যাটাস ফিল্টার">
            <option value="">সব স্ট্যাটাস</option>
            {Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        <div className="mt-4">
          {bookingsError ? <ErrorBox message={bookingsError} onRetry={loadBookings} />
          : bookings === null ? <Spinner text="বুকিং লোড হচ্ছে…" />
          : bookings.length === 0 ? (
            <div className={`${cardCls} p-10 text-center`}>
              <Ticket className="mx-auto text-gray-300" size={44} />
              <p className="mt-3 font-extrabold text-gray-900">কোনো বুকিং পাওয়া যায়নি</p>
              <p className="mt-1 text-sm text-gray-600">খোঁজের শব্দ বা স্ট্যাটাস ফিল্টার বদলে আবার দেখুন।</p>
            </div>
          ) : (
            <div className={`${cardCls} overflow-x-auto`}>
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-green-50/60 text-left text-gray-600">
                    {["PNR", "যাত্রী", "ট্রেন", "রুট", "তারিখ", "আসন", "মোট", "স্ট্যাটাস"].map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3 font-extrabold text-[#006a4e]">{b.pnr}</td>
                      <td className="px-4 py-3"><span className="block font-semibold">{b.passengerName}</span><span className="text-xs text-gray-500">{toBn(b.passengerPhone)}</span></td>
                      <td className="px-4 py-3">{b.trainName}<span className="block text-xs text-gray-500">নং {toBn(b.trainNumber)}</span></td>
                      <td className="px-4 py-3">{b.from.nameBn} → {b.to.nameBn}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateBn(b.date)}</td>
                      <td className="px-4 py-3">{b.seats.map((s) => `${s.coach}-${s.seat}`).join(", ")}</td>
                      <td className="px-4 py-3 font-bold">{taka(b.fare.total)}</td>
                      <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {pages > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-bold disabled:opacity-40"><ChevronLeft size={15} /> আগের</button>
            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2)
              .map((p, i, arr) => (
                <span key={p} className="flex items-center gap-2">
                  {i > 0 && arr[i - 1] < p - 1 && <span className="text-gray-400">…</span>}
                  <button onClick={() => setPage(p)} className={`min-w-9 rounded-lg px-2.5 py-2 text-sm font-bold ${p === page ? "bg-[#006a4e] text-white" : "border border-gray-300 bg-white text-gray-700 hover:border-[#006a4e]"}`}>{toBn(p)}</button>
                </span>
              ))}
            <button onClick={() => setPage(Math.min(pages, page + 1))} disabled={page >= pages} className="flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-bold disabled:opacity-40">পরের <ChevronRight size={15} /></button>
          </div>
        )}
      </section>
    </div>
  );
}

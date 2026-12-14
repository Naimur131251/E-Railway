"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, Save, TrainFront } from "lucide-react";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import type { AdminTrain, Station } from "@/lib/types";
import { CLASS_NAMES, toBn } from "@/lib/format";
import { Spinner, ErrorBox, cardCls, inputCls, labelCls, hintCls, btnPrimary, btnOutline, FieldError } from "@/components/ui";

const WEEKDAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const WEEKDAY_BN: Record<string, string> = { Saturday: "শনিবার", Sunday: "রবিবার", Monday: "সোমবার", Tuesday: "মঙ্গলবার", Wednesday: "বুধবার", Thursday: "বৃহস্পতিবার", Friday: "শুক্রবার" };

interface StopForm { stationId: string; arrival: string; departure: string; km: string }
interface ClassForm { name: string; ratePerKm: string; minFare: string; coaches: string }
interface TrainForm { id: string; number: string; name: string; offDay: string; stops: StopForm[]; classes: ClassForm[] }

const emptyForm = (): TrainForm => ({
  id: "", number: "", name: "", offDay: "",
  stops: [{ stationId: "", arrival: "", departure: "", km: "0" }, { stationId: "", arrival: "", departure: "", km: "" }],
  classes: [{ name: "Shovon Chair", ratePerKm: "", minFare: "", coaches: "KA:50" }],
});

function parseCoaches(text: string): { name: string; seatCount: number }[] | null {
  const out: { name: string; seatCount: number }[] = [];
  for (const part of text.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [name, count] = part.split(":").map((s) => s?.trim());
    const seatCount = Number(count);
    if (!name || !Number.isFinite(seatCount) || seatCount <= 0) return null;
    out.push({ name, seatCount });
  }
  return out.length ? out : null;
}

export default function AdminTrainsPage() {
  const [trains, setTrains] = useState<AdminTrain[] | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<TrainForm | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setError("");
    apiGet<{ trains: AdminTrain[] }>("/api/admin/trains")
      .then((d) => setTrains(d.trains || []))
      .catch((e) => setError(e instanceof Error ? e.message : "ট্রেনের তালিকা লোড করা যায়নি।"));
  }, []);

  useEffect(() => {
    load();
    apiGet<{ stations: Station[] }>("/api/stations").then((d) => setStations(d.stations || [])).catch(() => {});
  }, [load]);

  const stationName = (id: string) => {
    const s = stations.find((x) => x.id === id);
    return s ? `${s.nameBn} (${s.name})` : id;
  };

  function edit(t: AdminTrain) {
    setFormError("");
    setForm({
      id: t.id, number: t.number, name: t.name, offDay: t.offDay || "",
      stops: t.stops.map((s) => ({ stationId: s.stationId, arrival: s.arrival || "", departure: s.departure || "", km: String(s.km ?? "") })),
      classes: t.classes.map((c) => ({
        name: c.name, ratePerKm: String(c.ratePerKm ?? ""), minFare: String(c.minFare ?? ""),
        coaches: c.coaches.map((co) => `${co.name}:${co.seatCount}`).join(", "),
      })),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.number.trim() || !form.name.trim()) { setFormError("ট্রেন নম্বর ও ট্রেনের নাম দুটোই লিখুন।"); return; }
    if (form.stops.length < 2 || form.stops.some((s) => !s.stationId)) { setFormError("কমপক্ষে ২টি স্টপ দিন এবং প্রতিটি স্টপে স্টেশন বেছে নিন।"); return; }
    if (form.stops.some((s) => s.km === "" || Number.isNaN(Number(s.km)))) { setFormError("প্রতিটি স্টপের দূরত্ব (কিমি) সংখ্যায় লিখুন। প্রথম স্টপে 0 দিন।"); return; }
    const classes = [];
    for (const c of form.classes) {
      const coaches = parseCoaches(c.coaches);
      if (!coaches) { setFormError(`“${c.name}” ক্লাসের কোচ ঠিকভাবে লিখুন — যেমন: KA:50, KHA:50 (কোচের নাম:আসন সংখ্যা)।`); return; }
      if (Number.isNaN(Number(c.ratePerKm)) || Number.isNaN(Number(c.minFare))) { setFormError(`“${c.name}” ক্লাসের প্রতি কিমি ভাড়া ও সর্বনিম্ন ভাড়া সংখ্যায় লিখুন।`); return; }
      classes.push({ name: c.name, ratePerKm: Number(c.ratePerKm), minFare: Number(c.minFare), coaches });
    }
    if (!classes.length) { setFormError("কমপক্ষে একটি ক্লাস যোগ করুন।"); return; }

    const payload = {
      number: form.number.trim(), name: form.name.trim(), offDay: form.offDay || null,
      stops: form.stops.map((s) => ({ stationId: s.stationId, arrival: s.arrival, departure: s.departure, km: Number(s.km) })),
      classes,
    };
    setBusy(true); setFormError("");
    try {
      if (form.id) await apiPut(`/api/admin/trains/${form.id}`, payload);
      else await apiPost("/api/admin/trains", payload);
      setNotice(form.id ? "ট্রেনের তথ্য হালনাগাদ হয়েছে।" : "নতুন ট্রেন যোগ হয়েছে।");
      setForm(null);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি।");
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      await apiDelete(`/api/admin/trains/${id}`);
      setDeleteId("");
      setNotice("ট্রেনটি মুছে ফেলা হয়েছে।");
      load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "মুছে ফেলা যায়নি।");
    } finally { setBusy(false); }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-gray-900">ট্রেনসমূহ {trains && <span className="text-sm font-semibold text-gray-500">(মোট {toBn(trains.length)}টি)</span>}</h2>
        {!form && <button onClick={() => { setForm(emptyForm()); setFormError(""); }} className={btnPrimary}><Plus size={17} /> নতুন ট্রেন যোগ করুন</button>}
      </div>
      {notice && <p className="mt-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 font-semibold text-green-900">{notice}</p>}

      {form && (
        <form onSubmit={submit} className={`${cardCls} mt-5 p-6`} noValidate>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-gray-900">{form.id ? "ট্রেন সম্পাদনা করুন" : "নতুন ট্রেন যোগ করুন"}</h3>
            <button type="button" onClick={() => setForm(null)} aria-label="বন্ধ করুন" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"><X size={20} /></button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>ট্রেন নম্বর</label>
              <input className={inputCls} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} placeholder="যেমন: 701" />
            </div>
            <div>
              <label className={labelCls}>ট্রেনের নাম</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="যেমন: Subarna Express" />
            </div>
            <div>
              <label className={labelCls}>সাপ্তাহিক ছুটির দিন</label>
              <select className={inputCls} value={form.offDay} onChange={(e) => setForm({ ...form, offDay: e.target.value })}>
                <option value="">কোনো ছুটি নেই (প্রতিদিন চলে)</option>
                {WEEKDAYS.map((d) => <option key={d} value={d}>{WEEKDAY_BN[d]} ({d})</option>)}
              </select>
            </div>
          </div>

          <h4 className="mt-7 font-extrabold text-gray-900">স্টপসমূহ (রুট)</h4>
          <p className={hintCls}>যাত্রা শুরুর স্টেশন থেকে শেষ স্টেশন পর্যন্ত ক্রমানুসারে দিন। দূরত্ব = শুরুর স্টেশন থেকে কিমি (প্রথমটিতে 0)।</p>
          <div className="mt-3 space-y-3">
            {form.stops.map((s, i) => (
              <div key={i} className="grid gap-3 rounded-xl bg-[#f4f7f2] p-3 sm:grid-cols-[1fr_130px_130px_110px_auto]">
                <div>
                  <label className={labelCls}>{toBn(i + 1)} নং স্টপ — স্টেশন</label>
                  <select className={inputCls} value={s.stationId} onChange={(e) => setForm({ ...form, stops: form.stops.map((x, j) => j === i ? { ...x, stationId: e.target.value } : x) })}>
                    <option value="">স্টেশন বেছে নিন</option>
                    {stations.map((st) => <option key={st.id} value={st.id}>{st.nameBn} ({st.name})</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>পৌঁছানোর সময়</label>
                  <input type="time" className={inputCls} value={s.arrival} onChange={(e) => setForm({ ...form, stops: form.stops.map((x, j) => j === i ? { ...x, arrival: e.target.value } : x) })} />
                </div>
                <div>
                  <label className={labelCls}>ছাড়ার সময়</label>
                  <input type="time" className={inputCls} value={s.departure} onChange={(e) => setForm({ ...form, stops: form.stops.map((x, j) => j === i ? { ...x, departure: e.target.value } : x) })} />
                </div>
                <div>
                  <label className={labelCls}>দূরত্ব (কিমি)</label>
                  <input type="number" min="0" className={inputCls} value={s.km} onChange={(e) => setForm({ ...form, stops: form.stops.map((x, j) => j === i ? { ...x, km: e.target.value } : x) })} placeholder="0" />
                </div>
                <div className="flex items-end pb-1">
                  <button type="button" disabled={form.stops.length <= 2} onClick={() => setForm({ ...form, stops: form.stops.filter((_, j) => j !== i) })}
                    className="rounded-lg border border-red-200 bg-white p-2.5 text-[#d92323] hover:bg-red-50 disabled:opacity-40" aria-label="স্টপ মুছুন"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setForm({ ...form, stops: [...form.stops, { stationId: "", arrival: "", departure: "", km: "" }] })} className={`${btnOutline} mt-3 !px-4 !py-2 text-sm`}>
            <Plus size={15} /> আরেকটি স্টপ যোগ করুন
          </button>

          <h4 className="mt-7 font-extrabold text-gray-900">ক্লাস ও কোচ</h4>
          <p className={hintCls}>কোচ লিখুন এভাবে: <strong>KA:50, KHA:50</strong> — মানে KA কোচে ৫০টি আসন, KHA কোচে ৫০টি আসন।</p>
          <div className="mt-3 space-y-3">
            {form.classes.map((c, i) => (
              <div key={i} className="grid gap-3 rounded-xl bg-[#f4f7f2] p-3 sm:grid-cols-[1fr_140px_140px_1.4fr_auto]">
                <div>
                  <label className={labelCls}>ক্লাসের নাম</label>
                  <select className={inputCls} value={c.name} onChange={(e) => setForm({ ...form, classes: form.classes.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })}>
                    {CLASS_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>প্রতি কিমি ভাড়া (৳)</label>
                  <input type="number" min="0" step="0.01" className={inputCls} value={c.ratePerKm} onChange={(e) => setForm({ ...form, classes: form.classes.map((x, j) => j === i ? { ...x, ratePerKm: e.target.value } : x) })} placeholder="যেমন: 1.5" />
                </div>
                <div>
                  <label className={labelCls}>সর্বনিম্ন ভাড়া (৳)</label>
                  <input type="number" min="0" className={inputCls} value={c.minFare} onChange={(e) => setForm({ ...form, classes: form.classes.map((x, j) => j === i ? { ...x, minFare: e.target.value } : x) })} placeholder="যেমন: 50" />
                </div>
                <div>
                  <label className={labelCls}>কোচসমূহ</label>
                  <input className={inputCls} value={c.coaches} onChange={(e) => setForm({ ...form, classes: form.classes.map((x, j) => j === i ? { ...x, coaches: e.target.value } : x) })} placeholder="KA:50, KHA:50" />
                </div>
                <div className="flex items-end pb-1">
                  <button type="button" disabled={form.classes.length <= 1} onClick={() => setForm({ ...form, classes: form.classes.filter((_, j) => j !== i) })}
                    className="rounded-lg border border-red-200 bg-white p-2.5 text-[#d92323] hover:bg-red-50 disabled:opacity-40" aria-label="ক্লাস মুছুন"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setForm({ ...form, classes: [...form.classes, { name: "Snigdha", ratePerKm: "", minFare: "", coaches: "" }] })} className={`${btnOutline} mt-3 !px-4 !py-2 text-sm`}>
            <Plus size={15} /> আরেকটি ক্লাস যোগ করুন
          </button>

          <FieldError>{formError}</FieldError>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={btnPrimary}><Save size={17} /> {busy ? "সংরক্ষণ হচ্ছে…" : form.id ? "পরিবর্তন সংরক্ষণ করুন" : "ট্রেন যোগ করুন"}</button>
            <button type="button" onClick={() => setForm(null)} className={btnOutline}>বাতিল</button>
          </div>
        </form>
      )}

      <div className="mt-6">
        {error ? <ErrorBox message={error} onRetry={load} />
        : trains === null ? <Spinner text="ট্রেনের তালিকা লোড হচ্ছে…" />
        : trains.length === 0 ? (
          <div className={`${cardCls} p-10 text-center`}>
            <TrainFront className="mx-auto text-gray-300" size={44} />
            <p className="mt-3 font-extrabold text-gray-900">এখনো কোনো ট্রেন যোগ করা হয়নি</p>
            <p className="mt-1 text-sm text-gray-600">উপরের “নতুন ট্রেন যোগ করুন” বাটন থেকে প্রথম ট্রেনটি যোগ করুন।</p>
          </div>
        ) : (
          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-green-50/60 text-left text-gray-600">
                  {["নম্বর", "নাম", "রুট", "ছুটির দিন", "ক্লাসসমূহ", "কাজ"].map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {trains.map((t) => (
                  <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50 align-top">
                    <td className="px-4 py-3 font-extrabold text-[#006a4e]">{toBn(t.number)}</td>
                    <td className="px-4 py-3 font-semibold">{t.name}</td>
                    <td className="px-4 py-3">
                      {t.stops.length ? `${stationName(t.stops[0].stationId)} → ${stationName(t.stops[t.stops.length - 1].stationId)}` : "—"}
                      <span className="block text-xs text-gray-500">{toBn(t.stops.length)}টি স্টপ</span>
                    </td>
                    <td className="px-4 py-3">{t.offDay ? (WEEKDAY_BN[t.offDay] || t.offDay) : "নেই"}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1">
                        {t.classes.map((c) => <span key={c.name} className="rounded-full bg-green-50 border border-green-100 px-2 py-0.5 text-xs font-bold text-green-900">{c.name} ({toBn(c.coaches.length)} কোচ)</span>)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {deleteId === t.id ? (
                        <span className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-red-800">সত্যিই মুছবেন?</span>
                          <span className="flex gap-1.5">
                            <button onClick={() => remove(t.id)} disabled={busy} className="rounded-lg bg-[#d92323] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">হ্যাঁ, মুছুন</button>
                            <button onClick={() => setDeleteId("")} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold">না</button>
                          </span>
                        </span>
                      ) : (
                        <span className="flex gap-1.5">
                          <button onClick={() => edit(t)} className="flex items-center gap-1 rounded-lg border border-[#006a4e] bg-white px-3 py-1.5 text-xs font-bold text-[#006a4e] hover:bg-green-50"><Pencil size={13} /> সম্পাদনা</button>
                          <button onClick={() => setDeleteId(t.id)} className="flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-[#d92323] hover:bg-red-50"><Trash2 size={13} /> মুছুন</button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

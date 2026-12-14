"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Users, ShieldAlert } from "lucide-react";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import type { User, Role } from "@/lib/types";
import { formatDateBn, roleLabel, toBn } from "@/lib/format";
import { Spinner, ErrorBox, cardCls, inputCls, labelCls, btnPrimary } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [staff, setStaff] = useState({ name: "", email: "", password: "", role: "operator" as Role });
  const [staffBusy, setStaffBusy] = useState(false);
  const [resetId, setResetId] = useState("");
  const [resetSecret, setResetSecret] = useState("");

  const load = useCallback(() => {
    setError("");
    apiGet<{ users: User[] }>("/api/admin/users")
      .then((d) => setUsers(d.users || []))
      .catch((e) => setError(e instanceof Error ? e.message : "ব্যবহারকারীদের তালিকা লোড করা যায়নি।"));
  }, []);

  useEffect(() => { if (me?.role === "admin") load(); }, [me, load]);

  if (me && me.role !== "admin") {
    return (
      <div className={`${cardCls} mx-auto max-w-lg p-8 text-center`}>
        <ShieldAlert className="mx-auto text-[#d92323]" size={44} />
        <h2 className="mt-3 text-xl font-extrabold text-gray-900">শুধু অ্যাডমিনের জন্য</h2>
        <p className="mt-2 text-gray-600">ব্যবহারকারীদের ভূমিকা (role) শুধু অ্যাডমিন বদলাতে পারেন। অপারেটর হিসেবে আপনি ড্যাশবোর্ড, বুকিং ও ট্রেন পরিচালনা করতে পারবেন।</p>
        <Link href="/admin" className="mt-5 inline-block rounded-xl bg-[#006a4e] px-5 py-2.5 font-bold text-white hover:bg-[#00543e]">ড্যাশবোর্ডে ফিরুন</Link>
      </div>
    );
  }

  async function changeRole(id: string, role: Role) {
    setBusyId(id);
    try {
      await apiPatch(`/api/admin/users/${id}/role`, { role });
      setUsers((list) => list?.map((u) => (u.id === id ? { ...u, role } : u)) || null);
      setNotice("ভূমিকা হালনাগাদ হয়েছে।");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "ভূমিকা বদলানো যায়নি।");
      load();
    } finally { setBusyId(""); }
  }

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setStaffBusy(true); setNotice("");
    try {
      await apiPost("/api/admin-manage", { action: "create-staff", ...staff });
      setNotice("স্টাফ অ্যাকাউন্ট তৈরি হয়েছে — এখন তিনি ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করতে পারবেন।");
      setStaff({ name: "", email: "", password: "", role: "operator" });
      load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "অ্যাকাউন্ট তৈরি করা যায়নি।");
    } finally { setStaffBusy(false); }
  }

  async function resetCredential(u: User) {
    setBusyId(u.id); setNotice("");
    try {
      await apiPost("/api/admin-manage", {
        action: "reset-credential", userId: u.id, newSecret: resetSecret,
      });
      setNotice(u.role === "passenger"
        ? `${u.name}-এর নতুন পিন সেট হয়েছে।`
        : `${u.name}-এর নতুন পাসওয়ার্ড সেট হয়েছে।`);
      setResetId(""); setResetSecret("");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "রিসেট করা যায়নি।");
    } finally { setBusyId(""); }
  }

  return (
    <div>
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-gray-900">
        <Users className="text-[#006a4e]" size={22} /> ব্যবহারকারী {users && <span className="text-sm font-semibold text-gray-500">(মোট {toBn(users.length)}জন)</span>}
      </h2>
      <p className="mt-1 text-sm text-gray-600">ডানদিকের তালিকা থেকে যেকোনো ব্যবহারকারীর ভূমিকা বদলাতে পারবেন — যাত্রী, অপারেটর বা অ্যাডমিন।</p>
      {notice && <p className="mt-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 font-semibold text-green-900">{notice}</p>}

      <form onSubmit={createStaff} className={`${cardCls} mt-5 p-5`}>
        <h3 className="font-extrabold text-gray-900">নতুন অপারেটর / অ্যাডমিন তৈরি করুন</h3>
        <p className="mt-1 text-sm text-gray-600">স্টাফরা ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করবেন (লগইন পেজের “অপারেটর / অ্যাডমিন” ট্যাব)। যাত্রীরা নিজেরাই মোবাইল নম্বর ও পিন দিয়ে অ্যাকাউন্ট খুলবেন।</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div><label className={labelCls}>নাম</label>
            <input className={inputCls} value={staff.name} required
              onChange={(e) => setStaff({ ...staff, name: e.target.value })} placeholder="পুরো নাম" /></div>
          <div><label className={labelCls}>ইমেইল</label>
            <input className={inputCls} type="email" value={staff.email} required
              onChange={(e) => setStaff({ ...staff, email: e.target.value })} placeholder="name@erailway.bd" /></div>
          <div><label className={labelCls}>পাসওয়ার্ড</label>
            <input className={inputCls} type="text" value={staff.password} required minLength={6}
              onChange={(e) => setStaff({ ...staff, password: e.target.value })} placeholder="কমপক্ষে ৬ অক্ষর" /></div>
          <div><label className={labelCls}>ভূমিকা</label>
            <select className={inputCls} value={staff.role}
              onChange={(e) => setStaff({ ...staff, role: e.target.value as Role })}>
              <option value="operator">অপারেটর</option>
              <option value="admin">অ্যাডমিন</option>
            </select></div>
          <div className="flex items-end">
            <button type="submit" disabled={staffBusy} className={`${btnPrimary} w-full`}>
              {staffBusy ? "তৈরি হচ্ছে…" : "অ্যাকাউন্ট তৈরি করুন"}
            </button></div>
        </div>
      </form>

      <div className="mt-5">
        {error ? <ErrorBox message={error} onRetry={load} />
        : users === null ? <Spinner text="ব্যবহারকারীদের তালিকা লোড হচ্ছে…" />
        : users.length === 0 ? (
          <div className={`${cardCls} p-10 text-center font-semibold text-gray-600`}>এখনো কোনো ব্যবহারকারী নেই।</div>
        ) : (
          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-green-50/60 text-left text-gray-600">
                  {["নাম", "মোবাইল", "ইমেইল", "যোগদানের তারিখ", "ভূমিকা", "পিন / পাসওয়ার্ড"].map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isMe = me?.id === u.id;
                  return (
                    <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold">{u.name}{isMe && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800">আপনি</span>}</td>
                      <td className="px-4 py-3">{u.phone ? toBn(u.phone) : "—"}</td>
                      <td className="px-4 py-3">{u.email || "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{u.createdAt ? formatDateBn(u.createdAt) : "—"}</td>
                      <td className="px-4 py-3">
                        <select value={u.role} disabled={isMe || busyId === u.id}
                          onChange={(e) => changeRole(u.id, e.target.value as Role)}
                          className={`${inputCls} !w-40 !py-2 disabled:bg-gray-100 disabled:text-gray-400`}
                          aria-label={`${u.name}-এর ভূমিকা`}>
                          {(["passenger", "operator", "admin"] as Role[]).map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
                        </select>
                        {isMe && <p className="mt-1 text-xs text-gray-500">নিজের ভূমিকা নিজে বদলানো যায় না</p>}
                      </td>
                      <td className="px-4 py-3">
                        {resetId === u.id ? (
                          <div className="flex items-center gap-2">
                            <input className={`${inputCls} !w-32 !py-2`} value={resetSecret}
                              inputMode={u.role === "passenger" ? "numeric" : "text"}
                              maxLength={u.role === "passenger" ? 4 : undefined}
                              placeholder={u.role === "passenger" ? "নতুন পিন" : "নতুন পাসওয়ার্ড"}
                              onChange={(e) => setResetSecret(
                                u.role === "passenger" ? e.target.value.replace(/\D/g, "") : e.target.value)} />
                            <button type="button" disabled={busyId === u.id}
                              onClick={() => resetCredential(u)}
                              className="rounded-lg bg-[#006a4e] px-3 py-2 font-bold text-white disabled:opacity-50">সেট করুন</button>
                            <button type="button" onClick={() => { setResetId(""); setResetSecret(""); }}
                              className="rounded-lg border border-gray-300 px-3 py-2 font-bold text-gray-600">বাতিল</button>
                          </div>
                        ) : (
                          <button type="button"
                            onClick={() => { setResetId(u.id); setResetSecret(""); }}
                            className="rounded-lg border border-[#006a4e] px-3 py-2 font-bold text-[#006a4e] hover:bg-green-50">
                            {u.role === "passenger" ? "পিন রিসেট" : "পাসওয়ার্ড রিসেট"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

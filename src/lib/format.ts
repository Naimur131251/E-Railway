const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const toBn = (v: string | number) => String(v).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

export const taka = (n: number) => `৳${Number(n || 0).toLocaleString("en-US")}`;

export function todayDhaka(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateBn(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
  if (isNaN(d.getTime())) return String(dateStr);
  try {
    return new Intl.DateTimeFormat("bn-BD", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  } catch {
    return toBn(String(dateStr).slice(0, 10));
  }
}

export function formatDuration(mins: number): string {
  const h = Math.floor((mins || 0) / 60), m = (mins || 0) % 60;
  if (h && m) return `${toBn(h)} ঘণ্টা ${toBn(m)} মিনিট`;
  if (h) return `${toBn(h)} ঘণ্টা`;
  return `${toBn(m)} মিনিট`;
}

export const statusLabel: Record<string, string> = {
  confirmed: "নিশ্চিত",
  pending_payment: "পেমেন্ট বাকি",
  pending: "পেমেন্ট বাকি",
  cancelled: "বাতিল",
  expired: "মেয়াদ শেষ",
  failed: "ব্যর্থ",
};

export function statusClasses(status: string): string {
  switch (status) {
    case "confirmed": return "bg-green-100 text-green-800 border border-green-200";
    case "pending_payment": case "pending": return "bg-amber-100 text-amber-800 border border-amber-200";
    case "cancelled": case "expired": case "failed": return "bg-gray-100 text-gray-600 border border-gray-200";
    default: return "bg-gray-100 text-gray-700 border border-gray-200";
  }
}

export const roleLabel: Record<string, string> = { passenger: "যাত্রী", operator: "অপারেটর", admin: "অ্যাডমিন" };
export const CLASS_NAMES = ["Shovon Chair", "Snigdha", "AC Seat", "AC Berth"];

"use client";
import { Loader2, AlertTriangle, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { statusClasses, statusLabel } from "@/lib/format";

export const inputCls = "w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[#006a4e] focus:ring-2 focus:ring-green-100 disabled:bg-gray-50";
export const labelCls = "block text-sm font-semibold text-gray-800 mb-1.5";
export const hintCls = "text-xs text-gray-500 mt-1";
export const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#006a4e] px-5 py-2.5 font-bold text-white shadow-sm transition hover:bg-[#00543e] disabled:cursor-not-allowed disabled:opacity-50";
export const btnOutline = "inline-flex items-center justify-center gap-2 rounded-xl border border-[#006a4e] bg-white px-5 py-2.5 font-bold text-[#006a4e] transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50";
export const cardCls = "rounded-xl bg-white shadow-sm border border-gray-100";

export function Spinner({ text = "লোড হচ্ছে, একটু অপেক্ষা করুন…" }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-gray-600">
      <Loader2 className="animate-spin text-[#006a4e]" size={36} />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
      <AlertTriangle className="mx-auto text-[#d92323]" size={30} />
      <p className="mt-2 font-semibold text-red-800">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#d92323] px-4 py-2 font-bold text-white hover:opacity-90">
          <RotateCcw size={16} /> আবার চেষ্টা করুন
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${statusClasses(status)}`}>{statusLabel[status] || status}</span>;
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="text-xs font-semibold text-[#d92323] mt-1">{children}</p>;
}

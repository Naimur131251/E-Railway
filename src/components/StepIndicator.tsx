"use client";
import { Check } from "lucide-react";
import { toBn } from "@/lib/format";

const STEPS = ["খুঁজুন", "ট্রেন ও আসন", "যাত্রীর তথ্য", "পেমেন্ট", "টিকিট"];

export default function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-1 sm:gap-2 my-5 print:hidden" aria-label="বুকিং ধাপ">
      {STEPS.map((label, i) => {
        const step = i + 1;
        const done = step < current, active = step === current;
        return (
          <li key={label} className="flex items-center gap-1 sm:gap-2 flex-1 last:flex-none min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${done ? "bg-[#006a4e] text-white" : active ? "bg-[#006a4e] text-white ring-4 ring-green-100" : "bg-white text-gray-400 border border-gray-300"}`}>
                {done ? <Check size={15} /> : toBn(step)}
              </span>
              <span className={`text-xs sm:text-sm truncate ${active ? "font-bold text-[#006a4e]" : done ? "text-[#006a4e]" : "text-gray-400"}`}>{label}</span>
            </div>
            {step < STEPS.length && <span className={`flex-1 h-0.5 min-w-2 rounded ${done ? "bg-[#006a4e]" : "bg-gray-200"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

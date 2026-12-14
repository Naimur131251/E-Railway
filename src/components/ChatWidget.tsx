"use client";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, TrainFront } from "lucide-react";
import { apiPost } from "@/lib/api";

interface Msg { from: "user" | "bot"; text: string }
const QUICK = ["কীভাবে টিকিট কাটবো?", "পেমেন্ট কীভাবে করবো?", "টিকিট বাতিল/রিফান্ড", "কোন ক্লাস ভালো?"];
const GREETING: Msg = { from: "bot", text: "আসসালামু আলাইকুম! আমি E-Railway সাপোর্ট। টিকিট কাটা, পেমেন্ট বা রিফান্ড নিয়ে যেকোনো প্রশ্ন করুন।" };

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, typing, open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || typing) return;
    setMsgs((m) => [...m, { from: "user", text: message }]);
    setInput("");
    setTyping(true);
    try {
      const data = await apiPost<{ reply: string; source?: string }>("/api/chat", { message });
      setMsgs((m) => [...m, { from: "bot", text: data.reply || "দুঃখিত, উত্তরটি পাওয়া যায়নি। আবার চেষ্টা করুন।" }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: "দুঃখিত, এখন সংযোগ পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন, অথবা হটলাইন ১৩১-এ কল করুন।" }]);
    } finally { setTyping(false); }
  }

  return (
    <div className="print:hidden">
      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[min(520px,calc(100dvh-120px))] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-gray-200">
          <div className="flex items-center justify-between bg-[#006a4e] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#006a4e]"><TrainFront size={18} /></span>
              <div className="leading-tight">
                <p className="font-bold">E-Railway সাপোর্ট</p>
                <p className="text-xs text-green-100">সাধারণত সাথে সাথে উত্তর দেয়</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="rounded-lg p-1.5 hover:bg-white/15"><X size={20} /></button>
          </div>

          <div className="flex-1 overflow-y-auto bg-[#f4f7f2] px-3 py-3 space-y-2.5">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${m.from === "user" ? "bg-[#006a4e] text-white rounded-br-md" : "bg-white text-gray-800 rounded-bl-md"}`}>{m.text}</p>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <p className="rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-sm text-gray-500 shadow-sm">
                  <span className="inline-flex gap-1"><span className="animate-bounce">●</span><span className="animate-bounce [animation-delay:120ms]">●</span><span className="animate-bounce [animation-delay:240ms]">●</span></span>
                </p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-gray-100 bg-white px-3 pt-2.5">
            <div className="flex flex-wrap gap-1.5 pb-2.5">
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)} disabled={typing} className="rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-[#006a4e] hover:bg-green-100 disabled:opacity-50">{q}</button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 pb-3">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="আপনার প্রশ্ন লিখুন…" className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#006a4e] focus:ring-2 focus:ring-green-100" />
              <button type="submit" disabled={typing || !input.trim()} aria-label="পাঠান" className="flex items-center justify-center rounded-xl bg-[#006a4e] px-3.5 text-white hover:bg-[#00543e] disabled:opacity-50"><Send size={18} /></button>
            </form>
          </div>
        </div>
      )}
      <button onClick={() => setOpen(!open)} className="fixed bottom-5 right-4 z-50 flex items-center gap-2 rounded-full bg-[#006a4e] px-4 py-3 font-bold text-white shadow-xl hover:bg-[#00543e]" aria-label="সাহায্য চ্যাট">
        {open ? <X size={20} /> : <MessageCircle size={20} />} সাহায্য
      </button>
    </div>
  );
}

import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";

export const metadata: Metadata = {
  title: "E-Railway — Bangladesh Railway E-Ticketing",
  description: "ঘরে বসে বাংলাদেশ রেলওয়ের ট্রেনের টিকিট কাটুন — আসন বেছে নিন, bKash/Nagad/Card-এ পেমেন্ট করুন।",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body className="min-h-dvh flex flex-col antialiased">
        <AuthProvider>
          <Navbar />
          <main className="flex-1 w-full">{children}</main>
          <Footer />
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}

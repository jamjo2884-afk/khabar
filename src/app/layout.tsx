import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/NavBar";
import { AUTH_COOKIE } from "@/lib/auth";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazir",
  display: "swap",
});

export const metadata: Metadata = {
  title: "نیوزبات ۲",
  description: "خواندن خوراک خبری، بازنویسی با هوش مصنوعی و بررسی خروجی",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const authenticated = Boolean(cookieStore.get(AUTH_COOKIE)?.value);

  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="min-h-screen">
        <NavBar showLogout={authenticated} />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-10 text-center text-xs text-slate-400">
          نیوزبات ۲ — بازنویسی خبر با هوش مصنوعی
        </footer>
      </body>
    </html>
  );
}

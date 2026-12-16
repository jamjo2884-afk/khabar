"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { apiPost } from "@/lib/client";
import Icon from "./Icon";

const MAIN_LINKS: Array<{ href: string; label: string }> = [
  { href: "/", label: "پیشخوان" },
  { href: "/articles", label: "خبرها" },
  { href: "/feeds", label: "خوراک‌ها" },
  { href: "/review", label: "صف بررسی" },
  { href: "/telegram", label: "خروجی تلگرام" },
];

const ADMIN_LINKS: Array<{ href: string; label: string }> = [
  { href: "/admin/manual", label: "بازنویسی دستی" },
  { href: "/admin/content", label: "سبک و قالب" },
  { href: "/admin/settings", label: "تنظیمات" },
  { href: "/admin/logs", label: "لاگ‌ها" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

async function logout(): Promise<void> {
  await apiPost("/api/auth/logout", {});
  window.location.href = "/login";
}

export default function NavBar({ showLogout = false }: { showLogout?: boolean }) {
  const pathname = usePathname();
  const isLogin = pathname === "/login";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-bold text-white shadow-sm">
            ن
          </span>
          <span className="text-sm font-bold text-slate-900">نیوزبات ۲</span>
        </Link>

        {isLogin ? null : (
          <nav className="flex flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {MAIN_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className={`nav-link ${isActive(pathname, link.href) ? "nav-link-active" : ""}`}
              >
                {link.label}
              </Link>
            ))}

            <span className="mx-1.5 hidden h-4 w-px shrink-0 bg-slate-200 md:block" />

            {ADMIN_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className={`nav-link ${isActive(pathname, link.href) ? "nav-link-active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        {showLogout ? (
          <button
            type="button"
            onClick={() => void logout()}
            className="btn btn-ghost btn-sm mr-auto shrink-0 text-red-600 hover:bg-red-50"
          >
            <Icon name="logout" />
            خروج
          </button>
        ) : null}
      </div>
    </header>
  );
}

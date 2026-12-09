import Link from "next/link";
import type { ReactNode } from "react";

interface TabLinkProps {
  href: string;
  active: boolean;
  children: ReactNode;
}

export default function TabLink({ href, active, children }: TabLinkProps) {
  return (
    <Link href={href} className={`tab ${active ? "tab-active" : ""}`} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";

interface TabLinkProps {
  href: string;
  active: boolean;
  children: ReactNode;
  className?: string;
}

export default function TabLink({ href, active, children, className }: TabLinkProps) {
  return (
    <Link href={href} className={`tab ${active ? "tab-active" : ""} ${className ?? ""}`} aria-current={active ? "page" : undefined}>
      {active ? <span aria-hidden="true" className="font-bold">✓</span> : null}
      {children}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  ["Home", "/home"],
  ["Log", "/log"],
  ["Feed", "/feed"],
  ["Profile", "/profile"]
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/home") return pathname === "/home";
  if (href === "/feed") return pathname === "/feed" || pathname.startsWith("/feed?");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-md grid-cols-4 border-t border-line bg-ink/95 text-center text-[10px] uppercase tracking-ledger text-muted backdrop-blur-sm">
      {items.map(([label, href]) => {
        const active = isActive(pathname, href);
        return (
          <Link
            className={
              active ? "px-2 py-4 text-paper" : "px-2 py-4 transition hover:text-paper"
            }
            href={href}
            key={href}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

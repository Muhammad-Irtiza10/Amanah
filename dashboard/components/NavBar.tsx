"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/decisions", label: "Live decisions" },
  { href: "/analytics", label: "Analytics" },
  { href: "/verify", label: "Try demo" },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-10 border-b border-neutral-900 bg-[#0a0a0a]/90 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center gap-6 px-4 py-3">
        <Link href="/" className="text-sm font-semibold text-neutral-100">
          Amanah
        </Link>
        <div className="flex gap-5 text-sm">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "text-neutral-100" : "text-neutral-500 hover:text-neutral-300"}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

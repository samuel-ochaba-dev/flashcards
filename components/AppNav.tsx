"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookIcon, HomeIcon, LayersIcon, TimerIcon } from "./icons";

const TABS = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/learn", label: "Learn", icon: BookIcon },
  { href: "/mock", label: "Exams", icon: TimerIcon },
  { href: "/cards", label: "Cards", icon: LayersIcon },
];

// Bottom tab bar on the main screens.
export default function AppNav() {
  const path = usePathname();
  return (
    <nav className="-mx-4 mt-3 shrink-0 border-t border-line bg-surface/80 px-2 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:shadow-[var(--shadow-card)]">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                  active ? "text-brand-600 dark:text-brand-300" : "text-muted hover:text-ink"
                }`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full text-lg transition ${active ? "bg-brand-50 dark:bg-brand-500/15" : ""}`}>
                  <Icon />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

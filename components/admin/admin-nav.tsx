"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type Key = "resumen" | "profesionales";
export type AdminNavItem = { href: string; label: string; key: Key };

const ICONS: Record<Key, LucideIcon> = {
  resumen: LayoutDashboard,
  profesionales: Building2,
};

export function AdminNav({
  items,
  variant = "sidebar",
}: {
  items: AdminNavItem[];
  variant?: "sidebar" | "mobile";
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  if (variant === "mobile") {
    return (
      <nav className="flex gap-1 overflow-x-auto">
        {items.map((n) => {
          const Icon = ICONS[n.key];
          const active = isActive(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {n.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="grid gap-1">
      {items.map((n) => {
        const Icon = ICONS[n.key];
        const active = isActive(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

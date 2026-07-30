"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  Users,
  Settings,
  Repeat,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

export type NavKey =
  | "dashboard"
  | "agenda"
  | "recupero"
  | "servicios"
  | "pacientes"
  | "ajustes";

export type NavItem = { href: string; label: string; key: NavKey };

const ICONS: Record<NavKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  agenda: CalendarDays,
  recupero: Repeat,
  servicios: Sparkles,
  pacientes: Users,
  ajustes: Settings,
};

export function PanelNav({
  items,
  variant = "sidebar",
}: {
  items: NavItem[];
  variant?: "sidebar" | "mobile";
}) {
  const pathname = usePathname();

  if (variant === "mobile") {
    return (
      <nav className="flex gap-1 overflow-x-auto">
        {items.map((n) => {
          const Icon = ICONS[n.key];
          const active = pathname.startsWith(n.href);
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
        const active = pathname.startsWith(n.href);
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

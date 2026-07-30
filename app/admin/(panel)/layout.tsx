import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";

import { requireAdmin } from "@/lib/auth-admin";
import { Button } from "@/components/ui/button";
import { AdminNav, type AdminNavItem } from "@/components/admin/admin-nav";
import { adminLogout } from "../actions";

export const dynamic = "force-dynamic";

const nav: AdminNavItem[] = [
  { href: "/admin", label: "Resumen", key: "resumen" },
  { href: "/admin/profesionales", label: "Profesionales", key: "profesionales" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-card/60 p-4 lg:flex">
        <div className="flex items-center gap-2.5 px-1 py-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground text-background">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold leading-tight">Turnia</p>
            <p className="text-xs text-muted-foreground">Administración</p>
          </div>
        </div>

        <div className="my-4 h-px bg-border" />

        <AdminNav items={nav} />

        <div className="mt-auto grid gap-1 pt-4">
          <p className="truncate px-3 text-xs text-muted-foreground">
            {user.email}
          </p>
          <form action={adminLogout}>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </Button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Link href="/admin" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="font-semibold">Turnia</span>
            </Link>
            <form action={adminLogout}>
              <Button variant="ghost" size="icon" aria-label="Cerrar sesión">
                <LogOut className="h-4 w-4" />
              </Button>
            </form>
          </div>
          <div className="px-3 pb-2">
            <AdminNav items={nav} variant="mobile" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 animate-fade-in p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

import Link from "next/link";
import { ExternalLink, LogOut, ShieldAlert, Eye } from "lucide-react";

import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional, subscriptionActive } from "@/lib/auth-tenant";
import { cap, initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PanelNav, type NavItem } from "@/components/panel/panel-nav";
import { tenantLogout, stopImpersonating } from "../actions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pro, impersonating } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  const nav: NavItem[] = [
    { href: `/panel/dashboard`, label: "Dashboard", key: "dashboard" },
    { href: `/panel/agenda`, label: "Agenda", key: "agenda" },
    { href: `/panel/recupero`, label: "Recupero", key: "recupero" },
    { href: `/panel/servicios`, label: cap(c.servicePlural), key: "servicios" },
    { href: `/panel/pacientes`, label: cap(c.clientPlural), key: "pacientes" },
    { href: `/panel/ajustes`, label: "Ajustes", key: "ajustes" },
  ];

  // Gating de suscripción: pausada/cancelada bloquea el panel (salvo super-admin viéndolo).
  if (!subscriptionActive(pro) && !impersonating) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-bold">Suscripción inactiva</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tu suscripción a Turnia está {pro.subStatus}. Para reactivar el
            acceso a tu panel, contactá al equipo de Turnia.
          </p>
          <form action={tenantLogout} className="mt-6">
            <Button variant="outline" size="sm">
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </Button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {impersonating && (
        <div className="flex items-center justify-between gap-3 bg-amber-500 px-4 py-2 text-sm font-medium text-amber-950">
          <span className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Estás viendo el panel de <b>{pro.name}</b> como Turnia.
          </span>
          <form action={stopImpersonating}>
            <button className="rounded-md bg-amber-950/10 px-2.5 py-1 text-xs font-semibold hover:bg-amber-950/20">
              Volver a Turnia
            </button>
          </form>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-card/60 p-4 lg:flex">
          <div className="flex items-center gap-3 px-1 py-2">
            <Avatar>
              <AvatarFallback>{initials(pro.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-semibold leading-tight">{pro.name}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </div>
          </div>

          <div className="my-4 h-px bg-border" />

          <PanelNav items={nav} />

          <div className="mt-auto grid gap-1 pt-4">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="justify-start text-muted-foreground"
            >
              <Link href={`/${pro.slug}`} target="_blank">
                <ExternalLink className="h-4 w-4" />
                Ver página pública
              </Link>
            </Button>
            <form action={tenantLogout}>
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

        {/* Contenido */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar (mobile) */}
          <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur lg:hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs">
                    {initials(pro.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold leading-tight">
                    {pro.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{c.label}</p>
                </div>
              </div>
              <form action={tenantLogout}>
                <Button variant="ghost" size="icon" aria-label="Cerrar sesión">
                  <LogOut className="h-4 w-4" />
                </Button>
              </form>
            </div>
            <div className="px-3 pb-2">
              <PanelNav items={nav} variant="mobile" />
            </div>
          </header>

          <main className="mx-auto w-full max-w-5xl flex-1 animate-fade-in p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

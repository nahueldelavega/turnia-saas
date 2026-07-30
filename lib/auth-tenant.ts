import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { professionals, type Professional } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/auth-admin";

// Cookie con la que un super-admin "entra" al panel de un profesional (soporte).
export const IMPERSONATE_COOKIE = "turnia_impersonate";

export type TenantContext = {
  pro: Professional;
  impersonating: boolean;
};

// Resuelve el profesional (tenant) del usuario logueado — login centralizado, sin slug.
// - Profesional normal: su tenant por owner_id.
// - Super-admin con cookie de impersonación: el tenant impersonado.
// Sin sesión o sin tenant → redirige al login del profesional. Guard del panel /panel.
export async function requireProfessional(): Promise<TenantContext> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/panel/login");

  // ¿Super-admin entrando al panel de un profesional?
  const imp = cookies().get(IMPERSONATE_COOKIE)?.value;
  if (imp && isAdminEmail(user.email)) {
    const [pro] = await db
      .select()
      .from(professionals)
      .where(eq(professionals.id, imp))
      .limit(1);
    if (pro) return { pro, impersonating: true };
  }

  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.ownerId, user.id))
    .limit(1);

  if (!pro) redirect("/panel/login?no_tenant=1");
  return { pro, impersonating: false };
}

// Verifica que el usuario logueado sea dueño de (o esté impersonando) un tenant,
// para usar en server actions. Devuelve el tenant o null.
export async function ownedTenant(): Promise<Professional | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const imp = cookies().get(IMPERSONATE_COOKIE)?.value;
  if (imp && isAdminEmail(user.email)) {
    const [pro] = await db
      .select()
      .from(professionals)
      .where(eq(professionals.id, imp))
      .limit(1);
    if (pro) return pro;
  }

  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.ownerId, user.id))
    .limit(1);
  return pro ?? null;
}

// La suscripción permite operar el panel (gating).
export function subscriptionActive(pro: Professional): boolean {
  return pro.subStatus === "activa" || pro.subStatus === "trial";
}

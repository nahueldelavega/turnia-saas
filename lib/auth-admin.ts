import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Super-admins de Turnia: allowlist por email (env TURNIA_ADMIN_EMAILS).
export function adminEmails(): string[] {
  return (process.env.TURNIA_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return adminEmails().includes(email.toLowerCase());
}

// Devuelve el usuario si está logueado y es super-admin; si no, null.
export async function getAdminUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) return null;
  return user;
}

// Guard del panel /admin. Sin sesión o sin permiso → al login del admin.
export async function requireAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}

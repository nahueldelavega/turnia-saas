import { cookies } from "next/headers";

// Sesión del PACIENTE (liviana, por teléfono). En producción será OTP por WhatsApp.
// La sesión del PROFESIONAL es auth real con Supabase (ver lib/auth-tenant.ts).
export const clientCookieName = (slug: string) => `turnia_client_${slug}`;

export function getClientPhone(slug: string): string | null {
  return cookies().get(clientCookieName(slug))?.value ?? null;
}

import { createClient } from "@supabase/supabase-js";

// Cliente de Supabase con SERVICE ROLE — bypassa RLS y permite operaciones de
// administración (crear usuarios Auth, etc.). SOLO usar en server-side y dentro
// de superficies protegidas (panel /admin). Nunca exponer al cliente.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

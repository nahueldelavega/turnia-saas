import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Mapea el subdominio a una ruta interna. Sólo activo si NEXT_PUBLIC_ROOT_DOMAIN
// está definido (producción con wildcard DNS). Sin él → modo paths (Railway/demo).
//   app.dominio    → /panel/...   (panel del profesional)
//   admin.dominio  → /admin/...
//   {slug}.dominio → /{slug}/...  (booking público del profesional)
//   dominio / www  → sin rewrite (landing + paths)
function resolveInternalPath(request: NextRequest): string | null {
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  if (!root) return null;

  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (!host.endsWith(root)) return null; // dominio de Railway u otro → paths

  const sub = host === root ? "" : host.slice(0, host.length - root.length - 1);
  if (sub === "" || sub === "www") return null;

  // El subdominio "app" mapea al segmento interno "/panel" (evita carpeta app/app).
  const base = sub === "app" ? "/panel" : `/${sub}`;

  const path = request.nextUrl.pathname;
  if (path === base || path.startsWith(`${base}/`)) return null; // ya prefijado
  return `${base}${path === "/" ? "" : path}`;
}

// Refresca la sesión de Supabase en cada request y aplica el ruteo por subdominio.
export async function updateSession(request: NextRequest) {
  const url = request.nextUrl.clone();
  const internalPath = resolveInternalPath(request);
  const doRewrite = internalPath !== null && internalPath !== url.pathname;
  if (doRewrite) url.pathname = internalPath!;

  const makeResponse = () =>
    doRewrite
      ? NextResponse.rewrite(url, { request })
      : NextResponse.next({ request });

  let response = makeResponse();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = makeResponse();
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  await supabase.auth.getUser();
  return response;
}

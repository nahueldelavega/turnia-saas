import { NextRequest } from "next/server";

import { isConfigured, sendText, sendTemplate } from "@/lib/whatsapp";

// Ruta SOLO para desarrollo: dispara un envío de prueba a WHATSAPP_TEST_RECIPIENT.
// En producción responde 404 (no queda como superficie pública en Railway).
//
//   GET /api/whatsapp/test              → plantilla hello_world (inicia conversación)
//   GET /api/whatsapp/test?mode=text    → texto libre (requiere ventana de 24 h abierta)
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }

  const to = process.env.WHATSAPP_TEST_RECIPIENT;
  if (!to) {
    return Response.json(
      { error: "Falta WHATSAPP_TEST_RECIPIENT en .env.local" },
      { status: 400 },
    );
  }
  if (!isConfigured()) {
    return Response.json(
      { error: "Falta WHATSAPP_TOKEN o WHATSAPP_PHONE_NUMBER_ID en .env.local" },
      { status: 400 },
    );
  }

  const mode = req.nextUrl.searchParams.get("mode") ?? "template";
  const result =
    mode === "text"
      ? await sendText(to, "Prueba de Turnia ✅ — WhatsApp Cloud API conectado.")
      : await sendTemplate(to, "hello_world", "en_US");

  return Response.json({ mode, to, result });
}

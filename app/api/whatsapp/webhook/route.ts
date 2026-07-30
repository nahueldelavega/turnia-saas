import { NextRequest } from "next/server";

// Webhook de WhatsApp Cloud API.
// - GET: verificación (Meta manda hub.challenge al configurar el webhook).
// - POST: eventos entrantes (mensajes del paciente + estados de entrega).
//
// Config del webhook en Meta → Callback URL: https://<tu-dominio>/api/whatsapp/webhook
// y Verify token = WHATSAPP_VERIFY_TOKEN (string a tu elección, el mismo acá y allá).

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  // Fase 1: solo logueamos para ver el tráfico. La lógica real (OTP del paciente,
  // "reservá en X min" del recupero, etc.) se engancha acá más adelante.
  try {
    const value = body?.entry?.[0]?.changes?.[0]?.value;
    for (const m of value?.messages ?? []) {
      console.log("[wa] mensaje entrante", {
        from: m.from,
        type: m.type,
        text: m.text?.body,
      });
    }
    for (const s of value?.statuses ?? []) {
      console.log("[wa] estado", {
        id: s.id,
        status: s.status,
        to: s.recipient_id,
      });
    }
  } catch (e) {
    console.error("[wa] error procesando webhook", e);
  }

  // Siempre 200: si devolvemos error, Meta reintenta en loop.
  return new Response("OK", { status: 200 });
}

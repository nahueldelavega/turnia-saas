// Cliente de WhatsApp Cloud API (Meta) — Fase 1: envío saliente (texto/plantilla).
//
// Config por env (ver docs-fundacionales/whatsapp_setup.md):
//   WHATSAPP_TOKEN            token de acceso (temporal en dev, permanente en prod)
//   WHATSAPP_PHONE_NUMBER_ID  id del número emisor (al principio, el número de PRUEBA de Meta)
//   WHATSAPP_GRAPH_VERSION    opcional, default v21.0
//
// Mientras no haya token configurado, `isConfigured()` es false y los envíos
// devuelven `{ ok: false, skipped: true }` en vez de romper: el resto del MVP
// sigue andando sin WhatsApp (recordatorios/recupero quedan como no-op).
//
// ⚠️ Regla de Meta: el TEXTO libre solo se puede enviar dentro de la ventana de
// 24 h que abre el paciente al escribirte. Para INICIAR una conversación (o fuera
// de esa ventana) hay que usar una PLANTILLA aprobada (`sendTemplate`).

const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION ?? "v21.0";

export function isConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
  );
}

export type SendResult =
  | { ok: true; id: string }
  | { ok: false; skipped: true }
  | { ok: false; error: string };

// La API espera el número en E.164 sin '+' ni separadores (ej. 5493816198161).
export function toWaNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function post(payload: Record<string, unknown>): Promise<SendResult> {
  if (!isConfigured()) return { ok: false, skipped: true };

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.error?.message ?? `HTTP ${res.status}` };
    }
    return { ok: true, id: data?.messages?.[0]?.id ?? "" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Mensaje de texto libre. Solo válido dentro de la ventana de 24 h del paciente. */
export function sendText(to: string, body: string): Promise<SendResult> {
  return post({
    to: toWaNumber(to),
    type: "text",
    text: { preview_url: false, body },
  });
}

/**
 * Mensaje de plantilla aprobada. Única forma de INICIAR una conversación
 * (recordatorios, recupero, etc.). `components` para las variables de la plantilla.
 */
export function sendTemplate(
  to: string,
  name: string,
  languageCode = "es_AR",
  components?: unknown[],
): Promise<SendResult> {
  return post({
    to: toWaNumber(to),
    type: "template",
    template: {
      name,
      language: { code: languageCode },
      ...(components ? { components } : {}),
    },
  });
}

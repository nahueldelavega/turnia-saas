"use client";

import { useEffect } from "react";

/**
 * Fuerza el scroll al tope al montar. Se usa después de reservar (página de
 * confirmación) y cuando vuelve un banner de aviso, porque el `redirect()` de
 * Next puede conservar la posición de scroll y la persona no ve el mensaje.
 */
export function ScrollToTop() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);
  return null;
}

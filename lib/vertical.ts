// Identidad + terminología por vertical. El "theming" de Turnia: la misma
// plataforma se siente hecha a medida para cada rubro (idea de Nahuel).
// La paleta vive en globals.css (data-theme); acá van los textos.

export type Vertical = "kine" | "estetica";

export const verticalCopy = {
  kine: {
    label: "Kinesiología",
    client: "paciente",
    clientPlural: "pacientes",
    appointment: "sesión",
    appointmentPlural: "sesiones",
    service: "tratamiento",
    servicePlural: "tratamientos",
    bookCta: "Reservar sesión",
    tagline: "Turnos y tratamientos, ordenados.",
  },
  estetica: {
    label: "Estética",
    client: "cliente",
    clientPlural: "clientes",
    appointment: "turno",
    appointmentPlural: "turnos",
    service: "servicio",
    servicePlural: "servicios",
    bookCta: "Reservar turno",
    tagline: "Tu agenda, siempre impecable.",
  },
} as const;

export function copyFor(v: Vertical) {
  return verticalCopy[v];
}

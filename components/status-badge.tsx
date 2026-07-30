import {
  CalendarClock,
  CheckCircle2,
  CircleCheck,
  XCircle,
  CalendarSync,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

type Status =
  | "reservado"
  | "confirmado"
  | "completado"
  | "cancelado"
  | "reprogramado";

const MAP: Record<
  Status,
  {
    label: string;
    variant: "info" | "success" | "secondary" | "destructive";
    Icon: typeof CalendarClock;
  }
> = {
  reservado: { label: "Reservado", variant: "info", Icon: CalendarClock },
  confirmado: { label: "Confirmado", variant: "success", Icon: CheckCircle2 },
  completado: { label: "Completado", variant: "secondary", Icon: CircleCheck },
  cancelado: { label: "Cancelado", variant: "destructive", Icon: XCircle },
  reprogramado: {
    label: "Reprogramado",
    variant: "secondary",
    Icon: CalendarSync,
  },
};

export function StatusBadge({ status }: { status: string }) {
  const s = MAP[status as Status] ?? MAP.reservado;
  return (
    <Badge variant={s.variant}>
      <s.Icon className="h-3 w-3" />
      {s.label}
    </Badge>
  );
}

import { CheckCircle2, Clock, PauseCircle, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";

type Sub = "trial" | "activa" | "pausada" | "cancelada";

const MAP: Record<
  Sub,
  {
    label: string;
    variant: "success" | "info" | "warning" | "destructive";
    Icon: typeof Clock;
  }
> = {
  activa: { label: "Activa", variant: "success", Icon: CheckCircle2 },
  trial: { label: "Trial", variant: "info", Icon: Clock },
  pausada: { label: "Pausada", variant: "warning", Icon: PauseCircle },
  cancelada: { label: "Cancelada", variant: "destructive", Icon: XCircle },
};

export function SubStatusBadge({ status }: { status: string }) {
  const s = MAP[status as Sub] ?? MAP.trial;
  return (
    <Badge variant={s.variant}>
      <s.Icon className="h-3 w-3" />
      {s.label}
    </Badge>
  );
}

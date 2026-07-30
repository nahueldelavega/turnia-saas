"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUSES = [
  { value: "reservado", label: "Reservado" },
  { value: "confirmado", label: "Confirmado" },
  { value: "completado", label: "Completado" },
  { value: "cancelado", label: "Cancelado" },
];

export function StatusSelect({
  id,
  value,
  action,
}: {
  id: string;
  value: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const [val, setVal] = useState(value);
  const [pending, startTransition] = useTransition();

  function onChange(next: string) {
    const prev = val;
    setVal(next);
    const fd = new FormData();
    fd.set("id", id);
    fd.set("status", next);
    startTransition(async () => {
      try {
        await action(fd);
        toast.success("Estado actualizado");
      } catch {
        setVal(prev);
        toast.error("No se pudo actualizar");
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={val} onValueChange={onChange} disabled={pending}>
        <SelectTrigger className="h-8 w-[140px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pending && (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}

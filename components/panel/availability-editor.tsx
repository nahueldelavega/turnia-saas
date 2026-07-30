"use client";

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WeeklyAvailability } from "@/db/schema";
import { saveAvailability } from "@/app/panel/actions";

// Orden de visualización: lunes primero. Las claves son getDay() (0=Dom..6=Sáb).
const DAYS: { key: string; label: string }[] = [
  { key: "1", label: "Lunes" },
  { key: "2", label: "Martes" },
  { key: "3", label: "Miércoles" },
  { key: "4", label: "Jueves" },
  { key: "5", label: "Viernes" },
  { key: "6", label: "Sábado" },
  { key: "0", label: "Domingo" },
];

type Range = { start: string; end: string };
type DayState = { enabled: boolean; ranges: Range[] };

const timeInputCls =
  "h-9 rounded-md border border-input bg-background px-2 text-sm shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AvailabilityEditor({
  initial,
}: {
  initial: WeeklyAvailability | null;
}) {
  const [days, setDays] = useState<Record<string, DayState>>(() => {
    const s: Record<string, DayState> = {};
    for (const d of DAYS) {
      const ranges = initial?.[d.key];
      s[d.key] =
        ranges && ranges.length
          ? { enabled: true, ranges: ranges.map((r) => ({ ...r })) }
          : { enabled: false, ranges: [{ start: "09:00", end: "18:00" }] };
    }
    return s;
  });

  // Payload sanitizado que viaja en el hidden input (siempre en sync con el estado).
  const payload: WeeklyAvailability = {};
  for (const d of DAYS) {
    const st = days[d.key];
    if (!st.enabled) continue;
    const clean = st.ranges.filter((r) => r.start && r.end && r.start < r.end);
    if (clean.length) payload[d.key] = clean;
  }

  const update = (key: string, fn: (s: DayState) => DayState) =>
    setDays((prev) => ({ ...prev, [key]: fn(prev[key]) }));

  const toggle = (key: string) =>
    update(key, (s) => ({ ...s, enabled: !s.enabled }));

  const addRange = (key: string) =>
    update(key, (s) => ({
      ...s,
      ranges: [...s.ranges, { start: "09:00", end: "18:00" }],
    }));

  const removeRange = (key: string, i: number) =>
    update(key, (s) => ({
      ...s,
      ranges: s.ranges.filter((_, idx) => idx !== i),
    }));

  const setRange = (
    key: string,
    i: number,
    field: keyof Range,
    value: string,
  ) =>
    update(key, (s) => ({
      ...s,
      ranges: s.ranges.map((r, idx) =>
        idx === i ? { ...r, [field]: value } : r,
      ),
    }));

  return (
    <form action={saveAvailability} className="space-y-2.5">
      <input type="hidden" name="availability" value={JSON.stringify(payload)} />

      {DAYS.map((d) => {
        const st = days[d.key];
        return (
          <div
            key={d.key}
            className={cn(
              "rounded-lg border p-3 transition-colors",
              st.enabled ? "border-border bg-card" : "border-dashed bg-muted/30",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={st.enabled}
                  onChange={() => toggle(d.key)}
                  className="h-4 w-4 accent-primary"
                />
                <span className="text-sm font-medium">{d.label}</span>
              </label>
              {st.enabled ? (
                <button
                  type="button"
                  onClick={() => addRange(d.key)}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Franja
                </button>
              ) : (
                <span className="text-xs text-muted-foreground">Cerrado</span>
              )}
            </div>

            {st.enabled && (
              <div className="mt-3 space-y-2">
                {st.ranges.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="time"
                      value={r.start}
                      step={900}
                      onChange={(e) =>
                        setRange(d.key, i, "start", e.target.value)
                      }
                      className={timeInputCls}
                    />
                    <span className="text-sm text-muted-foreground">a</span>
                    <input
                      type="time"
                      value={r.end}
                      step={900}
                      onChange={(e) => setRange(d.key, i, "end", e.target.value)}
                      className={timeInputCls}
                    />
                    <button
                      type="button"
                      onClick={() => removeRange(d.key, i)}
                      disabled={st.ranges.length === 1}
                      aria-label="Quitar franja"
                      className="text-muted-foreground hover:text-destructive disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    {r.start >= r.end && (
                      <span className="text-xs text-destructive">
                        Fin debe ser mayor
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      <Button type="submit" className="mt-1">
        <Save className="h-4 w-4" />
        Guardar disponibilidad
      </Button>
    </form>
  );
}

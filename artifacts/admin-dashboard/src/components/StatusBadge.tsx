import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getStatusLabel } from "@/lib/locale";

const variants: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  approved: "bg-green-500/15 text-green-400 border-green-500/30",
  rejected: "bg-red-500/15 text-red-400 border-red-500/30",
  open: "bg-red-500/15 text-red-400 border-red-500/30",
  resolved: "bg-green-500/15 text-green-400 border-green-500/30",
  completed: "bg-green-500/15 text-green-400 border-green-500/30",
  accepted: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  cancelled: "bg-slate-500/15 text-slate-400 border-slate-500/30",
  active: "bg-green-500/15 text-green-400 border-green-500/30",
  inactive: "bg-slate-500/15 text-slate-400 border-slate-500/30",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge className={cn("border font-medium capitalize text-xs", variants[status] ?? "bg-slate-500/15 text-slate-400 border-slate-500/30")}>
      {getStatusLabel(status)}
    </Badge>
  );
}

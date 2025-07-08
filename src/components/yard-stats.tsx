"use client";

import type { Slot } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Warehouse, Boxes, Plug, Ban, CheckCircle } from "lucide-react";

interface YardStatsProps {
  slots: Slot[];
}

export default function YardStats({ slots }: YardStatsProps) {
  if (!slots || slots.length === 0) {
    return null;
  }

  const totalSlots = slots.length;
  const occupiedSlots = slots.filter(s => !s.available).length;
  const blockedSlots = slots.filter(s => s.isBlocked).length;
  
  const trulyAvailableSlots = slots.filter(s => s.available && !s.isBlocked);
  const availableCount = trulyAvailableSlots.length;

  const availableForReefer = trulyAvailableSlots.filter(
    s => !(s.block.startsWith("A05") && s.height === "E")
  ).length;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Warehouse className="text-primary" />
          Resumo do Pátio
        </CardTitle>
        <CardDescription>Estatísticas de ocupação e disponibilidade em tempo real.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-bold text-lg">{availableCount}</p>
              <p className="text-muted-foreground">Posições Livres</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Boxes className="h-5 w-5 text-blue-600" />
            <div>
              <p className="font-bold text-lg">{occupiedSlots}</p>
              <p className="text-muted-foreground">Ocupadas</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Plug className="h-5 w-5 text-cyan-500" />
            <div>
              <p className="font-bold text-lg">{availableForReefer}</p>
              <p className="text-muted-foreground">Vagas para Reefer</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Ban className="h-5 w-5 text-yellow-600" />
            <div>
              <p className="font-bold text-lg">{blockedSlots}</p>
              <p className="text-muted-foreground">Bloqueadas</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4 text-center">
            Total de posições no pátio: {totalSlots}
        </p>
      </CardContent>
    </Card>
  );
}

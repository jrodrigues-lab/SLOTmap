"use client";

import { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { Slot } from "@/types";
import { Ship, X } from "lucide-react";

interface ShipSelectorProps {
  slots: Slot[];
  selectedShip: string | null;
  onSelectShip: (shipName: string | null) => void;
}

export default function ShipSelector({ slots, selectedShip, onSelectShip }: ShipSelectorProps) {
  const shipNames = useMemo(() => 
    [...new Set(slots.filter(s => s.shipName && s.shipName.trim() !== "").map(s => s.shipName!))].sort()
  , [slots]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-3">
          <Ship className="text-primary" />
          Escolha um navio para ver na grade
        </CardTitle>
        <CardDescription>
          Selecione um navio na lista para destacar todas as suas posições no mapa do pátio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
            <Select
                value={selectedShip || ""}
                onValueChange={(value) => onSelectShip(value || null)}
                disabled={shipNames.length === 0}
            >
                <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione um navio..." />
                </SelectTrigger>
                <SelectContent>
                    {shipNames.length === 0 ? (
                      <SelectItem value="no-ships" disabled>Nenhum navio no pátio</SelectItem>
                    ) : (
                      shipNames.map(ship => (
                        <SelectItem key={ship} value={ship}>{ship}</SelectItem>
                      ))
                    )}
                </SelectContent>
            </Select>
            {selectedShip && (
                <Button variant="ghost" size="icon" onClick={() => onSelectShip(null)} aria-label="Limpar seleção">
                    <X className="h-4 w-4" />
                </Button>
            )}
        </div>
      </CardContent>
    </Card>
  );
}

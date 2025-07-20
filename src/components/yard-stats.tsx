"use client";

import { useMemo } from "react";
import type { Slot } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Warehouse, Boxes, Plug, Ban, CheckCircle } from "lucide-react";

interface YardStatsProps {
  slots: Slot[];
}

export default function YardStats({ slots }: YardStatsProps) {

  const stats = useMemo(() => {
    // Safety check: Ensure slots is a valid array before processing
    if (!slots || slots.length === 0) {
      return {
        occupiedSlots: 0,
        blockedSlots: 0,
        availableCount: 0,
        availableForReefer: 0,
        availableByBlock: {},
        totalSlots: 0,
      };
    }
    
    // Process only valid slot objects
    const validSlots = slots.filter(s => s && typeof s === 'object');

    const occupiedSlots = validSlots.filter(s => !s.available).length;
    const blockedSlots = validSlots.filter(s => s.isBlocked).length;
    
    // Ensure slot has the 'block' property before accessing it
    const trulyAvailableSlots = validSlots.filter(s => s.available && !s.isBlocked && s.block);
    const availableCount = trulyAvailableSlots.length;
  
    const availableForReefer = trulyAvailableSlots.filter(
      s => !(s.block.startsWith("A05") && s.height === "E")
    ).length;

    const availableByBlock = trulyAvailableSlots.reduce((acc, slot) => {
      // Additional safety for substring
      const blockKey = slot.block ? slot.block.substring(0, 3) : 'UNK';
      if (!acc[blockKey]) {
        acc[blockKey] = 0;
      }
      acc[blockKey]++;
      return acc;
    }, {} as {[key: string]: number});
  
    return {
      occupiedSlots,
      blockedSlots,
      availableCount,
      availableForReefer,
      availableByBlock,
      totalSlots: validSlots.length,
    }
  }, [slots]);

  const sortedBlocks = Object.keys(stats.availableByBlock).sort();


  if (!slots || slots.length === 0) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Warehouse className="text-primary" />
            Resumo do Pátio
          </CardTitle>
          <CardDescription>
            Visão geral das estatísticas do pátio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Carregue uma planilha para ver os dados.
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Warehouse className="text-primary" />
          Resumo do Pátio
        </CardTitle>
        <CardDescription>
          Visão geral das estatísticas do pátio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
            <div>
              <p className="font-bold text-lg">{stats.availableCount}</p>
              <p className="text-muted-foreground text-xs sm:text-sm">Posições Livres</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Boxes className="h-5 w-5 text-blue-600 shrink-0" />
            <div>
              <p className="font-bold text-lg">{stats.occupiedSlots}</p>
              <p className="text-muted-foreground text-xs sm:text-sm">Ocupadas</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Plug className="h-5 w-5 text-cyan-500 shrink-0" />
            <div>
              <p className="font-bold text-lg">{stats.availableForReefer}</p>
              <p className="text-muted-foreground text-xs sm:text-sm">Vagas para Reefer</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Ban className="h-5 w-5 text-yellow-600 shrink-0" />
            <div>
              <p className="font-bold text-lg">{stats.blockedSlots}</p>
              <p className="text-muted-foreground text-xs sm:text-sm">Bloqueadas</p>
            </div>
          </div>
        </div>

        <div>
            <h4 className="font-semibold text-foreground mb-2">Vagas Livres por Bloco</h4>
            <div className="space-y-2 text-sm">
                {sortedBlocks.map(block => (
                    <div key={block} className="flex justify-between items-center bg-muted/30 p-2 rounded-md">
                        <span className="font-mono text-muted-foreground">{block}</span>
                        <span className="font-semibold text-foreground">{stats.availableByBlock[block]} vagas</span>
                    </div>
                ))}
            </div>
        </div>

        <p className="text-xs text-muted-foreground mt-4 text-center">
            Total de posições no pátio: {stats.totalSlots}
        </p>
        
      </CardContent>
    </Card>
  );
}

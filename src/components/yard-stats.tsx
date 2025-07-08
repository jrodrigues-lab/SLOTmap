"use client";

import { useState } from "react";
import type { Slot } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Warehouse, Boxes, Plug, Ban, CheckCircle, Search } from "lucide-react";
import { Input } from "./ui/input";

interface YardStatsProps {
  slots: Slot[];
}

export default function YardStats({ slots }: YardStatsProps) {
  const [moduleFilter, setModuleFilter] = useState('');

  if (!slots || slots.length === 0) {
    return null;
  }

  const effectiveSlots = moduleFilter
    ? slots.filter(s => s.block.toUpperCase().startsWith(moduleFilter.toUpperCase()))
    : slots;

  const totalInScope = effectiveSlots.length;
  const occupiedSlots = effectiveSlots.filter(s => !s.available).length;
  const blockedSlots = effectiveSlots.filter(s => s.isBlocked).length;
  
  const trulyAvailableSlots = effectiveSlots.filter(s => s.available && !s.isBlocked);
  const availableCount = trulyAvailableSlots.length;

  const availableForReefer = trulyAvailableSlots.filter(
    s => !(s.block.startsWith("A05") && s.height === "E")
  ).length;

  const titleText = moduleFilter && totalInScope > 0 ? `Resumo do Módulo ${moduleFilter.toUpperCase()}` : "Resumo do Pátio";

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Warehouse className="text-primary" />
          {titleText}
        </CardTitle>
        <CardDescription>
          {moduleFilter && totalInScope > 0
            ? `Estatísticas do módulo selecionado.` 
            : `Filtre por módulo ou veja as estatísticas gerais.`
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                  id="module-filter"
                  placeholder="Filtrar por módulo (ex: A0514)"
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  className="pl-9"
              />
            </div>
        </div>

        {totalInScope > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                <div>
                  <p className="font-bold text-lg">{availableCount}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">Posições Livres</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <Boxes className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <p className="font-bold text-lg">{occupiedSlots}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">Ocupadas</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <Plug className="h-5 w-5 text-cyan-500 shrink-0" />
                <div>
                  <p className="font-bold text-lg">{availableForReefer}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">Vagas para Reefer</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <Ban className="h-5 w-5 text-yellow-600 shrink-0" />
                <div>
                  <p className="font-bold text-lg">{blockedSlots}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">Bloqueadas</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4 text-center">
                Total de posições na seleção: {totalInScope}
            </p>
          </>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            {moduleFilter ? `Nenhum módulo encontrado para "${moduleFilter}".` : 'Carregue uma planilha para ver os dados.'}
          </div>
        )}
        
      </CardContent>
    </Card>
  );
}

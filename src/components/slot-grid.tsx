
"use client";

import React, { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";
import { HardDriveUpload, Ship, Warehouse, Ban, CheckCircle, Percent, Trucks, icons, AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { X } from "lucide-react";
import { Separator } from "./ui/separator";

interface SlotGridProps {
  slots: Slot[];
  uniqueShips: string[];
  onToggleSlot: (slotId: string, event: React.MouseEvent) => void;
  onBlockStreet: (moduleId: string, street: string) => void;
  onBlockHeight: (moduleId: string, height: string) => void;
}

const StatCard = ({ title, value, Icon, colorClass, description }: { title: string; value: string | number; Icon: React.ElementType; colorClass?: string; description?: string }) => (
  <Card className="flex-1">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className={cn("h-4 w-4 text-muted-foreground", colorClass)} />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </CardContent>
  </Card>
);

export default function SlotGrid({ slots, uniqueShips, onToggleSlot, onBlockStreet, onBlockHeight }: SlotGridProps) {
  const [shipFilter, setShipFilter] = useState('');
  const hasOccupiedSlots = useMemo(() => slots.some(s => !s.available), [slots]);
  
  const shipFilterSet = useMemo(() => {
    if (shipFilter) {
        return new Set(slots.filter(s => s.shipName === shipFilter).map(s => s.id));
    }
    return null;
  }, [slots, shipFilter]);
  
  const handleShipFilterChange = (value: string) => {
    const newShipFilter = value === 'all' ? '' : value;
    setShipFilter(newShipFilter);
  };

  const getGridData = () => {
    if (slots.length === 0) return null;

    const groupedByBlock = slots.reduce((acc, slot) => {
      const blockKey = slot.block;
      if (!acc[blockKey]) {
        acc[blockKey] = {};
      }
      const moduleKey = `${slot.block}${slot.module}`;
      if (!acc[blockKey][moduleKey]) {
        acc[blockKey][moduleKey] = [];
      }
      acc[blockKey][moduleKey].push(slot);
      return acc;
    }, {} as { [blockKey: string]: { [moduleKey: string]: Slot[] } });

    const sortedBlockKeys = Object.keys(groupedByBlock).sort((a, b) => a.localeCompare(b));

    if (sortedBlockKeys.length === 0) return null;

    return { groupedByBlock, sortedBlockKeys };
  }

  const gridData = getGridData();
  const showEmptyState = !gridData;

  const getStatsDisplay = (slotsForStats: Slot[], isOverall: boolean) => {
    const operationalSlots = slotsForStats.filter(s => s.height !== 'E');

    const cap = operationalSlots.length;
    const bloq = operationalSlots.filter(s => s.isBlocked).length;
    const disp = operationalSlots.filter(s => s.available && !s.isBlocked).length;
    const occupied = cap - disp - bloq;
    const occupiedPercentage = cap > 0 ? (occupied / cap) * 100 : 0;
    const uniqueShipsInBlock = new Set(operationalSlots.filter(s => !s.available && s.shipName).map(s => s.shipName!));
    const nav = uniqueShipsInBlock.size;

     if(isOverall) {
      return (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            <StatCard title="Capacidade Total" value={cap} Icon={Warehouse} />
            <StatCard title="Ocupadas" value={occupied} Icon={AlertCircle} colorClass="text-blue-500" />
            <StatCard title="Disponíveis" value={disp} Icon={CheckCircle} colorClass="text-green-500" />
            <StatCard title="Bloqueadas" value={bloq} Icon={Ban} colorClass="text-amber-500" />
            <StatCard title="Ocupação" value={`${occupiedPercentage.toFixed(0)}%`} Icon={Percent} colorClass="text-blue-500" />
            <StatCard title="Navios" value={nav} Icon={Ship} colorClass="text-purple-500" />
        </div>
      )
    }

    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground font-sans">
            <div className="flex items-baseline gap-1.5"><span className="font-semibold">CAP:</span><span className="font-bold text-base text-foreground">{cap}</span></div>
            <div className="flex items-baseline gap-1.5"><span className="font-semibold">BLOQ:</span><span className="font-bold text-base text-amber-500">{bloq}</span></div>
            <div className="flex items-baseline gap-1.5"><span className="font-semibold">NAV:</span><span className="font-bold text-base text-purple-500">{nav}</span></div>
            <div className="flex items-baseline gap-1.5"><span className="font-semibold">%OCUP:</span><span className="font-bold text-base text-blue-500">{occupiedPercentage.toFixed(0)}%</span></div>
            <div className="flex items-baseline gap-1.5"><span className="font-semibold">DISP:</span><span className="font-bold text-base text-green-500">{disp}</span></div>
        </div>
    );
  };
  
  const overallStatsDisplay = useMemo(() => {
    if (!hasOccupiedSlots) return null;
    return getStatsDisplay(slots, true);
  }, [slots, hasOccupiedSlots]);


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl">Mapa de Posições do Pátio</CardTitle>
        <CardDescription>
          Clique duas vezes para ocupar/liberar. Shift + Duplo Clique para bloquear/desbloquear. Use 'X' para bloquear uma rua inteira e clique na letra da fileira para bloquear a fileira.
        </CardDescription>

        {overallStatsDisplay && (
           <div className="pt-4 border-t mt-4 space-y-2">
                <h4 className="text-sm font-semibold text-primary mb-2">Estatísticas Gerais do Pátio</h4>
                {overallStatsDisplay}
           </div>
        )}

        <div className="pt-4 border-t mt-4 space-y-4">
            <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
              <Label className="flex items-center gap-2 font-semibold text-sm mr-2 shrink-0">
                  <Ship className="h-4 w-4" />
                  Filtrar por Navio:
              </Label>
              <Select
                value={shipFilter}
                onValueChange={handleShipFilterChange}
                disabled={uniqueShips.length === 0}
              >
                <SelectTrigger className="w-full sm:w-[280px]">
                  <SelectValue placeholder="Selecione um navio..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Navios</SelectItem>
                  {uniqueShips.map(ship => (
                    <SelectItem key={ship} value={ship}>{ship}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {showEmptyState ? (
          <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg text-center text-muted-foreground">
            <HardDriveUpload className="w-12 h-12 mb-4" />
            <h3 className="text-lg font-semibold">
                Aguardando dados
            </h3>
            <p className="text-sm">
                O mapa do pátio está pronto. Carregue uma planilha de ocupação para preenchê-lo.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-8 p-1">
            {gridData.sortedBlockKeys.map(blockKey => {
              const blockModules = gridData.groupedByBlock[blockKey];
              const blockSlots = Object.values(blockModules).flat();
              const statsDisplay = hasOccupiedSlots ? getStatsDisplay(blockSlots, false) : null;
              const sortedModuleKeys = Object.keys(blockModules).sort((a,b) => a.localeCompare(b));

              return (
                <div key={blockKey} className="w-full">
                  <div className="mb-2">
                    <div className="flex items-center gap-4">
                      <h3 className="text-lg font-bold text-primary tracking-tight">
                          Bloco: {blockKey}
                      </h3>
                      {statsDisplay && <div className="text-xs font-medium text-muted-foreground">{statsDisplay}</div>}
                    </div>
                    <Separator className="mt-2" />
                  </div>
                  <div className="flex flex-row items-start gap-2 overflow-x-auto pb-4">
                  {sortedModuleKeys.map(moduleKey => {
                    const moduleSlots = blockModules[moduleKey];
                    const moduleSlotsMap = new Map(moduleSlots.map(s => [`${s.street}-${s.height}`, s]));

                    const streetsInModule = [...new Set(moduleSlots.map(s => s.street))].sort((a,b) => parseInt(a, 10) - parseInt(b, 10));
                    const heightsInModule = [...new Set(moduleSlots.map(s => s.height))].sort((a,b) => b.localeCompare(a));
                    
                    const operationalSlots = moduleSlots.filter(s => s.height !== 'E');
                    const blockedSlotsInModule = operationalSlots.filter(s => s.isBlocked).length;
                    const availableSlotsInModule = operationalSlots.filter(s => s.available && !s.isBlocked).length;
                    const totalOperationalSlots = operationalSlots.length;
                    
                    const subModuleKey = moduleKey.substring(3);
                    const revezamentoSubModulesA02_A04 = ['38', '42'];
                    const revezamentoSubModulesA05 = ['42', '46'];
                    
                    let isRevezamentoModule = false;
                    if ((blockKey === 'A02' || blockKey === 'A03' || blockKey === 'A04') && revezamentoSubModulesA02_A04.includes(subModuleKey)) {
                        isRevezamentoModule = true;
                    } else if (blockKey === 'A05' && revezamentoSubModulesA05.includes(subModuleKey)) {
                        isRevezamentoModule = true;
                    }

                    return (
                      <div key={moduleKey} className="flex-shrink-0">
                        <div 
                          className="grid bg-border border-l border-t border-border"
                          style={{
                            gridTemplateColumns: `auto repeat(${streetsInModule.length}, minmax(0, auto))`,
                          }}
                        >
                          {/* Row for block buttons */}
                          <div className="bg-card border-r border-b border-border" />
                          {streetsInModule.map(street => (
                            <div key={`btn-header-${street}`} className="h-4 w-4 flex items-center justify-center bg-card border-r border-b border-border">
                              <button
                                onClick={() => onBlockStreet(moduleKey, street)}
                                className="bg-amber-400 text-amber-900 rounded-full h-3 w-3 flex items-center justify-center text-[6px] hover:bg-amber-500 transition-colors"
                                aria-label={`Bloquear rua ${street} no módulo ${moduleKey}`}
                                title={`Bloquear rua ${street}`}
                              >
                                <X className="h-2 w-2" />
                              </button>
                            </div>
                          ))}
                          
                          {/* Row for street numbers */}
                          <div className="bg-card border-r border-b border-border" />
                          {streetsInModule.map(street => (
                            <div key={`street-header-${street}`} className="h-4 w-4 text-center font-bold text-[8px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                              {street}
                            </div>
                          ))}

                          {heightsInModule.map(h => (
                            <React.Fragment key={h}>
                              <div className="h-4 w-4 text-center font-bold text-[8px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                                  <button
                                    onClick={() => onBlockHeight(moduleKey, h)}
                                    className={cn(
                                      "transition-colors h-full w-full flex items-center justify-center",
                                      h === 'E'
                                        ? "hover:text-amber-600"
                                        : "hover:text-destructive"
                                    )}
                                    aria-label={`Bloquear fileira ${h} no módulo ${moduleKey}`}
                                    title={`Bloquear fileira ${h}`}
                                >
                                    {h}
                                </button>
                              </div>
                              {streetsInModule.map(street => {
                                const slot = moduleSlotsMap.get(`${street}-${h}`);
                                
                                if (!slot) {
                                  return <div key={`${street}-${h}`} className="bg-muted/20 h-4 w-4 border-r border-b border-border" />;
                                }
                                
                                const isShipFiltered = !!shipFilterSet?.has(slot.id);

                                return (
                                  <div key={slot.id} className="border-r border-b border-border">
                                    <SlotComponent
                                      slot={slot}
                                      onDoubleClick={(e) => onToggleSlot(slot.id, e)}
                                      isShipFiltered={isShipFiltered}
                                    />
                                  </div>
                                );
                              })}
                            </React.Fragment>
                          ))}
                        </div>
                        <div className={cn(
                          "text-center text-white p-1 rounded-b-md font-mono text-[9px] leading-tight",
                            isRevezamentoModule ? "bg-red-700" : "bg-primary"
                          )}>
                            <div className="font-bold text-[10px]">{moduleKey}</div>
                            <div className={cn(
                              "text-[8px] font-bold opacity-80",
                              availableSlotsInModule > 0 ? "text-green-300" : "text-amber-300"
                            )}>
                                {`D: ${availableSlotsInModule}/${totalOperationalSlots - blockedSlotsInModule}`}
                            </div>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

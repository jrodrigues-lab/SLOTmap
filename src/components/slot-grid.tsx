"use client";

import React, { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";
import { HardDriveUpload, Ship } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Separator } from "./ui/separator";
import { Button } from "./ui/button";
import { X } from "lucide-react";

interface SlotGridProps {
  slots: Slot[];
  uniqueShips: string[];
  onToggleSlot: (slotId: string, event: React.MouseEvent) => void;
  onBlockStreet: (blockId: string, street: string) => void;
  onBlockHeight: (blockId: string, height: string) => void;
}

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

    const groupedByModule = slots.reduce((acc, slot) => {
      const key = slot.module;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(slot);
      return acc;
    }, {} as { [key: string]: Slot[] });

    const sortedModuleKeys = Object.keys(groupedByModule).sort((a, b) => a.localeCompare(b));

    if (sortedModuleKeys.length === 0) return null;

    return { groupedByModule, sortedModuleKeys };
  }

  const gridData = getGridData();
  const showEmptyState = !gridData;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-xl">Mapa de Posições do Pátio</CardTitle>
        <CardDescription className="text-xs">
          Clique duas vezes para ocupar/liberar. Shift + Duplo Clique para bloquear/desbloquear. Use 'X' para bloquear uma rua inteira e clique na letra da fileira para bloquear a fileira.
        </CardDescription>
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
          <div className="flex flex-col items-start gap-y-8 p-1">
            {gridData.sortedModuleKeys.map(moduleKey => {
              const moduleSlots = gridData.groupedByModule[moduleKey];
              let statsDisplay;
              
              if (['A02', 'A03', 'A04', 'A05'].includes(moduleKey) && hasOccupiedSlots) {
                  let capacity = 0;
                  let blockedInGate = 0;
                  let occupiedInRevezamento = 0;
                  let availableInGate = 0;
                  let navStat = 0;

                  if (['A02', 'A03', 'A04'].includes(moduleKey)) {
                    const revezamentoActive = moduleSlots.some(s => s.block === `${moduleKey}42` && s.cargoType === 'reefer');
                    const allCapacitySubModules = ['06', '10', '14', '18', '22', '26', '30', '34', '38'];
                    const gateOperationalSubModules = revezamentoActive ? allCapacitySubModules.filter(sm => sm !== '38') : allCapacitySubModules;
                    
                    const gateSubModules = gateOperationalSubModules;
                    
                    const capacityBlockKeys = allCapacitySubModules.map(sm => `${moduleKey}${sm}`);
                    const gateBlockKeys = gateSubModules.map(sm => `${moduleKey}${sm}`);
                    const revezamentoBlockKeys = [`${moduleKey}38`, `${moduleKey}42`];

                    const capacitySlots = moduleSlots.filter(s => capacityBlockKeys.includes(s.block) && s.height !== 'E');
                    const gateSlots = moduleSlots.filter(s => gateBlockKeys.includes(s.block) && s.height !== 'E');
                    const revezamentoSlots = moduleSlots.filter(s => revezamentoBlockKeys.includes(s.block) && s.height !== 'E');
                    
                    capacity = capacitySlots.length;
                    blockedInGate = gateSlots.filter(s => s.isBlocked).length;
                    occupiedInRevezamento = revezamentoActive ? revezamentoSlots.filter(s => !s.available).length : 0;
                    availableInGate = gateSlots.filter(s => s.available && !s.isBlocked).length;
                    
                    if (shipFilter) {
                      navStat = gateSlots.filter(s => s.shipName === shipFilter && !s.isBlocked && !s.available).length;
                    }

                  } else if (moduleKey === 'A05') {
                    const gateSubModules = ['06', '10', '14', '18', '26', '30', '34', '38'];
                    const revezamentoSubModules = ['42', '46'];
                    
                    const gateBlockKeys = gateSubModules.map(sm => `${moduleKey}${sm}`);
                    const revezamentoBlockKeys = revezamentoSubModules.map(sm => `${moduleKey}${sm}`);

                    const gateSlots = moduleSlots.filter(s => gateBlockKeys.includes(s.block) && s.height !== 'E');
                    const revezamentoSlots = moduleSlots.filter(s => revezamentoBlockKeys.includes(s.block) && s.height !== 'E');

                    capacity = gateSlots.length;
                    blockedInGate = gateSlots.filter(s => s.isBlocked).length;
                    occupiedInRevezamento = revezamentoSlots.filter(s => !s.available).length;
                    availableInGate = gateSlots.filter(s => s.available && !s.isBlocked).length;

                     if (shipFilter) {
                      navStat = gateSlots.filter(s => s.shipName === shipFilter && !s.isBlocked && !s.available).length;
                    }
                  }
                  
                  const occupiedPercentage = capacity > 0 ? ((capacity - availableInGate) / capacity) * 100 : 0;

                  statsDisplay = (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] sm:text-xs">
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-semibold text-muted-foreground">CAP</span>
                            <span className="font-bold text-lg text-blue-500">{capacity}</span>
                        </div>
                         <div className="flex items-baseline gap-1.5">
                            <span className="font-semibold text-muted-foreground">BLOQ</span>
                            <span className="font-bold text-lg text-amber-500">{blockedInGate}</span>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-semibold text-muted-foreground">REV</span>
                            <span className="font-bold text-lg text-destructive">{occupiedInRevezamento}</span>
                        </div>
                        {shipFilter && (
                           <div className="flex items-baseline gap-1.5">
                              <span className="font-semibold text-muted-foreground">NAV</span>
                              <span className="font-bold text-lg text-black dark:text-white">{navStat}</span>
                           </div>
                        )}
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-semibold text-muted-foreground">%Ocup</span>
                            <span className="font-bold text-lg text-blue-500">{occupiedPercentage.toFixed(0)}%</span>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-semibold text-muted-foreground">DISP</span>
                            <span className="font-bold text-lg text-green-500">{availableInGate}</span>
                        </div>
                    </div>
                  );
              } else {
                 const capacitySlots = moduleSlots.filter(s => s.height !== 'E')
                 const totalCapacity = capacitySlots.length;
                 const availableSlotsInCapacity = capacitySlots.filter(s => s.available && !s.isBlocked).length;
                 statsDisplay = (
                    <span className={cn(availableSlotsInCapacity > 0 ? "text-green-500" : "text-amber-500", "font-semibold")}>
                       {availableSlotsInCapacity}/{totalCapacity} disponíveis
                    </span>
                 );
              }

              const groupedByBlock = moduleSlots.reduce((acc, slot) => {
                const key = slot.block;
                if (!acc[key]) {
                  acc[key] = [];
                }
                acc[key].push(slot);
                return acc;
              }, {} as { [key: string]: Slot[] });
              
              const sortedBlockKeys = Object.keys(groupedByBlock).sort((a, b) => a.localeCompare(b));

              return (
                <div key={moduleKey} className="w-full">
                  <div className="mb-2">
                    <h3 className="text-lg font-bold font-headline text-foreground tracking-tight flex items-center gap-4">
                        {moduleKey}
                        <div className="text-xs font-medium text-muted-foreground">{statsDisplay}</div>
                    </h3>
                    <Separator className="mt-1 bg-border/70" />
                  </div>
                  <div className="flex items-start gap-x-2 gap-y-4">
                  {sortedBlockKeys.map(blockKey => {
                    const blockSlots = groupedByBlock[blockKey];
                    const blockSlotsMap = new Map(blockSlots.map(s => [`${s.street}-${s.height}`, s]));

                    const streetsInBlock = [...new Set(blockSlots.map(s => s.street))].sort((a,b) => parseInt(a, 10) - parseInt(b, 10));
                    const heightsInBlock = [...new Set(blockSlots.map(s => s.height))].sort((a,b) => b.localeCompare(a));
                    
                    const operationalSlots = blockSlots.filter(s => s.height !== 'E');
                    const blockedSlotsInBlock = operationalSlots.filter(s => s.isBlocked).length;
                    const availableSlotsInBlock = operationalSlots.filter(s => s.available && !s.isBlocked).length;
                    const totalOperationalSlots = operationalSlots.length - blockedSlotsInBlock;
                    
                    const reeferIn42Exists = slots.some(s => s.block === `${blockKey.substring(0,3)}42` && s.cargoType === 'reefer');
                    const isConditionalBlock = reeferIn42Exists && (blockKey === `${blockKey.substring(0,3)}38` || blockKey === `${blockKey.substring(0,3)}42`);


                    return (
                      <div key={blockKey} className="flex-shrink-0">
                        <div 
                          className="grid bg-border border-l border-t border-border"
                          style={{
                            gridTemplateColumns: `auto repeat(${streetsInBlock.length}, minmax(0, auto))`,
                          }}
                        >
                          {/* Row for block buttons */}
                          <div className="bg-card border-r border-b border-border" />
                          {streetsInBlock.map(street => (
                            <div key={`btn-header-${street}`} className="h-4 w-4 flex items-center justify-center bg-card border-r border-b border-border">
                              <button
                                onClick={() => onBlockStreet(blockKey, street)}
                                className="bg-warning text-warning-foreground rounded-full h-3 w-3 flex items-center justify-center text-[6px] hover:bg-warning/80 transition-colors"
                                aria-label={`Bloquear rua ${street} no módulo ${blockKey}`}
                                title={`Bloquear rua ${street}`}
                              >
                                <X className="h-2 w-2" />
                              </button>
                            </div>
                          ))}
                          
                          {/* Row for street numbers */}
                          <div className="bg-card border-r border-b border-border" />
                          {streetsInBlock.map(street => (
                            <div key={`street-header-${street}`} className="h-4 w-4 text-center font-bold text-[8px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                              {street}
                            </div>
                          ))}

                          {heightsInBlock.map(h => (
                            <React.Fragment key={h}>
                              <div className="h-4 w-4 text-center font-bold text-[8px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                                 <button
                                    onClick={() => onBlockHeight(blockKey, h)}
                                    className={cn(
                                      "transition-colors h-full w-full flex items-center justify-center",
                                      h === 'E'
                                        ? "hover:text-warning"
                                        : "hover:text-destructive"
                                    )}
                                    aria-label={`Bloquear fileira ${h} no módulo ${blockKey}`}
                                    title={`Bloquear fileira ${h}`}
                                >
                                    {h}
                                </button>
                              </div>
                              {streetsInBlock.map(street => {
                                const slot = blockSlotsMap.get(`${street}-${h}`);
                                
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
                          "text-center text-background p-1 rounded-b-md font-mono text-[9px] leading-tight",
                           isConditionalBlock ? "bg-destructive" : "bg-foreground"
                          )}>
                            <div className="text-[10px]">{blockKey}</div>
                            <div className={cn(
                              "text-[8px] font-bold",
                              availableSlotsInBlock > 0 ? "text-green-400" : "text-amber-400"
                            )}>
                                {`Disp: ${availableSlotsInBlock}/${totalOperationalSlots}`}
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

    

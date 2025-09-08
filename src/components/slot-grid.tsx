
"use client";

import React, { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";
import { HardDriveUpload, Ship, Warehouse, Ban, CheckCircle, Percent, Trucks, icons, AlertCircle, ChevronDown, Circle, Snowflake, Box, Blocks } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { X } from "lucide-react";
import { Separator } from "./ui/separator";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuSeparator, DropdownMenuLabel } from "./ui/dropdown-menu";
import { Badge } from "./ui/badge";

interface SlotGridProps {
  slots: Slot[];
  uniqueShips: string[];
  onToggleSlot: (slotId: string, event: React.MouseEvent) => void;
  onBlockStreet: (moduleId: string, street: string) => void;
  onBlockHeight: (moduleId: string, height: string) => void;
}

const StatCard = ({ title, value, Icon, colorClass, description }: { title: string; value: string | number; Icon: React.ElementType; colorClass?: string; description?: string }) => (
  <Card className="flex-1 min-w-[60px]">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0 p-1">
      <CardTitle className="text-[8px] font-medium">{title}</CardTitle>
      <Icon className={cn("h-2 w-2 text-muted-foreground", colorClass)} />
    </CardHeader>
    <CardContent className="pb-1 px-1">
      <div className="text-[10px] font-bold">{value}</div>
      {description && <p className="text-[7px] text-muted-foreground">{description}</p>}
    </CardContent>
  </Card>
);


const SELECTION_COLOR_PALETTE = [
  '#E53E3E', // Red
  '#805AD5', // Purple
  '#3182CE', // Blue
  '#38A169', // Green
  '#DD6B20', // Orange
  '#D53F8C', // Pink
  '#319795', // Teal
  '#718096', // Gray
  '#B7791F', // Brown
  '#4C51BF', // Indigo
];


export default function SlotGrid({ slots, uniqueShips, onToggleSlot, onBlockStreet, onBlockHeight }: SlotGridProps) {
  const [selectedShips, setSelectedShips] = useState<string[]>([]);
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([]);
  
  const shipSelectionColors = useMemo(() => {
    const colors = new Map<string, string>();
    selectedShips.forEach((ship, index) => {
      colors.set(ship, SELECTION_COLOR_PALETTE[index % SELECTION_COLOR_PALETTE.length]);
    });
    return colors;
  }, [selectedShips]);
  
  const handleShipSelectionChange = (ship: string) => {
    setSelectedShips(prev => {
        const newSelection = [...prev];
        const shipIndex = newSelection.indexOf(ship);

        if (shipIndex > -1) {
            newSelection.splice(shipIndex, 1);
        } else {
            newSelection.push(ship);
        }
        return newSelection;
    });
  };

  const handleBlockSelectionChange = (block: string) => {
    setSelectedBlocks(prev => {
        const newSelection = [...prev];
        const blockIndex = newSelection.indexOf(block);

        if (blockIndex > -1) {
            newSelection.splice(blockIndex, 1);
        } else {
            newSelection.push(block);
        }
        return newSelection.sort();
    });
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
  
  const isAnyFilterActive = selectedShips.length > 0;
  const isBlockFilterActive = selectedBlocks.length > 0;

  // OPTIMIZATION: Pre-calculate which blocks each ship is in to avoid re-calculating on every render.
  const shipToBlocksMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    slots.forEach(slot => {
        if (slot.shipName) {
            if (!map.has(slot.shipName)) {
                map.set(slot.shipName, new Set());
            }
            map.get(slot.shipName)!.add(slot.block);
        }
    });
    return map;
  }, [slots]);
  
  const filteredBlockKeys = useMemo(() => {
    if (!gridData) return [];

    const allBlockKeys = gridData.sortedBlockKeys;

    // If no filters are active at all, return an empty array to show the placeholder.
    if (selectedBlocks.length === 0 && selectedShips.length === 0) {
        return [];
    }

    const manuallySelectedBlocks = allBlockKeys.filter(key => selectedBlocks.includes(key));
    const hasManualBlockSelection = manuallySelectedBlocks.length > 0;

    // If ships are selected, this is the primary filter driver.
    if (selectedShips.length > 0) {
        const blocksWithSelectedShips = new Set<string>();
        selectedShips.forEach(ship => {
            shipToBlocksMap.get(ship)?.forEach(block => {
                blocksWithSelectedShips.add(block);
            });
        });
        const shipFilteredKeys = Array.from(blocksWithSelectedShips).sort();

        // If blocks are also manually selected, show the intersection
        if (hasManualBlockSelection) {
            return manuallySelectedBlocks.filter(key => shipFilteredKeys.includes(key));
        }
        
        // Otherwise, show all blocks related to the selected ships
        return shipFilteredKeys;
    }
    
    // If no ships are selected, the view is controlled by manual block selection.
    if (hasManualBlockSelection) {
        return manuallySelectedBlocks;
    }
    
    // Fallback if logic is complex, should ideally not be reached with the top check
    return [];

  }, [gridData, selectedBlocks, selectedShips, shipToBlocksMap]);


  const showEmptyState = !gridData;


  const getStatsDisplay = (slotsForStats: Slot[]) => {
    const operationalSlots = slotsForStats.filter(s => s.height !== 'E');

    // Capacity is based on the pre-assigned cargoType of the slot itself.
    const reeferCapacity = operationalSlots.filter(s => s.cargoType === 'reefer').length;
    const dryCapacity = operationalSlots.filter(s => s.cargoType === 'dry').length;

    // Occupation is based on the containerId being present.
    const reeferOccupied = operationalSlots.filter(s => s.containerId && s.cargoType === 'reefer').length;
    const dryOccupied = operationalSlots.filter(s => s.containerId && s.cargoType === 'dry').length;

    const reeferBlocked = operationalSlots.filter(s => s.isBlocked && s.cargoType === 'reefer').length;
    const dryBlocked = operationalSlots.filter(s => s.isBlocked && s.cargoType === 'dry').length;
    
    const reeferOperationalCapacity = reeferCapacity - reeferBlocked;
    const dryOperationalCapacity = dryCapacity - dryBlocked;

    const reeferAvailable = reeferOperationalCapacity - reeferOccupied;
    const dryAvailable = dryOperationalCapacity - dryOccupied;

    const reeferOccupiedPercentage = reeferOperationalCapacity > 0 ? (reeferOccupied / reeferOperationalCapacity) * 100 : 0;
    const dryOccupiedPercentage = dryOperationalCapacity > 0 ? (dryOccupied / dryOperationalCapacity) * 100 : 0;
    
    const totalBlocked = reeferBlocked + dryBlocked;
    const totalCapacity = reeferCapacity + dryCapacity;
    
    return (
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-1">
            <div className="font-bold text-[9px] text-blue-600 flex items-center gap-1 min-w-[30px]"><Snowflake className="h-2.5 w-2.5" /> RH:</div>
            <StatCard title="Capacidade" value={reeferCapacity} Icon={Warehouse} />
            <StatCard title="% Ocupada" value={`${reeferOccupiedPercentage.toFixed(0)}%`} Icon={Percent} colorClass="text-blue-500" description={`${reeferOccupied} Ocup.`} />
            <StatCard title="Disponíveis" value={reeferAvailable} Icon={CheckCircle} colorClass="text-green-500"/>
        </div>
        <div className="flex flex-wrap items-center gap-1">
            <div className="font-bold text-[9px] text-green-600 flex items-center gap-1 min-w-[30px]"><Box className="h-2.5 w-2.5" /> DRY:</div>
            <StatCard title="Capacidade" value={dryCapacity} Icon={Warehouse} />
            <StatCard title="% Ocupada" value={`${dryOccupiedPercentage.toFixed(0)}%`} Icon={Percent} colorClass="text-green-500" description={`${dryOccupied} Ocup.`} />
            <StatCard title="Disponíveis" value={dryAvailable} Icon={CheckCircle} colorClass="text-green-500"/>
        </div>
         <div className="flex flex-wrap items-center gap-1 border-t pt-1 mt-1">
             <StatCard title="Bloqueadas" value={totalBlocked} Icon={Ban} colorClass="text-amber-500" />
             <StatCard title="Total" value={totalCapacity} Icon={Warehouse} />
        </div>
      </div>
    );
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-base">Mapa de Posições do Pátio</CardTitle>
        <CardDescription>
          Shift + Duplo Clique para bloquear. Use 'X' para bloquear uma rua e clique na letra da fileira para bloquear.
        </CardDescription>
        <div className="pt-2 border-t mt-2 space-y-2">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Label className="flex items-center gap-2 font-semibold text-sm mr-2 shrink-0">
                    <Blocks className="h-4 w-4" />
                    Filtrar Blocos:
                </Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="w-full sm:w-[220px] justify-between h-8" disabled={!gridData}>
                          <span className="truncate">
                            {selectedBlocks.length === 0
                              ? "Selecionar blocos..."
                              : `${selectedBlocks.length} bloco(s) selecionado(s)`}
                          </span>
                          <ChevronDown className="h-4 w-4 opacity-50" />
                      </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-full sm:w-[220px] max-h-[300px] overflow-y-auto">
                      <DropdownMenuLabel>Blocos Disponíveis</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                       {gridData?.sortedBlockKeys.map(block => (
                        <DropdownMenuCheckboxItem
                          key={block}
                          checked={selectedBlocks.includes(block)}
                          onSelect={(e) => {
                            e.preventDefault();
                            handleBlockSelectionChange(block);
                          }}
                        >
                           <span className="truncate">{block}</span>
                        </DropdownMenuCheckboxItem>
                      ))}
                      {selectedBlocks.length > 0 && (
                          <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    setSelectedBlocks([]);
                                  }}
                                  className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                              >
                                  Limpar Seleção
                              </DropdownMenuCheckboxItem>
                          </>
                      )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex items-center gap-2">
                <Label className="flex items-center gap-2 font-semibold text-sm mr-2 shrink-0">
                    <Ship className="h-4 w-4" />
                    Filtrar Navios:
                </Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="w-full sm:w-[220px] justify-between h-8" disabled={!gridData}>
                          <span className="truncate">
                            {selectedShips.length === 0
                              ? "Nenhum navio selecionado"
                              : `${selectedShips.length} navio(s) selecionado(s)`}
                          </span>
                          <ChevronDown className="h-4 w-4 opacity-50" />
                      </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-full sm:w-[220px] max-h-[300px] overflow-y-auto">
                      <DropdownMenuLabel>Navios Disponíveis</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                       {uniqueShips.map(ship => (
                        <DropdownMenuCheckboxItem
                          key={ship}
                          checked={selectedShips.includes(ship)}
                          onSelect={(e) => {
                            e.preventDefault();
                            handleShipSelectionChange(ship);
                          }}
                        >
                          <div className="flex items-center gap-2">
                             <div className="h-2 w-2 rounded-full" style={{ backgroundColor: shipSelectionColors.get(ship) || 'hsl(var(--muted))' }}/>
                             <span className="truncate">{ship}</span>
                          </div>
                        </DropdownMenuCheckboxItem>
                      ))}
                      {selectedShips.length > 0 && (
                          <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    setSelectedShips([]);
                                  }}
                                  className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                              >
                                  Limpar Seleção
                              </DropdownMenuCheckboxItem>
                          </>
                      )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
             {(isAnyFilterActive || isBlockFilterActive) && (
                  <div className="flex items-center gap-2 flex-wrap pt-2">
                      {selectedBlocks.map((block) => (
                          <Badge key={block} variant="secondary" className="flex gap-2 items-center text-xs pl-2 pr-1">
                                <Blocks className="h-3 w-3" />
                                {block}
                                <button
                                    onClick={() => handleBlockSelectionChange(block)}
                                    className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5"
                                    aria-label={`Remover bloco ${block}`}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                          </Badge>
                      ))}
                      {selectedShips.map((ship) => (
                          <Badge key={ship} variant="secondary" className="flex gap-2 items-center text-xs pl-2 pr-1">
                                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: shipSelectionColors.get(ship) }} />
                                {ship}
                                <button
                                    onClick={() => handleShipSelectionChange(ship)}
                                    className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5"
                                    aria-label={`Remover navio ${ship}`}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                          </Badge>
                      ))}
                  </div>
              )}
        </div>
      </CardHeader>
      <CardContent>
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
          <div className="flex flex-col items-start gap-1 p-1">
            {filteredBlockKeys.map(blockKey => {
              const blockModules = gridData.groupedByBlock[blockKey];
              const blockSlots = Object.values(blockModules).flat();
              const statsDisplay = getStatsDisplay(blockSlots);
              const sortedModuleKeys = Object.keys(blockModules).sort((a,b) => a.localeCompare(b));

              return (
                <div key={blockKey} className="w-full">
                  <div className="mb-1">
                    <div className="flex items-center gap-4">
                      <h3 className="text-base font-bold text-primary tracking-tight">
                          Bloco: {blockKey}
                      </h3>
                    </div>
                     <div className="mt-1">{statsDisplay}</div>
                    <Separator className="mt-1" />
                  </div>
                  <div className="flex flex-row overflow-x-auto items-start gap-x-2 gap-y-4 pb-2">
                  {sortedModuleKeys.map(moduleKey => {
                    const moduleSlots = blockModules[moduleKey];
                    const moduleSlotsMap = new Map(moduleSlots.map(s => [`${s.street}-${s.height}`, s]));

                    const streetsInModule = [...new Set(moduleSlots.map(s => s.street))].sort((a,b) => parseInt(a, 10) - parseInt(b, 10));
                    const heightsInModule = [...new Set(moduleSlots.map(s => s.height))].sort((a,b) => b.localeCompare(a));
                    
                    const operationalSlots = moduleSlots.filter(s => s.height !== 'E');
                    const blockedSlotsInModule = operationalSlots.filter(s => s.isBlocked).length;
                    const availableSlotsInModule = operationalSlots.filter(s => s.available && !s.isBlocked).length;
                    const totalOperationalSlots = operationalSlots.length;
                    
                    const currentModuleNumber = moduleSlots[0]?.module;
                    const isEvenModule = parseInt(currentModuleNumber, 10) % 2 === 0;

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
                            <div key={`btn-header-${street}`} className="h-3 w-3 flex items-center justify-center bg-card border-r border-b border-border">
                              <button
                                onClick={() => onBlockStreet(moduleKey, street)}
                                className="bg-amber-400 text-amber-900 rounded-full h-2 w-2 flex items-center justify-center text-[6px] hover:bg-amber-500 transition-colors"
                                aria-label={`Bloquear rua ${street} no módulo ${moduleKey}`}
                                title={`Bloquear rua ${street}`}
                              >
                                <X className="h-1.5 w-1.5" />
                              </button>
                            </div>
                          ))}
                          
                          {/* Row for street numbers */}
                          <div className="bg-card border-r border-b border-border" />
                          {streetsInModule.map(street => (
                            <div key={`street-header-${street}`} className="h-3 w-3 text-center font-bold text-[7px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                              {street}
                            </div>
                          ))}

                          {heightsInModule.map(h => (
                            <React.Fragment key={h}>
                              <div className="h-3 w-3 text-center font-bold text-[7px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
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
                                  return <div key={`${street}-${h}`} className="bg-muted/20 h-3 w-3 border-r border-b border-border" />;
                                }
                                
                                const isShipSelected = !!(slot.shipName && selectedShips.includes(slot.shipName));
                                const shipColor = slot.shipName ? shipSelectionColors.get(slot.shipName) : undefined;

                                return (
                                  <div key={slot.id} className="border-r border-b border-border">
                                    <SlotComponent
                                      slot={slot}
                                      onDoubleClick={(e) => onToggleSlot(slot.id, e)}
                                      isShipSelected={isShipSelected}
                                      isAnyFilterActive={isAnyFilterActive}
                                      shipColor={shipColor}
                                    />
                                  </div>
                                );
                              })}
                            </React.Fragment>
                          ))}
                        </div>
                        <div className={cn(
                          "text-center text-white p-1 rounded-b-md font-mono text-[9px] leading-tight",
                           isEvenModule ? "bg-primary" : "bg-red-700"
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
             {filteredBlockKeys.length === 0 && (isBlockFilterActive || isAnyFilterActive) && (
              <div className="flex flex-col items-center justify-center p-10 text-center text-muted-foreground">
                  <h3 className="text-lg font-semibold">Nenhum Bloco Encontrado</h3>
                  <p className="text-sm">
                      Nenhum bloco corresponde aos filtros selecionados.
                  </p>
              </div>
            )}
             {filteredBlockKeys.length === 0 && !isBlockFilterActive && !isAnyFilterActive && (
                <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg text-center text-muted-foreground">
                    <Blocks className="w-12 h-12 mb-4" />
                    <h3 className="text-lg font-semibold">Selecione um Filtro</h3>
                    <p className="text-sm">
                        Use os filtros de Bloco ou Navio acima para carregar e visualizar o mapa do pátio.
                    </p>
                </div>
             )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

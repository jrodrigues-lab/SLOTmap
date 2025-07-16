"use client";

import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";
import { HardDriveUpload, Filter, X, Ship } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


interface SlotGridProps {
  slots: Slot[];
  uniqueShips: string[];
  onToggleSlot: (slotId: string, event: React.MouseEvent) => void;
  onBlockStreet: (blockId: string, street: string) => void;
}

export default function SlotGrid({ slots, uniqueShips, onToggleSlot, onBlockStreet }: SlotGridProps) {
  const [filter, setFilter] = useState<'all' | 'reefer' | 'dry' | 'available' | 'blocked'>('all');
  const [shipFilter, setShipFilter] = useState('');

  const filteredSlots = slots.filter(slot => {
    // If a ship is selected, the primary filter is the ship itself.
    if (shipFilter) {
      return !slot.available && slot.shipName === shipFilter;
    }

    // Otherwise, apply the status filter.
    switch (filter) {
        case 'reefer':
            return !slot.available && slot.cargoType === 'reefer';
        case 'dry':
            return !slot.available && slot.cargoType === 'dry';
        case 'available':
            return slot.available;
        case 'blocked':
            return !!slot.isBlocked;
        case 'all':
        default:
            return true;
    }
  });
  
  const handleShipFilterChange = (value: string) => {
    const newShipFilter = value === 'all' ? '' : value;
    setShipFilter(newShipFilter);
    // When filtering by ship, reset the status filter to 'all' to avoid confusion
    if (newShipFilter) {
      setFilter('all');
    }
  };


  const getGridData = () => {
    if (slots.length === 0) return null;

    const groupedByBlock = slots.reduce((acc, slot) => {
      const key = slot.block;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(slot);
      return acc;
    }, {} as { [key: string]: Slot[] });

    const sortedGroupKeys = Object.keys(groupedByBlock).sort((a, b) => a.localeCompare(b));

    if (sortedGroupKeys.length === 0) return null;

    return { groupedByBlock, sortedGroupKeys };
  }

  const gridData = getGridData();
  const showEmptyState = !gridData;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Mapa de Posições do Pátio</CardTitle>
        <CardDescription>
          Clique duas vezes para ocupar/liberar. Shift + Duplo Clique para bloquear/desbloquear. Use 'X' para bloquear uma rua inteira.
        </CardDescription>
        <div className="pt-4 border-t mt-4 space-y-4">
            <RadioGroup 
                value={filter}
                onValueChange={(value) => {
                    setFilter(value as 'all' | 'reefer' | 'dry' | 'available' | 'blocked');
                    // Clear ship filter when a status filter is selected
                    if (shipFilter) setShipFilter('');
                }}
                className="flex items-center gap-2 sm:gap-4 flex-wrap"
            >
                <Label className="flex items-center gap-2 font-semibold text-sm mr-2 shrink-0">
                    <Filter className="h-4 w-4" />
                    Filtrar por Status:
                </Label>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="all" id="filter-all" />
                    <Label htmlFor="filter-all" className="font-normal cursor-pointer">Todos</Label>
                </div>
                 <div className="flex items-center space-x-2">
                    <RadioGroupItem value="available" id="filter-available" />
                    <Label htmlFor="filter-available" className="font-normal cursor-pointer">Vazias</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="reefer" id="filter-reefer" />
                    <Label htmlFor="filter-reefer" className="font-normal cursor-pointer">Apenas Reefer</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="dry" id="filter-dry" />
                    <Label htmlFor="filter-dry" className="font-normal cursor-pointer">Apenas Carga Seca</Label>
                </div>
                 <div className="flex items-center space-x-2">
                    <RadioGroupItem value="blocked" id="filter-blocked" />
                    <Label htmlFor="filter-blocked" className="font-normal cursor-pointer">Bloqueadas</Label>
                </div>
            </RadioGroup>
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
          <div className="flex items-start gap-x-2 gap-y-4 p-1 flex-wrap lg:flex-nowrap">
            {gridData.sortedGroupKeys.map(groupKey => {
              const groupSlots = gridData.groupedByBlock[groupKey];
              const groupSlotsMap = new Map(groupSlots.map(s => [`${s.street}-${s.height}`, s]));

              const streetsInGroup = [...new Set(groupSlots.map(s => s.street))].sort((a,b) => parseInt(a, 10) - parseInt(b, 10));
              const heightsInGroup = [...new Set(groupSlots.map(s => s.height))].sort((a,b) => b.localeCompare(a));

              return (
                <div key={groupKey} className="flex-shrink-0">
                  <div 
                    className="grid bg-border border-l border-t border-border"
                    style={{
                      gridTemplateColumns: `auto repeat(${streetsInGroup.length}, minmax(0, auto))`,
                    }}
                  >
                    {/* Row for block buttons */}
                    <div className="bg-card border-r border-b border-border" />
                    {streetsInGroup.map(street => (
                      <div key={`btn-header-${street}`} className="h-2.5 w-2.5 flex items-center justify-center bg-card border-r border-b border-border">
                        <button
                          onClick={() => onBlockStreet(groupKey, street)}
                          className="bg-destructive text-destructive-foreground rounded-full h-2 w-2 flex items-center justify-center text-xs hover:bg-destructive/80 transition-colors"
                          aria-label={`Bloquear rua ${street} no módulo ${groupKey}`}
                          title={`Bloquear rua ${street}`}
                        >
                          <X className="h-1.5 w-1.5" />
                        </button>
                      </div>
                    ))}
                    
                    {/* Row for street numbers */}
                    <div className="bg-card border-r border-b border-border" />
                    {streetsInGroup.map(street => (
                      <div key={`street-header-${street}`} className="h-2.5 w-2.5 text-center font-bold text-[7px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                        {street}
                      </div>
                    ))}

                    {heightsInGroup.map(h => (
                      <React.Fragment key={h}>
                        <div className="h-2.5 w-2.5 text-center font-bold text-[7px] bg-card flex items-center justify-center border-r border-b border-border text-muted-foreground">
                          {h}
                        </div>
                        {streetsInGroup.map(street => {
                          const slot = groupSlotsMap.get(`${street}-${h}`);
                          
                          if (!slot) {
                            return <div key={`${street}-${h}`} className="bg-muted/20 h-2.5 w-2.5 border-r border-b border-border" />;
                          }
                          
                          // When a filter is active (ship or status), hide slots that don't match.
                          const isHidden = (filter !== 'all' || shipFilter) && !filteredSlots.some(fs => fs.id === slot.id);

                          return (
                            <div key={slot.id} className="border-r border-b border-border">
                              <SlotComponent
                                slot={slot}
                                onDoubleClick={(e) => onToggleSlot(slot.id, e)}
                                isHidden={isHidden}
                              />
                            </div>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="text-center bg-foreground text-background p-1 rounded-b-md font-mono text-[9px]">{groupKey}</div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

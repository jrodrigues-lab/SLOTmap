
"use client";

import React, { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { HardDriveUpload, Snowflake, Box, CheckCircle, Search, Blocks } from 'lucide-react';
import { Progress } from './ui/progress';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';

interface YardSummaryProps {
  slots: Slot[];
  onSelectBlock?: (block: string) => void;
}

const HEIGHT_ORDER_DESC = ['F', 'E', 'D', 'C', 'B', 'A'];

export default function YardSummary({ slots, onSelectBlock }: YardSummaryProps) {
  const [filterText, setFilterText] = useState('');

  const summary = useMemo(() => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    
    if (slots.length === 0 || !slots.some(s => s.containerId)) {
        return null;
    }
    
    const reeferCapacitySlots = operationalSlots.filter(s => {
        const poweredBlocks = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];
        return poweredBlocks.includes(s.block);
    });
    
    const dryCapacitySlots = operationalSlots.filter(s => {
        const poweredBlocks = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];
        return !poweredBlocks.includes(s.block);
    });

    const reeferCapacity = reeferCapacitySlots.length;
    const reeferOccupied = reeferCapacitySlots.filter(s => !s.available && !s.isBlocked).length;
    const reeferBlocked = reeferCapacitySlots.filter(s => s.isBlocked).length;
    const reeferOperationalCapacity = reeferCapacity - reeferBlocked;
    const reeferAvailable = reeferOperationalCapacity - reeferOccupied;
    const reeferOccupiedPercentage = reeferOperationalCapacity > 0 ? (reeferOccupied / reeferOperationalCapacity) * 100 : 0;
    
    const dryCapacity = dryCapacitySlots.length;
    const dryOccupied = dryCapacitySlots.filter(s => !s.available && !s.isBlocked).length;
    const dryBlocked = dryCapacitySlots.filter(s => s.isBlocked).length;
    const dryOperationalCapacity = dryCapacity - dryBlocked;
    const dryAvailable = dryOperationalCapacity - dryOccupied;
    const dryOccupiedPercentage = dryOperationalCapacity > 0 ? (dryOccupied / dryOperationalCapacity) * 100 : 0;
    
    const blockStats = operationalSlots.reduce((acc, slot) => {
        const blockKey = slot.block;
        if (!acc[blockKey]) {
            acc[blockKey] = {
                rh: { total: 0, occupied: 0, available: 0, blocked: 0 },
                dry: { total: 0, occupied: 0, available: 0, blocked: 0 },
            };
        }
        
        const poweredBlocks = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];
        const type = poweredBlocks.includes(slot.block) ? 'rh' : 'dry';
        
        acc[blockKey][type].total++;
          if (slot.isBlocked) {
            acc[blockKey][type].blocked++;
        } else if (slot.available) {
            acc[blockKey][type].available++;
        } else { // It's occupied
            acc[blockKey][type].occupied++;
        }
        return acc;
    }, {} as { [key: string]: { 
        rh: { total: number; occupied: number; available: number; blocked: number };
        dry: { total: number; occupied: number; available: number; blocked: number };
     }});

    const sortedBlocks = Object.keys(blockStats).sort();

    // --- Perfect Stack Calculation ---
    const perfectStreets = new Set<string>();
    const streetGroups = new Map<string, Slot[]>();

    // Group all occupied slots by their vertical street
    slots.filter(s => s.containerId && s.shipName).forEach(slot => {
        const streetKey = `${slot.block}-${slot.module}-${slot.street}`;
        if (!streetGroups.has(streetKey)) {
            streetGroups.set(streetKey, []);
        }
        streetGroups.get(streetKey)!.push(slot);
    });

    // Identify which entire streets are 'perfect'
    streetGroups.forEach((group, streetKey) => {
        if (group.length > 1) { 
            const firstShipName = group[0].shipName;
            const isPerfectStreet = group.every(slot => slot.shipName === firstShipName);
            if (isPerfectStreet) {
                perfectStreets.add(streetKey);
            }
        }
    });

    const perfectDryStacksByBlock: { [block: string]: number } = {};
    const perfectReeferStacksByBlock: { [block: string]: number } = {};
    let perfectDryContainerCount = 0;
    let perfectReeferContainerCount = 0;
    let perfectDryStackCount = 0;
    let perfectReeferStackCount = 0;

    perfectStreets.forEach(streetKey => {
        const slotsInStreet = streetGroups.get(streetKey)!;
        const firstSlot = slotsInStreet[0];
        const block = firstSlot.block;
        
        if (firstSlot.cargoType === 'dry') {
            perfectDryStackCount++;
            perfectDryContainerCount += slotsInStreet.length;
            if (!perfectDryStacksByBlock[block]) perfectDryStacksByBlock[block] = 0;
            perfectDryStacksByBlock[block]++;
        } else if (firstSlot.cargoType === 'reefer') {
            perfectReeferStackCount++;
            perfectReeferContainerCount += slotsInStreet.length;
            if (!perfectReeferStacksByBlock[block]) perfectReeferStacksByBlock[block] = 0;
            perfectReeferStacksByBlock[block]++;
        }
    });
    
    const totalExportDry = slots.filter(s => s.shipName && s.containerId && s.cargoType === 'dry').length;
    const totalExportReefer = slots.filter(s => s.shipName && s.containerId && s.cargoType === 'reefer').length;

    const perfectDryPercentage = totalExportDry > 0 ? (perfectDryContainerCount / totalExportDry) * 100 : 0;
    const perfectReeferPercentage = totalExportReefer > 0 ? (perfectReeferContainerCount / totalExportReefer) * 100 : 0;


    return {
      rh: {
        occupationPercentage: reeferOccupiedPercentage,
        occupied: reeferOccupied,
        available: reeferAvailable,
        blocked: reeferBlocked,
        capacity: reeferCapacity,
      },
      dry: {
        occupationPercentage: dryOccupiedPercentage,
        occupied: dryOccupied,
        available: dryAvailable,
        blocked: dryBlocked,
        capacity: dryCapacity,
      },
      perfectStacks: {
          dryStacks: perfectDryStackCount,
          reeferStacks: perfectReeferStackCount,
          dryContainers: perfectDryContainerCount,
          reeferContainers: perfectReeferContainerCount,
          dryPercentage: perfectDryPercentage,
          reeferPercentage: perfectReeferPercentage,
          dryByBlock: Object.entries(perfectDryStacksByBlock).sort(([a], [b]) => a.localeCompare(b)),
          reeferByBlock: Object.entries(perfectReeferStacksByBlock).sort(([a], [b]) => a.localeCompare(b)),
      },
      blockStats,
      sortedBlocks,
    };
  }, [slots]);

  const filteredBlockKeys = useMemo(() => {
    if (!summary) return [];
    if (!filterText) return summary.sortedBlocks;
    return summary.sortedBlocks.filter(key => 
      key.toLowerCase().includes(filterText.toLowerCase())
    );
  }, [summary, filterText]);

  if (!summary) {
    return (
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Resumo do Pátio</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg text-center text-muted-foreground">
                    <HardDriveUpload className="w-12 h-12 mb-4" />
                    <h3 className="text-lg font-semibold">Aguardando dados</h3>
                    <p className="text-sm">As estatísticas serão exibidas aqui após o carregamento de uma planilha.</p>
                </div>
            </CardContent>
        </Card>
    );
  }
  
const renderBlockTable = (data: [string, number][], type: 'dry' | 'reefer') => {
    if (data.length === 0) return <p className="text-xs text-muted-foreground px-4">Nenhuma stack perfeita encontrada.</p>;
    
    return (
        <ScrollArea className="h-[160px] border rounded-md">
            <Table className="text-xs">
                <TableHeader>
                    <TableRow>
                        <TableHead className="h-6 py-1">Bloco</TableHead>
                        <TableHead className="h-6 py-1 text-right">Pilhas Perfeitas</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map(([block, count]) => (
                        <TableRow key={`${type}-${block}`} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectBlock?.(block)}>
                            <TableCell className="font-mono font-bold py-1">{block}</TableCell>
                            <TableCell className="font-mono text-right py-1">{count}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </ScrollArea>
    );
};

  return (
    <div className="space-y-4">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Estatísticas Gerais do Pátio</CardTitle>
          <CardDescription>Visão geral da capacidade, ocupação e eficiência (excluindo fileira E).</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-blue-500 flex items-center gap-1.5"><Snowflake className="h-4 w-4"/> Posições RH</span>
                    <span className="text-sm font-bold text-muted-foreground">({summary.rh.occupationPercentage.toFixed(1)}%)</span>
                </div>
                <span className="text-xs font-mono">
                    Ocup: {summary.rh.occupied} | Disp: {summary.rh.available} | Bloq: {summary.rh.blocked} | Total: {summary.rh.capacity}
                </span>
              </div>
              <Progress value={summary.rh.occupationPercentage} className="h-2" />
            </div>
             <div>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-green-600 flex items-center gap-1.5"><Box className="h-4 w-4"/> Posições Dry</span>
                     <span className="text-sm font-bold text-muted-foreground">({summary.dry.occupationPercentage.toFixed(1)}%)</span>
                </div>
                <span className="text-xs font-mono">
                    Ocup: {summary.dry.occupied} | Disp: {summary.dry.available} | Bloq: {summary.dry.blocked} | Total: {summary.dry.capacity}
                </span>
              </div>
              <Progress value={summary.dry.occupationPercentage} className="h-2" />
            </div>
            <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-green-600 flex items-center gap-1.5"><CheckCircle className="h-4 w-4"/> Stack Perfeita Dry</span>
                         <span className="text-sm font-bold">{summary.perfectStacks.dryStacks} Pilhas ({summary.perfectStacks.dryContainers} CTNs)</span>
                    </div>
                    <Progress value={summary.perfectStacks.dryPercentage} className="h-2" />
                    {renderBlockTable(summary.perfectStacks.dryByBlock, 'dry')}
                </div>
                 <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-blue-500 flex items-center gap-1.5"><CheckCircle className="h-4 w-4"/> Stack Perfeita RH</span>
                        <span className="text-sm font-bold">{summary.perfectStacks.reeferStacks} Pilhas ({summary.perfectStacks.reeferContainers} CTNs)</span>
                    </div>
                    <Progress value={summary.perfectStacks.reeferPercentage} className="h-2" />
                     {renderBlockTable(summary.perfectStacks.reeferByBlock, 'reefer')}
                </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-lg">
        <CardHeader>
            <CardTitle>Detalhes por Bloco</CardTitle>
            <CardDescription>Análise de ocupação e disponibilidade para cada bloco no pátio.</CardDescription>
             <div className="relative pt-2">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar bloco..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="pl-8"
              />
            </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[240px]">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[80px]">Bloco</TableHead>
                        <TableHead className="w-[70px]">Tipo</TableHead>
                        <TableHead className="w-[100px] text-right">Ocupadas</TableHead>
                        <TableHead className="w-[100px] text-right">Disponíveis</TableHead>
                        <TableHead className="w-[100px] text-right">Bloqueadas</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {filteredBlockKeys.map(blockKey => {
                        const blockData = summary.blockStats[blockKey];
                        const hasRhData = blockData.rh.total > 0;
                        const hasDryData = blockData.dry.total > 0;

                        return (
                            <React.Fragment key={blockKey}>
                                {hasRhData && (
                                     <TableRow>
                                        <TableCell className="font-medium">{blockKey}</TableCell>
                                        <TableCell>
                                            <span className="font-semibold text-blue-500">RH</span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">{blockData.rh.occupied}</TableCell>
                                        <TableCell className="text-right font-mono text-green-600">{blockData.rh.available}</TableCell>
                                        <TableCell className="text-right font-mono text-amber-500">{blockData.rh.blocked}</TableCell>
                                        <TableCell className="text-right font-mono font-bold">{blockData.rh.total}</TableCell>
                                    </TableRow>
                                )}
                                {hasDryData && (
                                     <TableRow>
                                        <TableCell className="font-medium">{blockKey}</TableCell>
                                        <TableCell>
                                            <span className="font-semibold text-green-600">Dry</span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">{blockData.dry.occupied}</TableCell>
                                        <TableCell className="text-right font-mono text-green-600">{blockData.dry.available}</TableCell>
                                        <TableCell className="text-right font-mono text-amber-500">{blockData.dry.blocked}</TableCell>
                                        <TableCell className="text-right font-mono font-bold">{blockData.dry.total}</TableCell>
                                    </TableRow>
                                )}
                            </React.Fragment>
                        );
                    })}
                </TableBody>
            </Table>
            </ScrollArea>
        </CardContent>
    </Card>
    </div>
  );
}

    

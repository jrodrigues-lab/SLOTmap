
"use client";

import React, { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { HardDriveUpload, Snowflake, Box, CheckCircle } from 'lucide-react';
import { Progress } from './ui/progress';
import { ScrollArea } from './ui/scroll-area';

interface YardSummaryProps {
  slots: Slot[];
  onSelectBlock?: (block: string) => void;
}

export default function YardSummary({ slots, onSelectBlock }: YardSummaryProps) {
  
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
    
    
    // --- Perfect Stack Calculation ---
    const perfectStackStreets = new Set<string>();
    const perfectSlots = slots.filter(s => s.isPerfectStack);

    perfectSlots.forEach(slot => {
        const streetKey = `${slot.block}-${slot.module}-${slot.street}`;
        perfectStackStreets.add(streetKey);
    });
    
    let perfectDryContainerCount = 0;
    let perfectReeferContainerCount = 0;
    const perfectDryByBlock: { [key: string]: number } = {};
    const perfectReeferByBlock: { [key: string]: number } = {};
    const perfectDryStacksByStreet = new Set<string>();
    const perfectReeferStacksByStreet = new Set<string>();

    perfectSlots.forEach(slot => {
        const streetKey = `${slot.block}-${slot.module}-${slot.street}`;
        const block = slot.block;
        if (slot.cargoType === 'dry') {
            perfectDryContainerCount++;
            if (!perfectDryStacksByStreet.has(streetKey)) {
                perfectDryStacksByStreet.add(streetKey);
                 if (!perfectDryByBlock[block]) perfectDryByBlock[block] = 0;
                 perfectDryByBlock[block]++;
            }
        } else if (slot.cargoType === 'reefer') {
            perfectReeferContainerCount++;
             if (!perfectReeferStacksByStreet.has(streetKey)) {
                perfectReeferStacksByStreet.add(streetKey);
                if (!perfectReeferByBlock[block]) perfectReeferByBlock[block] = 0;
                perfectReeferByBlock[block]++;
            }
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
          dryStacks: perfectDryStacksByStreet.size,
          reeferStacks: perfectReeferStacksByStreet.size,
          dryContainers: perfectDryContainerCount,
          reeferContainers: perfectReeferContainerCount,
          dryPercentage: perfectDryPercentage,
          reeferPercentage: perfectReeferPercentage,
          dryByBlock: Object.entries(perfectDryByBlock).sort(([a], [b]) => a.localeCompare(b)),
          reeferByBlock: Object.entries(perfectReeferByBlock).sort(([a], [b]) => a.localeCompare(b)),
      },
    };
  }, [slots]);


  if (!summary) {
    return (
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Resumo Geral</CardTitle>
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
    if (data.length === 0) return <p className="text-xs text-muted-foreground px-4">Nenhuma pilha perfeita encontrada.</p>;
    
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
          <CardTitle>Resumo Geral do Pátio</CardTitle>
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
    </div>
  );
}

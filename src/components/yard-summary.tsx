
"use client";

import React, { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { HardDriveUpload, Snowflake, Box, ChevronDown, CheckCircle } from 'lucide-react';
import { Progress } from './ui/progress';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator } from './ui/dropdown-menu';

interface YardSummaryProps {
  slots: Slot[];
}

const HEIGHT_ORDER_DESC = ['E', 'D', 'C', 'B', 'A'];

export default function YardSummary({ slots }: YardSummaryProps) {
  const [blockFilter, setBlockFilter] = useState<string[]>([]);

  const summary = useMemo(() => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    
    if (operationalSlots.length === 0) {
        return null;
    }

    const reeferCapacity = operationalSlots.filter(s => s.cargoType === 'reefer').length;
    const reeferOccupied = operationalSlots.filter(s => !s.available && !s.isBlocked && s.cargoType === 'reefer').length;
    const reeferAvailable = operationalSlots.filter(s => s.available && !s.isBlocked && s.cargoType === 'reefer').length;
    const reeferBlocked = operationalSlots.filter(s => s.isBlocked && s.cargoType === 'reefer').length;
    const reeferOperationalCapacity = reeferCapacity - reeferBlocked;
    const reeferOccupiedPercentage = reeferOperationalCapacity > 0 ? (reeferOccupied / reeferOperationalCapacity) * 100 : 0;

    const dryCapacity = operationalSlots.filter(s => s.cargoType === 'dry').length;
    const dryOccupied = operationalSlots.filter(s => !s.available && !s.isBlocked && s.cargoType === 'dry').length;
    const dryAvailable = operationalSlots.filter(s => s.available && !s.isBlocked && s.cargoType === 'dry').length;
    const dryBlocked = operationalSlots.filter(s => s.isBlocked && s.cargoType === 'dry').length;
    const dryOperationalCapacity = dryCapacity - dryBlocked;
    const dryOccupiedPercentage = dryOperationalCapacity > 0 ? (dryOccupied / dryOperationalCapacity) * 100 : 0;
    
    const blockStats = operationalSlots.reduce((acc, slot) => {
        const blockKey = slot.block;
        if (!acc[blockKey]) {
            acc[blockKey] = {
                rh: { total: 0, occupied: 0, available: 0, blocked: 0 },
                dry: { total: 0, occupied: 0, available: 0, blocked: 0 },
            };
        }

        if (slot.cargoType === 'reefer' || slot.cargoType === 'dry') {
            const type = slot.cargoType === 'reefer' ? 'rh' : 'dry';
            acc[blockKey][type].total++;
             if (slot.isBlocked) {
                acc[blockKey][type].blocked++;
            } else if (slot.available) {
                acc[blockKey][type].available++;
            } else { // It's occupied
                acc[blockKey][type].occupied++;
            }
        }
        return acc;
    }, {} as { [key: string]: { 
        rh: { total: number; occupied: number; available: number; blocked: number };
        dry: { total: number; occupied: number; available: number; blocked: number };
     }});

    const sortedBlocks = Object.keys(blockStats).sort();

    const perfectStacksCount = { dry: 0, reefer: 0 };
    const stacks = new Map<string, Slot[]>();
    const occupiedSlots = slots.filter(s => s.containerId && s.shipName);
    
    occupiedSlots.forEach(slot => {
        const stackKey = slot.label.slice(0, -1);
        if (!stacks.has(stackKey)) {
            stacks.set(stackKey, []);
        }
        stacks.get(stackKey)!.push(slot);
    });

    stacks.forEach(stackSlots => {
        stackSlots.sort((a, b) => HEIGHT_ORDER_DESC.indexOf(a.height) - HEIGHT_ORDER_DESC.indexOf(b.height));
    });

    const totalExportContainers = { dry: 0, reefer: 0 };
    occupiedSlots.forEach(slot => {
         if (slot.containerCargoType === 'reefer') {
            totalExportContainers.reefer++;
        } else if (slot.containerCargoType === 'dry') {
            totalExportContainers.dry++;
        }
    });


    stacks.forEach(stack => {
        for (let i = 0; i < stack.length; i++) {
            const currentSlot = stack[i];
            
            if (!currentSlot.shipName) continue;

            const containersAbove = stack.slice(0, i);
            const blockingContainers = containersAbove.filter(s => s.shipName !== currentSlot.shipName);
            
            if (blockingContainers.length === 0) {
                const cargoType = currentSlot.containerCargoType === 'reefer' ? 'reefer' : 'dry';
                perfectStacksCount[cargoType]++;
            }
        }
    });
    
    const perfectDryPercentage = totalExportContainers.dry > 0 ? (perfectStacksCount.dry / totalExportContainers.dry) * 100 : 0;
    const perfectReeferPercentage = totalExportContainers.reefer > 0 ? (perfectStacksCount.reefer / totalExportContainers.reefer) * 100 : 0;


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
          dry: perfectStacksCount.dry,
          reefer: perfectStacksCount.reefer,
          dryPercentage: perfectDryPercentage,
          reeferPercentage: perfectReeferPercentage,
      },
      blockStats,
      sortedBlocks,
    };
  }, [slots]);
  
  const handleBlockSelectionChange = (block: string) => {
    setBlockFilter(prev => {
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

  const filteredBlockKeys = useMemo(() => {
    if (!summary) return [];
    if (blockFilter.length === 0) {
      return summary.sortedBlocks;
    }
    return summary.sortedBlocks.filter(key => blockFilter.includes(key));
  }, [summary, blockFilter]);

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
            <div className="border-t pt-4 space-y-4">
                 <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-green-600 flex items-center gap-1.5"><CheckCircle className="h-4 w-4"/> Stack Perfeita Dry</span>
                    <span className="text-sm font-bold">{summary.perfectStacks.dry} ({summary.perfectStacks.dryPercentage.toFixed(1)}%)</span>
                  </div>
                  <Progress value={summary.perfectStacks.dryPercentage} className="h-2" />
                </div>
                 <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-blue-500 flex items-center gap-1.5"><CheckCircle className="h-4 w-4"/> Stack Perfeita RH</span>
                    <span className="text-sm font-bold">{summary.perfectStacks.reefer} ({summary.perfectStacks.reeferPercentage.toFixed(1)}%)</span>
                  </div>
                  <Progress value={summary.perfectStacks.reeferPercentage} className="h-2" />
                </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-lg">
        <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <div>
                  <CardTitle>Detalhes por Bloco</CardTitle>
                  <CardDescription>Análise da ocupação em cada bloco por tipo de carga (excluindo fileira E).</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="w-full sm:w-[220px] justify-between h-8">
                          <span className="truncate">
                            {blockFilter.length === 0
                              ? "Filtrar Blocos..."
                              : `${blockFilter.length} bloco(s) selecionado(s)`}
                          </span>
                          <ChevronDown className="h-4 w-4 opacity-50" />
                      </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-full sm:w-[220px] max-h-[300px] overflow-y-auto">
                      <DropdownMenuLabel>Blocos Disponíveis</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                       {summary.sortedBlocks.map(block => (
                        <DropdownMenuCheckboxItem
                          key={block}
                          checked={blockFilter.includes(block)}
                          onSelect={(e) => {
                            e.preventDefault();
                            handleBlockSelectionChange(block);
                          }}
                        >
                           <span className="truncate">{block}</span>
                        </DropdownMenuCheckboxItem>
                      ))}
                      {blockFilter.length > 0 && (
                          <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    setBlockFilter([]);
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
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Bloco</TableHead>
                <TableHead className="w-[50px]">Tipo</TableHead>
                <TableHead>Ocupação</TableHead>
                <TableHead className="text-right">Ocup.</TableHead>
                <TableHead className="text-right">Disp.</TableHead>
                <TableHead className="text-right">Bloq.</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBlockKeys.length > 0 ? filteredBlockKeys.flatMap(blockKey => {
                    const blockData = summary.blockStats[blockKey];
                    const rows = [];

                    // Render Reefer (RH) row if data exists
                    if (blockData.rh.total > 0) {
                      const rhOperationalCapacity = blockData.rh.total - blockData.rh.blocked;
                      const rhPercentage = rhOperationalCapacity > 0 ? (blockData.rh.occupied / rhOperationalCapacity) * 100 : 0;
                      rows.push(
                        <TableRow key={`${blockKey}-rh`}>
                            <TableCell className="font-mono text-xs font-medium">{blockKey}</TableCell>
                            <TableCell><Snowflake className="h-4 w-4 text-blue-500" title="Reefer (RH)"/></TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Progress value={rhPercentage} className="h-1.5 w-20" />
                                    <span className="text-xs font-mono text-muted-foreground w-10 text-right">{rhPercentage.toFixed(0)}%</span>
                                </div>
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium">{blockData.rh.occupied}</TableCell>
                            <TableCell className="text-right text-xs font-medium">{blockData.rh.available}</TableCell>
                            <TableCell className="text-right text-xs font-medium">{blockData.rh.blocked}</TableCell>
                            <TableCell className="text-right text-xs font-bold">{blockData.rh.total}</TableCell>
                        </TableRow>
                      );
                    }

                    // Render Dry row if data exists
                    if (blockData.dry.total > 0) {
                       const dryOperationalCapacity = blockData.dry.total - blockData.dry.blocked;
                       const dryPercentage = dryOperationalCapacity > 0 ? (blockData.dry.occupied / dryOperationalCapacity) * 100 : 0;
                      rows.push(
                         <TableRow key={`${blockKey}-dry`}>
                            <TableCell className="font-mono text-xs font-medium">{blockKey}</TableCell>
                            <TableCell><Box className="h-4 w-4 text-green-600" title="Dry"/></TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Progress value={dryPercentage} className="h-1.5 w-20" />
                                    <span className="text-xs font-mono text-muted-foreground w-10 text-right">{dryPercentage.toFixed(0)}%</span>
                                </div>
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium">{blockData.dry.occupied}</TableCell>
                            <TableCell className="text-right text-xs font-medium">{blockData.dry.available}</TableCell>
                            <TableCell className="text-right text-xs font-medium">{blockData.dry.blocked}</TableCell>
                            <TableCell className="text-right text-xs font-bold">{blockData.dry.total}</TableCell>
                        </TableRow>
                      );
                    }

                    return rows;
                }) : (
                   <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                            Nenhum bloco encontrado para o(s) filtro(s) selecionado(s).
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

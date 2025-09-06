
"use client";

import React, { useState } from 'react';
import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { HardDriveUpload, Snowflake, Box } from 'lucide-react';
import { Progress } from './ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface YardSummaryProps {
  slots: Slot[];
}

export default function YardSummary({ slots }: YardSummaryProps) {
  const [blockFilter, setBlockFilter] = useState('all');

  const summary = useMemo(() => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    
    if (operationalSlots.length === 0) {
        return null;
    }

    // --- REEFER STATS (Modules 06-42) ---
    const reeferCapacitySlots = operationalSlots.filter(s => {
        const moduleNum = parseInt(s.module, 10);
        return moduleNum >= 6 && moduleNum < 42;
    });
    const reeferCapacity = reeferCapacitySlots.length;
    const reeferOccupied = reeferCapacitySlots.filter(s => !s.available && !s.isBlocked && s.cargoType === 'reefer').length;
    const reeferOccupiedPercentage = reeferCapacity > 0 ? (reeferOccupied / reeferCapacity) * 100 : 0;

    // --- DRY STATS (Modules 42+) ---
    const dryCapacitySlots = operationalSlots.filter(s => parseInt(s.module, 10) >= 42);
    const dryCapacity = dryCapacitySlots.length;
    const dryOccupied = dryCapacitySlots.filter(s => !s.available && !s.isBlocked && s.cargoType === 'dry').length;
    const dryOccupiedPercentage = dryCapacity > 0 ? (dryOccupied / dryCapacity) * 100 : 0;
    
    // Per-block stats logic
    const blockStats = operationalSlots.reduce((acc, slot) => {
        const blockKey = slot.block;
        if (!acc[blockKey]) {
            acc[blockKey] = {
                rh: { total: 0, occupied: 0, available: 0, blocked: 0 },
                dry: { total: 0, occupied: 0, available: 0, blocked: 0 },
            };
        }

        const moduleNum = parseInt(slot.module, 10);
        let typeKey: 'rh' | 'dry' | null = null;
        
        if(moduleNum >= 6 && moduleNum < 42) typeKey = 'rh';
        if(moduleNum >= 42) typeKey = 'dry';

        if(typeKey){
            acc[blockKey][typeKey].total++;
             if (slot.isBlocked) {
                acc[blockKey][typeKey].blocked++;
            } else if (slot.available) {
                acc[blockKey][typeKey].available++;
            } else {
                acc[blockKey][typeKey].occupied++;
            }
        }
        return acc;
    }, {} as { [key: string]: { 
        rh: { total: number; occupied: number; available: number; blocked: number };
        dry: { total: number; occupied: number; available: number; blocked: number };
     }});

    const sortedBlocks = Object.keys(blockStats).sort();

    return {
      rh: {
        occupationPercentage: reeferOccupiedPercentage,
      },
      dry: {
        occupationPercentage: dryOccupiedPercentage,
      },
      blockStats,
      sortedBlocks,
    };
  }, [slots]);

  const filteredBlockKeys = useMemo(() => {
    if (!summary) return [];
    if (blockFilter === 'all') {
      return summary.sortedBlocks;
    }
    return summary.sortedBlocks.filter(key => key === blockFilter);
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
          <CardDescription>Visão geral da capacidade e ocupação (excluindo fileira E).</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-medium text-blue-500 flex items-center gap-1.5"><Snowflake className="h-3 w-3"/> Ocupação RH</span>
                <span className="text-xs font-bold">{summary.rh.occupationPercentage.toFixed(1)}%</span>
              </div>
              <Progress value={summary.rh.occupationPercentage} className="h-2" />
            </div>
             <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-medium text-green-600 flex items-center gap-1.5"><Box className="h-3 w-3"/> Ocupação Dry</span>
                <span className="text-xs font-bold">{summary.dry.occupationPercentage.toFixed(1)}%</span>
              </div>
              <Progress value={summary.dry.occupationPercentage} className="h-2" />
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
                <Select value={blockFilter} onValueChange={setBlockFilter}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Filtrar Bloco..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Blocos</SelectItem>
                    {summary.sortedBlocks.map(blockKey => (
                       <SelectItem key={blockKey} value={blockKey}>{blockKey}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              {filteredBlockKeys.length > 0 ? filteredBlockKeys.map(blockKey => {
                    const blockData = summary.blockStats[blockKey];
                    const hasRhData = blockData.rh.total > 0;
                    const hasDryData = blockData.dry.total > 0;
                    
                    const rhPercentage = blockData.rh.total > 0 ? (blockData.rh.occupied / blockData.rh.total) * 100 : 0;
                    const dryPercentage = blockData.dry.total > 0 ? (blockData.dry.occupied / blockData.dry.total) * 100 : 0;

                    return (
                    <React.Fragment key={blockKey}>
                        {hasRhData && (
                            <TableRow>
                                <TableCell className="font-mono text-xs font-medium" rowSpan={hasDryData ? 2 : 1}>{blockKey}</TableCell>
                                <TableCell><Snowflake className="h-4 w-4 text-blue-500" title="Reefer (RH)"/></TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Progress value={rhPercentage} className="h-1.5 w-20" />
                                        <span className="text-xs font-mono text-muted-foreground w-10 text-right">{rhPercentage.toFixed(0)}%</span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right text-xs font-medium text-blue-500">{blockData.rh.occupied}</TableCell>
                                <TableCell className="text-right text-xs font-medium text-green-500">{blockData.rh.available}</TableCell>
                                <TableCell className="text-right text-xs font-medium text-amber-500">{blockData.rh.blocked}</TableCell>
                                <TableCell className="text-right text-xs font-bold">{blockData.rh.total}</TableCell>
                            </TableRow>
                        )}
                        {hasDryData && (
                            <TableRow className={hasRhData ? 'border-t-0' : ''}>
                                {!hasRhData && <TableCell className="font-mono text-xs font-medium">{blockKey}</TableCell>}
                                <TableCell><Box className="h-4 w-4 text-green-600" title="Dry"/></TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Progress value={dryPercentage} className="h-1.5 w-20" />
                                        <span className="text-xs font-mono text-muted-foreground w-10 text-right">{dryPercentage.toFixed(0)}%</span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right text-xs font-medium text-blue-500">{blockData.dry.occupied}</TableCell>
                                <TableCell className="text-right text-xs font-medium text-green-500">{blockData.dry.available}</TableCell>
                                <TableCell className="text-right text-xs font-medium text-amber-500">{blockData.dry.blocked}</TableCell>
                                <TableCell className="text-right text-xs font-bold">{blockData.dry.total}</TableCell>
                            </TableRow>
                        )}
                    </React.Fragment>
                    );
                }) : (
                   <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                            Nenhum bloco encontrado.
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

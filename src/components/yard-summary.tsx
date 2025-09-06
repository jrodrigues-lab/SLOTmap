
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { HardDriveUpload, CheckCircle, AlertCircle, Ban, Truck, Snowflake, Box } from 'lucide-react';
import { Progress } from './ui/progress';

interface YardSummaryProps {
  slots: Slot[];
}

export default function YardSummary({ slots }: YardSummaryProps) {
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
    const reeferOccupied = reeferCapacitySlots.filter(s => !s.available && !s.isBlocked).length;
    const reeferAvailable = reeferCapacitySlots.filter(s => s.available && !s.isBlocked).length;
    const reeferBlocked = reeferCapacitySlots.filter(s => s.isBlocked).length;
    const reeferOccupiedPercentage = reeferCapacity > 0 ? (reeferOccupied / reeferCapacity) * 100 : 0;

    // --- DRY STATS (Modules 42+) ---
    const dryCapacitySlots = operationalSlots.filter(s => parseInt(s.module, 10) >= 42);
    const dryCapacity = dryCapacitySlots.length;
    const dryOccupied = dryCapacitySlots.filter(s => !s.available && !s.isBlocked).length;
    const dryAvailable = dryCapacitySlots.filter(s => s.available && !s.isBlocked).length;
    const dryBlocked = dryCapacitySlots.filter(s => s.isBlocked).length;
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
        capacity: reeferCapacity,
        occupied: reeferOccupied,
        available: reeferAvailable,
        blocked: reeferBlocked,
        occupationPercentage: reeferOccupiedPercentage,
      },
      dry: {
        capacity: dryCapacity,
        occupied: dryOccupied,
        available: dryAvailable,
        blocked: dryBlocked,
        occupationPercentage: dryOccupiedPercentage,
      },
      blockStats,
      sortedBlocks,
    };
  }, [slots]);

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

  const totalCapacity = summary.rh.capacity + summary.dry.capacity;
  const totalOccupied = summary.rh.occupied + summary.dry.occupied;
  const totalAvailable = summary.rh.available + summary.dry.available;
  const totalBlocked = summary.rh.blocked + summary.dry.blocked;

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
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center mt-4">
            <div className="p-2 bg-muted rounded-lg">
              <Truck className="mx-auto h-5 w-5 text-muted-foreground mb-1" />
              <p className="text-xl font-bold">{totalCapacity}</p>
              <p className="text-xs text-muted-foreground">Capacidade</p>
            </div>
            <div className="p-2 bg-muted rounded-lg">
              <AlertCircle className="mx-auto h-5 w-5 text-blue-500 mb-1" />
              <p className="text-xl font-bold">{totalOccupied}</p>
              <p className="text-xs text-muted-foreground">Ocupadas</p>
            </div>
            <div className="p-2 bg-muted rounded-lg">
              <CheckCircle className="mx-auto h-5 w-5 text-green-500 mb-1" />
              <p className="text-xl font-bold">{totalAvailable}</p>
              <p className="text-xs text-muted-foreground">Disponíveis</p>
            </div>
            <div className="p-2 bg-muted rounded-lg">
              <Ban className="mx-auto h-5 w-5 text-amber-500 mb-1" />
              <p className="text-xl font-bold">{totalBlocked}</p>
              <p className="text-xs text-muted-foreground">Bloqueadas</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Detalhes por Bloco</CardTitle>
           <CardDescription>Análise da ocupação em cada bloco por tipo de carga (excluindo fileira E).</CardDescription>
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
              {summary.sortedBlocks.map(blockKey => {
                const blockData = summary.blockStats[blockKey];
                const hasRhData = blockData.rh.total > 0;
                const hasDryData = blockData.dry.total > 0;
                
                const rhPercentage = blockData.rh.total > 0 ? (blockData.rh.occupied / blockData.rh.total) * 100 : 0;
                const dryPercentage = blockData.dry.total > 0 ? (blockData.dry.occupied / blockData.dry.total) * 100 : 0;

                return (
                  <>
                    {hasRhData && (
                        <TableRow key={`${blockKey}-rh`}>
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
                         <TableRow key={`${blockKey}-dry`} className={hasRhData ? 'border-t-0' : ''}>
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
                  </>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

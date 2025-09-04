
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { HardDriveUpload, CheckCircle, AlertCircle, Ban, Truck } from 'lucide-react';
import { Progress } from './ui/progress';

interface YardSummaryProps {
  slots: Slot[];
}

export default function YardSummary({ slots }: YardSummaryProps) {
  const summary = useMemo(() => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    const totalCapacity = operationalSlots.length;
    const occupied = operationalSlots.filter(s => !s.available && !s.isBlocked).length;
    const available = operationalSlots.filter(s => s.available && !s.isBlocked).length;
    const blocked = operationalSlots.filter(s => s.isBlocked).length;
    const occupationPercentage = totalCapacity > 0 ? (occupied / totalCapacity) * 100 : 0;
    
    if (totalCapacity === available) { // No data uploaded yet
      return null;
    }

    const blockStats = operationalSlots.reduce((acc, slot) => {
      const blockKey = slot.block;
      if (!acc[blockKey]) {
        acc[blockKey] = {
          total: 0,
          occupied: 0,
          available: 0,
          blocked: 0,
        };
      }
      acc[blockKey].total++;
      if (slot.isBlocked) {
        acc[blockKey].blocked++;
      } else if (slot.available) {
        acc[blockKey].available++;
      } else {
        acc[blockKey].occupied++;
      }
      return acc;
    }, {} as { [key: string]: { total: number; occupied: number; available: number; blocked: number } });

    const sortedBlocks = Object.keys(blockStats).sort();

    return {
      totalCapacity,
      occupied,
      available,
      blocked,
      occupationPercentage,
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

  return (
    <div className="space-y-4">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Estatísticas Gerais do Pátio</CardTitle>
          <CardDescription>Visão geral da capacidade e ocupação (excluindo fileira E).</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-2">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-primary">Ocupação Total</span>
              <span className="text-xs font-bold">{summary.occupationPercentage.toFixed(1)}%</span>
            </div>
            <Progress value={summary.occupationPercentage} className="h-2" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
            <div className="p-2 bg-muted rounded-lg">
              <Truck className="mx-auto h-5 w-5 text-muted-foreground mb-1" />
              <p className="text-xl font-bold">{summary.totalCapacity}</p>
              <p className="text-xs text-muted-foreground">Capacidade</p>
            </div>
            <div className="p-2 bg-muted rounded-lg">
              <AlertCircle className="mx-auto h-5 w-5 text-blue-500 mb-1" />
              <p className="text-xl font-bold">{summary.occupied}</p>
              <p className="text-xs text-muted-foreground">Ocupadas</p>
            </div>
            <div className="p-2 bg-muted rounded-lg">
              <CheckCircle className="mx-auto h-5 w-5 text-green-500 mb-1" />
              <p className="text-xl font-bold">{summary.available}</p>
              <p className="text-xs text-muted-foreground">Disponíveis</p>
            </div>
            <div className="p-2 bg-muted rounded-lg">
              <Ban className="mx-auto h-5 w-5 text-amber-500 mb-1" />
              <p className="text-xl font-bold">{summary.blocked}</p>
              <p className="text-xs text-muted-foreground">Bloqueadas</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Detalhes por Bloco</CardTitle>
           <CardDescription>Análise da ocupação em cada bloco (excluindo fileira E).</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Bloco</TableHead>
                <TableHead>Ocupação</TableHead>
                <TableHead className="text-right">Ocup.</TableHead>
                <TableHead className="text-right">Disp.</TableHead>
                <TableHead className="text-right">Bloq.</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.sortedBlocks.map(blockKey => {
                const stats = summary.blockStats[blockKey];
                const percentage = stats.total > 0 ? (stats.occupied / stats.total) * 100 : 0;
                return (
                  <TableRow key={blockKey}>
                    <TableCell className="font-mono text-xs font-medium">{blockKey}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={percentage} className="h-1.5 w-20" />
                        <span className="text-xs text-muted-foreground">{percentage.toFixed(0)}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium text-blue-500">{stats.occupied}</TableCell>
                    <TableCell className="text-right text-xs font-medium text-green-500">{stats.available}</TableCell>
                    <TableCell className="text-right text-xs font-medium text-amber-500">{stats.blocked}</TableCell>
                    <TableCell className="text-right text-xs font-bold">{stats.total}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}


"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { HardDriveUpload, Truck } from 'lucide-react';

interface ServiceSummaryProps {
  slots: Slot[];
}

interface ServiceStat {
  total: number;
  reefer: number;
  dry: number;
}

export default function ServiceSummary({ slots }: ServiceSummaryProps) {
  const serviceStats = useMemo(() => {
    const stats: Record<string, ServiceStat> = {};
    const occupiedSlots = slots.filter(s => 
        s.containerId && 
        s.service &&
        s.category !== 'IMPRT' // Only exclude if category is explicitly 'IMPRT'
    );

    if (occupiedSlots.length === 0) {
        return null;
    }

    occupiedSlots.forEach(slot => {
      if (slot.service) {
        if (!stats[slot.service]) {
          stats[slot.service] = { total: 0, reefer: 0, dry: 0 };
        }
        stats[slot.service].total++;
        if (slot.cargoType === 'reefer') {
          stats[slot.service].reefer++;
        } else {
          stats[slot.service].dry++;
        }
      }
    });

    return Object.entries(stats)
      .map(([service, data]) => ({ service, ...data }))
      .sort((a, b) => b.total - a.total);
  }, [slots]);

  if (!serviceStats) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="text-primary" />
            Resumo por Serviço
          </CardTitle>
          <CardDescription>Nenhum contêiner de exportação com serviço definido encontrado no pátio.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Carregue uma planilha com as colunas 'Service' e 'Category' para ver a análise.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Truck className="text-primary" />
            Resumo por Serviço
        </CardTitle>
        <CardDescription>Total de contêineres em pátio agrupados por serviço (excluindo categoria 'IMPRT').</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[200px] pr-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Serviço</TableHead>
                <TableHead className="text-right">Dry</TableHead>
                <TableHead className="text-right">RH</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {serviceStats.map(({ service, dry, reefer, total }) => (
                <TableRow key={service}>
                  <TableCell className="font-medium">{service}</TableCell>
                  <TableCell className="text-right text-green-600 font-medium">{dry}</TableCell>
                  <TableCell className="text-right text-blue-500 font-medium">{reefer}</TableCell>
                  <TableCell className="text-right font-bold">{total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}


"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Briefcase, Snowflake, Box } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';

interface ServiceSummaryProps {
  slots: Slot[];
}

interface ServiceStats {
  total: number;
  reefer: number;
  dry: number;
}

export default function ServiceSummary({ slots }: ServiceSummaryProps) {
  const serviceStats = useMemo(() => {
    const stats: Record<string, ServiceStats> = {};

    const occupiedSlots = slots.filter(s => !s.available && s.service);

    for (const slot of occupiedSlots) {
      const serviceName = slot.service!;
      if (!stats[serviceName]) {
        stats[serviceName] = { total: 0, reefer: 0, dry: 0 };
      }
      stats[serviceName].total++;
      if (slot.cargoType === 'reefer') {
        stats[serviceName].reefer++;
      } else if (slot.cargoType === 'dry') {
        stats[serviceName].dry++;
      }
    }

    return Object.entries(stats)
      .map(([service, counts]) => ({ service, ...counts }))
      .sort((a, b) => b.total - a.total);

  }, [slots]);

  const hasAnyServiceData = useMemo(() => slots.some(s => !!s.service), [slots]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="text-primary" />
          Resumo por Serviço
        </CardTitle>
        <CardDescription>
          Total de contêineres para cada serviço no pátio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasAnyServiceData ? (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum contêiner com serviço definido.
          </div>
        ) : (
          <ScrollArea className="h-[240px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Serviço</TableHead>
                  <TableHead className="text-center w-20">Reefer</TableHead>
                  <TableHead className="text-center w-20">Dry</TableHead>
                  <TableHead className="text-right w-20">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {serviceStats.map(({ service, total, reefer, dry }) => (
                  <TableRow key={service}>
                    <TableCell className="font-medium truncate" title={service}>
                      {service}
                    </TableCell>
                    <TableCell className="text-center font-mono text-orange-600">
                       <div className="flex items-center justify-center gap-1.5">
                         <Snowflake className="h-3 w-3 opacity-70" /> {reefer}
                       </div>
                    </TableCell>
                    <TableCell className="text-center font-mono text-green-700">
                       <div className="flex items-center justify-center gap-1.5">
                        <Box className="h-3 w-3 opacity-70" /> {dry}
                       </div>
                    </TableCell>
                    <TableCell className="text-right font-bold font-mono">{total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}


"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ship, Clipboard, Search } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';

interface ShipSummaryCardProps {
  slots: Slot[];
}

interface ShipSummary {
  shipName: string;
  dryCount: number;
  reeferCount: number;
  totalCount: number;
}

export default function ShipSummaryCard({ slots }: ShipSummaryCardProps) {
  const { toast } = useToast();
  const [filter, setFilter] = useState('');

  const shipSummaries = useMemo(() => {
    const occupiedSlots = slots.filter(s => !s.available && s.shipName);
    if (occupiedSlots.length === 0) {
      return [];
    }

    const summaryMap = new Map<string, { dryCount: number, reeferCount: number }>();

    occupiedSlots.forEach(slot => {
      if (!slot.shipName) return;

      if (!summaryMap.has(slot.shipName)) {
        summaryMap.set(slot.shipName, { dryCount: 0, reeferCount: 0 });
      }

      const current = summaryMap.get(slot.shipName)!;
      if (slot.cargoType === 'reefer') {
        current.reeferCount++;
      } else {
        current.dryCount++;
      }
    });

    const summaries: ShipSummary[] = Array.from(summaryMap.entries()).map(([shipName, counts]) => ({
      shipName,
      ...counts,
      totalCount: counts.dryCount + counts.reeferCount,
    }));

    const filteredSummaries = summaries.filter(summary =>
      summary.shipName.toLowerCase().includes(filter.toLowerCase())
    );

    return filteredSummaries.sort((a, b) => b.totalCount - a.totalCount);
  }, [slots, filter]);
  
  const hasAnyData = useMemo(() => slots.some(s => !s.available && s.shipName), [slots]);

  const handleCopy = () => {
    if (shipSummaries.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Nada para copiar',
        description: 'Não há dados de navios para copiar.',
      });
      return;
    }
    
    const tableContent = shipSummaries.map(s => 
      `${s.shipName}\t${s.dryCount}\t${s.reeferCount}\t${s.totalCount}`
    ).join('\n');
    
    const header = "Navio\tDry\tRH\tTotal\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${shipSummaries.length} linhas copiadas para a área de transferência.`,
      });
    });
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ship className="text-primary" />
          Resumo por Navio
        </CardTitle>
        <CardDescription>
          Contagem de contêineres a embarcar, por tipo (Dry/RH).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasAnyData ? (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum contêiner de embarque encontrado no pátio.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar navio..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10"
              />
            </div>
            <ScrollArea className="h-[250px] border rounded-md">
              {shipSummaries.length > 0 ? (
                <Table>
                  <TableHeader className="sticky top-0 bg-muted z-10">
                    <TableRow>
                      <TableHead>Navio</TableHead>
                      <TableHead className="text-right">Dry</TableHead>
                      <TableHead className="text-right">RH</TableHead>
                      <TableHead className="text-right font-bold">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipSummaries.map(summary => (
                      <TableRow key={summary.shipName}>
                        <TableCell className="font-medium truncate" title={summary.shipName}>{summary.shipName}</TableCell>
                        <TableCell className="text-right">{summary.dryCount}</TableCell>
                        <TableCell className="text-right text-blue-500 font-medium">{summary.reeferCount}</TableCell>
                        <TableCell className="text-right font-bold">{summary.totalCount}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="h-full flex items-center justify-center text-center text-sm text-muted-foreground p-4">
                  Nenhum navio encontrado para o filtro "{filter}".
                </div>
              )}
            </ScrollArea>
          </div>
        )}
      </CardContent>
       {hasAnyData && (
        <CardFooter>
            <Button className="w-full" variant="outline" onClick={handleCopy}>
                <Clipboard className="mr-2 h-4 w-4" />
                Copiar Lista ({shipSummaries.length})
            </Button>
        </CardFooter>
      )}
    </Card>
  );
}

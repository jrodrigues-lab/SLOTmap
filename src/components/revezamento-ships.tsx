
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Anchor } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';

interface RevezamentoShipsProps {
  slots: Slot[];
}

interface ShipCount {
    name: string;
    count: number;
}

export default function RevezamentoShips({ slots }: RevezamentoShipsProps) {

  const revezamentoShips = useMemo(() => {
    const revezamentoSubModulesA02_A04 = ['38', '42'];
    const revezamentoSubModulesA05 = ['42', '46'];
    
    const shipCounts: { [key: string]: number } = {};

    slots.forEach(slot => {
      if (slot.available || !slot.shipName) return;

      const module = slot.module;
      const subModule = slot.block.substring(3); // e.g., '06' from 'A0206'

      let isRevezamento = false;
      if (['A02', 'A03', 'A04'].includes(module) && revezamentoSubModulesA02_A04.includes(subModule)) {
        isRevezamento = true;
      } else if (module === 'A05' && revezamentoSubModulesA05.includes(subModule)) {
        isRevezamento = true;
      }
      
      if (isRevezamento) {
          shipCounts[slot.shipName] = (shipCounts[slot.shipName] || 0) + 1;
      }
    });

    return Object.entries(shipCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a,b) => b.count - a.count);

  }, [slots]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Anchor className="text-primary" />
          Navios no Revezamento
        </CardTitle>
        <CardDescription>
          Contêineres aguardando embarque nos blocos de revezamento.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {revezamentoShips.length > 0 ? (
          <ScrollArea className="h-[200px] border rounded-md">
            <Table>
              <TableHeader className="sticky top-0 bg-muted/90">
                <TableRow>
                  <TableHead>Navio</TableHead>
                  <TableHead className="text-right">Qtd.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revezamentoShips.map((ship) => (
                    <TableRow key={ship.name}>
                        <TableCell className="font-medium">{ship.name}</TableCell>
                        <TableCell className="text-right font-mono">{ship.count}</TableCell>
                    </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum navio no revezamento.
          </div>
        )}
      </CardContent>
    </Card>
  );
}


"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Wind, Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

interface RiskyEmptyStacksProps {
  slots: Slot[];
}

export default function RiskyEmptyStacks({ slots }: RiskyEmptyStacksProps) {
  const { toast } = useToast();

  const riskySlots = useMemo(() => {
    // 1. Group all occupied slots by their vertical stack key (label without height)
    const stacks = new Map<string, Slot[]>();
    slots.forEach(slot => {
        if (!slot.containerId) return;
        const stackKey = slot.label.slice(0, -1);
        if (!stacks.has(stackKey)) {
            stacks.set(stackKey, []);
        }
        stacks.get(stackKey)!.push(slot);
    });

    const atRisk: Slot[] = [];
    const riskyHeights = ['C', 'D', 'E', 'F'];

    // 2. Iterate through each stack to find the risky ones
    stacks.forEach(stack => {
        // Condition 1: Must be a "single stack" (only one container in the whole column)
        if (stack.length === 1) {
            const singleSlot = stack[0];
            // Condition 2: The container must be empty ('MTY')
            // Condition 3: The container must be at height 'C' (3) or higher
            if (singleSlot.category === 'MTY' && riskyHeights.includes(singleSlot.height)) {
                atRisk.push(singleSlot);
            }
        }
    });

    // Sort the results for consistent display
    return atRisk.sort((a, b) => a.label.localeCompare(b.label));

  }, [slots]);
  
  const copyToClipboard = () => {
    if (riskySlots.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Nada para copiar',
        description: 'Não há pilhas de risco para copiar.',
      });
      return;
    }
    
    const tableContent = riskySlots.map(slot => 
      `${slot.block}\t${slot.label}\t${slot.containerId || 'N/A'}`
    ).join('\n');
    
    const header = "Bloco\tPosição\tContêiner\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${riskySlots.length} linhas copiadas para a área de transferência.`,
      });
    }, (err) => {
      toast({
        variant: 'destructive',
        title: 'Falha ao copiar',
        description: 'Não foi possível copiar os dados.',
      });
      console.error('Could not copy text: ', err);
    });
  };

  const hasData = useMemo(() => slots.some(s => !s.available), [slots]);

  return (
    <Card className="shadow-lg flex-1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wind className="text-destructive" />
          Pilhas de Vazios em Risco
        </CardTitle>
        <CardDescription>
          Pilhas "solteiras" de contêineres vazios ('MTY') em altura igual ou superior a 'C'.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasData && riskySlots.length > 0 ? (
          <ScrollArea className="h-[240px] border rounded-md">
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead className="h-6 w-[80px] py-1">Bloco</TableHead>
                    <TableHead className="h-6 w-[120px] py-1">Posição</TableHead>
                    <TableHead className="h-6 py-1">Contêiner</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {riskySlots.map(slot => (
                    <TableRow key={slot.id}>
                        <TableCell className="font-mono text-xs py-0.5">{slot.block}</TableCell>
                        <TableCell className="font-mono text-xs py-0.5">{slot.label}</TableCell>
                        <TableCell className="text-xs py-0.5">{slot.containerId}</TableCell>
                    </TableRow>
                    ))}
                </TableBody>
            </Table>
          </ScrollArea>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            {hasData ? "Nenhuma pilha de risco encontrada." : "Aguardando dados de ocupação."}
          </div>
        )}
      </CardContent>
       {riskySlots.length > 0 && (
        <CardFooter>
          <Button className="w-full" variant="outline" onClick={copyToClipboard}>
            <Clipboard className="mr-2 h-4 w-4" />
            Copiar Lista ({riskySlots.length})
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

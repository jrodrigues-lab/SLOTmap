
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Wind, Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';

interface RiskyEmptyStacksProps {
  slots: Slot[];
}

interface IsolatedStackInfo {
  streetKey: string;
  block: string;
  containers: Slot[]; // Store all containers in the stack
  topContainer: { // Keep for display
    label: string;
    containerId: string;
    status: 'Full' | 'Empty';
  };
}

const HEIGHT_RANK: { [key: string]: number } = { 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };

export default function RiskyEmptyStacks({ slots }: RiskyEmptyStacksProps) {
  const { toast } = useToast();

  const { isolatedStacks, totalCount } = useMemo(() => {
    if (slots.length === 0) {
      return { isolatedStacks: [], totalCount: 0 };
    }

    const modules = new Map<string, Slot[]>();
    slots.forEach(slot => {
      const moduleKey = `${slot.block}-${slot.module}`;
      if (!modules.has(moduleKey)) {
        modules.set(moduleKey, []);
      }
      modules.get(moduleKey)!.push(slot);
    });

    const atRisk: IsolatedStackInfo[] = [];

    modules.forEach((moduleSlots, moduleKey) => {
      const streets = new Map<string, Slot[]>();
      moduleSlots.forEach(slot => {
        if (!streets.has(slot.street)) {
          streets.set(slot.street, []);
        }
        streets.get(slot.street)!.push(slot);
      });
      
      const sortedStreetNumbers = Array.from(streets.keys()).map(Number).sort((a, b) => a - b);

      for (let i = 0; i < sortedStreetNumbers.length; i++) {
        const currentStreetNum = sortedStreetNumbers[i];
        const currentStreetKey = String(currentStreetNum);
        const currentStreetSlots = streets.get(currentStreetKey)!;
        
        const containersInStreet = currentStreetSlots.filter(s => s.containerId);
        
        if (containersInStreet.length < 4) continue;

        const leftStreetNum = sortedStreetNumbers[i - 1];
        const isLeftEmpty = leftStreetNum === undefined || streets.get(String(leftStreetNum))!.every(s => !s.containerId);

        const rightStreetNum = sortedStreetNumbers[i + 1];
        const isRightEmpty = rightStreetNum === undefined || streets.get(String(rightStreetNum))!.every(s => !s.containerId);

        if (isLeftEmpty && isRightEmpty) {
          const topContainer = containersInStreet.reduce((prev, current) => {
            return (HEIGHT_RANK[current.height] > HEIGHT_RANK[prev.height]) ? current : prev;
          });

          atRisk.push({
            streetKey: `${moduleKey}-${currentStreetKey.padStart(2, '0')}`,
            block: topContainer.block,
            containers: containersInStreet,
            topContainer: {
              label: topContainer.label,
              containerId: topContainer.containerId!,
              status: topContainer.category === 'MTY' ? 'Empty' : 'Full',
            },
          });
        }
      }
    });

    return { 
        isolatedStacks: atRisk.sort((a,b) => a.streetKey.localeCompare(b.streetKey)), 
        totalCount: atRisk.length 
    };

  }, [slots]);
  
  const copyToClipboard = (stacksToCopy?: IsolatedStackInfo[]) => {
    const stacks = stacksToCopy || isolatedStacks;
    
    if (stacks.length === 0) {
      toast({ variant: 'destructive', title: 'Nada para copiar' });
      return;
    }
    
    const fullUnits: string[] = [];
    const emptyUnits: string[] = [];

    stacks.forEach(stack => {
        const topTwoContainers = stack.containers
            .sort((a, b) => HEIGHT_RANK[b.height] - HEIGHT_RANK[a.height])
            .slice(0, 2);
        
        topTwoContainers.forEach(container => {
            if (container.category === 'MTY') {
                emptyUnits.push(container.containerId!);
            } else {
                fullUnits.push(container.containerId!);
            }
        });
    });

    let content = "";
    let toastDescription = "";

    if (fullUnits.length > 0) {
        content += "--- CHEIOS ---\n" + fullUnits.join('\n');
        toastDescription += `${fullUnits.length} cheios. `;
    }

    if (emptyUnits.length > 0) {
        if (content.length > 0) content += "\n\n";
        content += "--- VAZIOS ---\n" + emptyUnits.join('\n');
        toastDescription += `${emptyUnits.length} vazios.`;
    }
    
    if (content.length === 0) {
        toast({ variant: 'destructive', title: 'Nada para copiar' });
        return;
    }
    
    navigator.clipboard.writeText(content).then(() => {
      toast({
        title: 'Copiado!',
        description: `Unidades copiadas: ${toastDescription.trim()}`,
      });
    }, (err) => {
      toast({
        variant: 'destructive',
        title: 'Falha ao copiar',
      });
    });
  };

  const hasData = useMemo(() => slots.some(s => !s.available), [slots]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wind className="text-destructive" />
          Pilhas Isoladas em Risco (Vento)
        </CardTitle>
        <CardDescription>
          Ruas com 4 ou mais contêineres, cujas ruas vizinhas (esquerda e direita) estão vazias.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasData && totalCount > 0 ? (
          <ScrollArea className="h-[240px] border rounded-md">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="h-8 py-1">Rua</TableHead>
                        <TableHead className="h-8 py-1">Pos. Topo</TableHead>
                        <TableHead className="h-8 py-1">Cont. Topo</TableHead>
                        <TableHead className="h-8 py-1">Status</TableHead>
                        <TableHead className="h-8 py-1 text-center">Total</TableHead>
                        <TableHead className="h-8 py-1 text-right">Ação</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isolatedStacks.map((stack) => (
                        <TableRow key={stack.streetKey}>
                            <TableCell className="font-mono text-xs font-bold py-1">{stack.streetKey}</TableCell>
                            <TableCell className="font-mono text-xs py-1">{stack.topContainer.label}</TableCell>
                            <TableCell className="text-xs py-1">{stack.topContainer.containerId}</TableCell>
                            <TableCell className="text-xs py-1">
                                <span className={cn("font-semibold", stack.topContainer.status === 'Empty' ? 'text-amber-600' : 'text-foreground')}>
                                  {stack.topContainer.status}
                                </span>
                            </TableCell>
                            <TableCell className="text-center py-1">
                                <Badge variant="destructive">{stack.containers.length}</Badge>
                            </TableCell>
                            <TableCell className="text-right py-1">
                                 <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => copyToClipboard([stack])}
                                  aria-label={`Copiar dados da rua ${stack.streetKey}`}
                                >
                                  <Clipboard className="h-3 w-3" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
          </ScrollArea>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            {hasData ? "Nenhuma pilha isolada em risco encontrada." : "Aguardando dados de ocupação."}
          </div>
        )}
      </CardContent>
       {totalCount > 0 && (
        <CardFooter>
          <Button className="w-full" variant="outline" onClick={() => copyToClipboard()}>
            <Clipboard className="mr-2 h-4 w-4" />
            Copiar Lista de Unidades em Risco ({isolatedStacks.flatMap(s => s.containers.slice(0,2)).length})
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

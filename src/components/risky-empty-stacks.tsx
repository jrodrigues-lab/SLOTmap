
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';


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
    status: 'Full' | 'MTY';
  };
}

const HEIGHT_RANK: { [key: string]: number } = { 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };

export default function RiskyEmptyStacks({ slots }: RiskyEmptyStacksProps) {
  const { toast } = useToast();

  const { isolatedStacks, totalCount, totalFull, totalEmpty } = useMemo(() => {
    if (slots.length === 0) {
      return { isolatedStacks: [], totalCount: 0, totalFull: 0, totalEmpty: 0 };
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
              status: topContainer.frghtKind === 'MTY' ? 'MTY' : 'Full',
            },
          });
        }
      }
    });

    let fullCount = 0;
    let emptyCount = 0;
    atRisk.forEach(stack => {
      const topTwo = stack.containers.sort((a, b) => HEIGHT_RANK[b.height] - HEIGHT_RANK[a.height]).slice(0, 2);
      topTwo.forEach(c => {
        if (c.frghtKind === 'MTY') {
          emptyCount++;
        } else {
          fullCount++;
        }
      });
    });

    return { 
        isolatedStacks: atRisk.sort((a,b) => a.streetKey.localeCompare(b.streetKey)), 
        totalCount: atRisk.length,
        totalFull: fullCount,
        totalEmpty: emptyCount,
    };

  }, [slots]);
  
  const copyToClipboard = (type: 'full' | 'empty' | 'all') => {
    if (isolatedStacks.length === 0) {
      toast({ variant: 'destructive', title: 'Nada para copiar' });
      return;
    }
    
    const fullUnits: string[] = [];
    const emptyUnits: string[] = [];

    isolatedStacks.forEach(stack => {
        const topTwoContainers = stack.containers
            .sort((a, b) => HEIGHT_RANK[b.height] - HEIGHT_RANK[a.height])
            .slice(0, 2);
        
        topTwoContainers.forEach(container => {
            if (container.frghtKind === 'MTY') {
                emptyUnits.push(container.containerId!);
            } else { // Assumes FCL or other is 'Full'
                fullUnits.push(container.containerId!);
            }
        });
    });

    let content = "";
    let toastDescription = "";
    let copiedCount = 0;

    if (type === 'all' || type === 'full') {
        if (fullUnits.length > 0) {
            content += "--- CHEIOS ---\n" + fullUnits.join('\n');
            toastDescription += `${fullUnits.length} cheios. `;
            copiedCount += fullUnits.length;
        }
    }

    if (type === 'all' || type === 'empty') {
         if (emptyUnits.length > 0) {
            if (content.length > 0) content += "\n\n";
            content += "--- VAZIOS ---\n" + emptyUnits.join('\n');
            toastDescription += `${emptyUnits.length} vazios.`;
            copiedCount += emptyUnits.length;
        }
    }
    
    if (copiedCount === 0) {
        toast({ 
            variant: 'destructive', 
            title: 'Nada para copiar',
            description: `Não há unidades do tipo '${type}' na lista.`
        });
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
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isolatedStacks.map((stack) => (
                        <TableRow key={stack.streetKey}>
                            <TableCell className="font-mono text-xs font-bold py-1">{stack.streetKey}</TableCell>
                            <TableCell className="font-mono text-xs py-1">{stack.topContainer.label}</TableCell>
                            <TableCell className="text-xs py-1">{stack.topContainer.containerId}</TableCell>
                            <TableCell className="text-xs py-1">
                                <span className={cn("font-semibold", stack.topContainer.status === 'MTY' ? 'text-amber-600' : 'text-foreground')}>
                                  {stack.topContainer.status}
                                </span>
                            </TableCell>
                            <TableCell className="text-center py-1">
                                <Badge variant="destructive">{stack.containers.length}</Badge>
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
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="w-full" variant="outline">
                <Clipboard className="mr-2 h-4 w-4" />
                Copiar Unidades em Risco...
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
                <DropdownMenuItem onClick={() => copyToClipboard('full')} disabled={totalFull === 0}>
                    Copiar Cheios ({totalFull})
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => copyToClipboard('empty')} disabled={totalEmpty === 0}>
                    Copiar Vazios ({totalEmpty})
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => copyToClipboard('all')} disabled={totalFull + totalEmpty === 0}>
                    Copiar Tudo ({totalFull + totalEmpty})
                </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardFooter>
      )}
    </Card>
  );
}

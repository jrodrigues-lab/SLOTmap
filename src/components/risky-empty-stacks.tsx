
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Wind, Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { cn } from '@/lib/utils';

interface RiskyEmptyStacksProps {
  slots: Slot[];
}

interface TopContainerInfo {
  label: string;
  containerId: string;
  status: 'Full' | 'Empty';
}

interface IsolatedStackInfo {
  streetKey: string;
  block: string;
  topContainer: TopContainerInfo;
  totalContainers: number;
}

const HEIGHT_RANK: { [key: string]: number } = { 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };

export default function RiskyEmptyStacks({ slots }: RiskyEmptyStacksProps) {
  const { toast } = useToast();

  const { isolatedStacks, totalCount } = useMemo(() => {
    if (slots.length === 0) {
      return { isolatedStacks: [], totalCount: 0 };
    }

    // 1. Group all slots by module
    const modules = new Map<string, Slot[]>();
    slots.forEach(slot => {
      const moduleKey = `${slot.block}-${slot.module}`;
      if (!modules.has(moduleKey)) {
        modules.set(moduleKey, []);
      }
      modules.get(moduleKey)!.push(slot);
    });

    const atRisk: IsolatedStackInfo[] = [];

    // 2. For each module, analyze its streets
    modules.forEach((moduleSlots, moduleKey) => {
      const streets = new Map<string, Slot[]>();
      moduleSlots.forEach(slot => {
        if (!streets.has(slot.street)) {
          streets.set(slot.street, []);
        }
        streets.get(slot.street)!.push(slot);
      });
      
      const sortedStreetNumbers = Array.from(streets.keys()).map(Number).sort((a, b) => a - b);

      // 3. Check each street for isolation and container count
      for (let i = 0; i < sortedStreetNumbers.length; i++) {
        const currentStreetNum = sortedStreetNumbers[i];
        const currentStreetKey = String(currentStreetNum);
        const currentStreetSlots = streets.get(currentStreetKey)!;
        
        const containersInStreet = currentStreetSlots.filter(s => s.containerId);
        
        // Condition: Must have 4 or more containers to be considered a risk
        if (containersInStreet.length < 4) continue;

        // Check left adjacent street
        const leftStreetNum = sortedStreetNumbers[i - 1];
        const isLeftEmpty = leftStreetNum === undefined || streets.get(String(leftStreetNum))!.every(s => !s.containerId);

        // Check right adjacent street
        const rightStreetNum = sortedStreetNumbers[i + 1];
        const isRightEmpty = rightStreetNum === undefined || streets.get(String(rightStreetNum))!.every(s => !s.containerId);

        // A street is at risk if it's isolated and has enough containers
        if (isLeftEmpty && isRightEmpty) {
          // Find the top container
          const topContainer = containersInStreet.reduce((prev, current) => {
            return (HEIGHT_RANK[current.height] > HEIGHT_RANK[prev.height]) ? current : prev;
          });

          atRisk.push({
            streetKey: `${moduleKey}-${currentStreetKey.padStart(2, '0')}`,
            block: topContainer.block,
            topContainer: {
              label: topContainer.label,
              containerId: topContainer.containerId!,
              status: topContainer.category === 'MTY' ? 'Empty' : 'Full',
            },
            totalContainers: containersInStreet.length,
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
    
    const tableContent = stacks.map(stack => {
        return `${stack.block}\t${stack.topContainer.label}\t${stack.topContainer.containerId}\t${stack.topContainer.status}`;
    }).join('\n');
    
    const header = "Bloco\tPosição Topo\tContêiner Topo\tStatus Topo\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${stacks.length} pilha(s) de risco copiada(s) para a área de transferência.`,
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
    <Card className="shadow-lg flex-1">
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
            <Accordion type="multiple" className="w-full px-2">
              {isolatedStacks.map((stack) => (
                <AccordionItem value={stack.streetKey} key={stack.streetKey}>
                  <AccordionTrigger className="text-sm font-medium hover:no-underline py-2">
                    <div className="flex justify-between items-center w-full">
                      <span className="font-mono text-sm font-bold">{stack.streetKey}</span>
                      <span className="font-mono bg-destructive/10 text-destructive rounded-md px-2 py-0.5 text-xs">
                        {stack.totalContainers}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-1 pb-2 pl-0 pr-1 text-xs">
                     <Table>
                       <TableHeader>
                         <TableRow>
                           <TableHead className="h-6 w-[80px] py-1">Pos. Topo</TableHead>
                           <TableHead className="h-6 w-[120px] py-1">Cont. Topo</TableHead>
                           <TableHead className="h-6 py-1">Status</TableHead>
                         </TableRow>
                       </TableHeader>
                       <TableBody>
                           <TableRow>
                             <TableCell className="font-mono text-xs py-0.5">{stack.topContainer.label}</TableCell>
                             <TableCell className="text-xs py-0.5">{stack.topContainer.containerId}</TableCell>
                             <TableCell className="text-xs py-0.5">
                               <div className="flex items-center justify-between">
                                <span className={cn("font-semibold", stack.topContainer.status === 'Empty' ? 'text-amber-600' : 'text-foreground')}>
                                  {stack.topContainer.status}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => copyToClipboard([stack])}
                                >
                                  <Clipboard className="h-3 w-3" />
                                </Button>
                               </div>
                             </TableCell>
                           </TableRow>
                       </TableBody>
                     </Table>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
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
            Copiar Lista ({totalCount})
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

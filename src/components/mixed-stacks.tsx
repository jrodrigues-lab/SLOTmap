
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertTriangle, Clipboard, Box, Snowflake } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

interface MixedStacksProps {
  slots: Slot[];
}

interface MixedStackInfo {
  streetKey: string;
  block: string;
  containers: {
    label: string;
    containerId: string;
    cargoType: 'reefer' | 'dry';
  }[];
}

export default function MixedStacks({ slots }: MixedStacksProps) {
  const { toast } = useToast();

  const { mixedStacks, totalCount } = useMemo(() => {
    const occupiedSlots = slots.filter(s => s.containerId && s.cargoType);

    const stacks = new Map<string, Slot[]>();
    occupiedSlots.forEach(slot => {
      const stackKey = `${slot.block}-${slot.module}-${slot.street}`;
      if (!stacks.has(stackKey)) {
        stacks.set(stackKey, []);
      }
      stacks.get(stackKey)!.push(slot);
    });

    const atRisk: MixedStackInfo[] = [];

    stacks.forEach((stack, stackKey) => {
      if (stack.length < 2) return;

      const hasReefer = stack.some(s => s.cargoType === 'reefer');
      const hasDry = stack.some(s => s.cargoType === 'dry');

      if (hasReefer && hasDry) {
        atRisk.push({
          streetKey: stackKey,
          block: stack[0].block,
          containers: stack
            .sort((a,b) => a.label.localeCompare(b.label))
            .map(s => ({
              label: s.label,
              containerId: s.containerId!,
              cargoType: s.cargoType!,
            })),
        });
      }
    });
    
    return {
      mixedStacks: atRisk.sort((a, b) => a.streetKey.localeCompare(b.streetKey)),
      totalCount: atRisk.length
    };
  }, [slots]);

  const copyToClipboard = () => {
    if (totalCount === 0) {
      toast({ variant: 'destructive', title: 'Nada para copiar' });
      return;
    }
    
    const tableContent = mixedStacks.map(stack => 
        stack.containers.map(c => 
            `${stack.block}\t${c.label}\t${c.containerId}\t${c.cargoType.toUpperCase()}`
        ).join('\n')
    ).join('\n');
    
    const header = "Bloco\tPosição\tContêiner\tTipo\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${totalCount} pilhas com ${mixedStacks.flatMap(s => s.containers).length} contêineres copiados.`,
      });
    }, (err) => {
      toast({
        variant: 'destructive',
        title: 'Falha ao copiar',
        description: 'Não foi possível copiar os dados.',
      });
    });
  };

  const hasData = useMemo(() => slots.some(s => !s.available), [slots]);

  return (
    <Card className="shadow-lg flex-1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="text-destructive" />
          Pilhas Mistas (RH/Dry)
        </CardTitle>
        <CardDescription>
          Pilhas verticais que contêm contêineres Reefer e Dry juntos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasData && totalCount > 0 ? (
          <ScrollArea className="h-[240px] border rounded-md">
            <Accordion type="multiple" className="w-full px-2">
              {mixedStacks.map((stack) => (
                <AccordionItem value={stack.streetKey} key={stack.streetKey}>
                  <AccordionTrigger className="text-sm font-medium hover:no-underline py-2">
                    <div className="flex justify-between items-center w-full">
                      <span className="font-mono text-sm font-bold">{stack.streetKey}</span>
                      <span className="font-mono bg-destructive/10 text-destructive rounded-md px-2 py-0.5 text-xs">
                        {stack.containers.length}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-1 pb-2 pl-0 pr-1 text-xs">
                     <Table>
                       <TableHeader>
                         <TableRow>
                           <TableHead className="h-6 w-[80px] py-1">Posição</TableHead>
                           <TableHead className="h-6 py-1">Contêiner</TableHead>
                           <TableHead className="h-6 w-[50px] py-1">Tipo</TableHead>
                         </TableRow>
                       </TableHeader>
                       <TableBody>
                         {stack.containers.map(c => (
                           <TableRow key={c.label}>
                             <TableCell className="font-mono text-xs py-0.5">{c.label}</TableCell>
                             <TableCell className="text-xs py-0.5">{c.containerId}</TableCell>
                             <TableCell className="text-xs py-0.5">
                               {c.cargoType === 'reefer' ? 
                                 <Snowflake className="h-3 w-3 text-blue-500" /> : 
                                 <Box className="h-3 w-3 text-green-600" />}
                             </TableCell>
                           </TableRow>
                         ))}
                       </TableBody>
                     </Table>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </ScrollArea>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            {hasData ? "Nenhuma pilha mista encontrada." : "Aguardando dados de ocupação."}
          </div>
        )}
      </CardContent>
       {totalCount > 0 && (
        <CardFooter>
          <Button className="w-full" variant="outline" onClick={copyToClipboard}>
            <Clipboard className="mr-2 h-4 w-4" />
            Copiar Lista ({totalCount})
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

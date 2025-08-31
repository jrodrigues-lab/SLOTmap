
"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lightbulb, Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import { generateYardInsights } from '@/ai/flows/yard-insights-flow';
import { useToast } from '@/hooks/use-toast';

interface YardInsightsProps {
  slots: Slot[];
}

const HEIGHT_ORDER_DESC = ['E', 'D', 'C', 'B', 'A', 'F'];

export default function YardInsights({ slots }: YardInsightsProps) {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const isDataAvailable = useMemo(() => {
    return slots.some(s => !s.available);
  }, [slots]);


  const prepareInsightData = () => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    const totalCapacity = operationalSlots.length;
    const occupied = operationalSlots.filter(s => !s.available && !s.isBlocked).length;
    const available = operationalSlots.filter(s => s.available && !s.isBlocked).length;
    const blocked = operationalSlots.filter(s => s.isBlocked).length;
    const occupationPercentage = totalCapacity > 0 ? (occupied / totalCapacity) * 100 : 0;

    const blockStatsMap = operationalSlots.reduce((acc, slot) => {
      const blockKey = slot.block;
      if (!acc[blockKey]) {
        acc[blockKey] = { total: 0, occupied: 0 };
      }
      acc[blockKey].total++;
      if (!slot.available && !slot.isBlocked) {
        acc[blockKey].occupied++;
      }
      return acc;
    }, {} as { [key: string]: { total: number; occupied: number } });

    const blockStats = Object.entries(blockStatsMap).map(([block, stats]) => ({
      block,
      total: stats.total,
      occupied: stats.occupied,
      occupationPercentage: stats.total > 0 ? parseFloat(((stats.occupied / stats.total) * 100).toFixed(1)) : 0,
    }));
    
    const data: { [shipName: string]: { dryRemovals: number, reeferRemovals: number } } = {};
     const stacks = new Map<string, Slot[]>();
    slots.forEach(slot => {
      if (!slot.containerId) return;
      const stackKey = slot.label.slice(0, -1);
      if (!stacks.has(stackKey)) {
        stacks.set(stackKey, []);
      }
      stacks.get(stackKey)!.push(slot);
    });

    stacks.forEach(stackSlots => {
      stackSlots.sort((a, b) => HEIGHT_ORDER_DESC.indexOf(a.height) - HEIGHT_ORDER_DESC.indexOf(b.height));
    });

    stacks.forEach(stack => {
      for (let i = 0; i < stack.length; i++) {
        const currentSlot = stack[i];
        if (!currentSlot.shipName) continue;

        const containersAbove = stack.slice(0, i);
        const blockingContainers = containersAbove.filter(s => s.shipName !== currentSlot.shipName);
        const removals = blockingContainers.length;

        if (removals > 0) {
          if (!data[currentSlot.shipName]) {
            data[currentSlot.shipName] = { dryRemovals: 0, reeferRemovals: 0 };
          }
          if (currentSlot.cargoType === 'reefer') {
            data[currentSlot.shipName].reeferRemovals++;
          } else {
            data[currentSlot.shipName].dryRemovals++;
          }
        }
      }
    });

    const removalStats = Object.entries(data).map(([shipName, stats]) => ({
      shipName,
      ...stats
    }));

    return {
      yardStats: { totalCapacity, occupied, available, blocked, occupationPercentage: parseFloat(occupationPercentage.toFixed(1)) },
      blockStats,
      removalStats,
    };
  };

  const handleGenerateInsights = async () => {
    setLoading(true);
    setError(null);
    setInsights(null);

    try {
      const inputData = prepareInsightData();
      if (inputData.yardStats.occupied === 0) {
         toast({
            variant: "destructive",
            title: "Sem Dados Suficientes",
            description: "A IA precisa de dados de ocupação para gerar uma análise. Carregue uma planilha primeiro.",
        });
        return;
      }

      const result = await generateYardInsights(inputData);
      if (result && result.insights) {
        setInsights(result.insights);
      } else {
        throw new Error("A resposta da IA está vazia ou em formato incorreto.");
      }
    } catch (err) {
      console.error("Error generating insights:", err);
      const message = err instanceof Error ? err.message : "Ocorreu um erro desconhecido.";
      setError(`Falha ao gerar análise: ${message}`);
      toast({
        variant: "destructive",
        title: "Erro na Análise de IA",
        description: "Não foi possível conectar ao serviço de IA. Tente novamente mais tarde.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="text-primary" />
          Análise com IA
        </CardTitle>
        <CardDescription>
          Use o Gemini para obter insights sobre o estado atual do pátio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="flex flex-col items-center justify-center p-6 text-center text-muted-foreground space-y-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Analisando dados do pátio...</p>
            <p className="text-xs">Isso pode levar alguns segundos.</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center p-4 text-center text-destructive bg-destructive/10 rounded-md space-y-2">
            <AlertTriangle className="h-8 w-8" />
            <p className="text-sm font-semibold">Erro na Análise</p>
            <p className="text-xs">{error}</p>
          </div>
        )}

        {insights && !loading && (
          <div className="space-y-3">
            <ul className="space-y-2 list-inside">
              {insights.map((insight, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-foreground">
                  <Lightbulb className="h-4 w-4 mt-1 shrink-0 text-amber-500" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!isDataAvailable && !loading && !error && (
            <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
                Nenhum dado de ocupação para analisar. Carregue uma planilha para começar.
            </div>
        )}

      </CardContent>
      {isDataAvailable && (
        <CardFooter>
            <Button onClick={handleGenerateInsights} disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  {insights ? 'Gerar Nova Análise' : 'Gerar Análise com IA'}
                </>
              )}
            </Button>
        </CardFooter>
       )}
    </Card>
  );
}

    
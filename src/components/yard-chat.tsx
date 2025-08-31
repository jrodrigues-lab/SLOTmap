
"use client";

import { useState, useMemo, useRef, useEffect } from 'react';
import type { ChatMessage, Slot, YardData } from '@/types';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Lightbulb, Loader2, Sparkles, User, Send } from 'lucide-react';
import { continueChat } from '@/ai/flows/chat-flow';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface YardChatProps {
  slots: Slot[];
}

const HEIGHT_ORDER_DESC = ['E', 'D', 'C', 'B', 'A'];

export default function YardChat({ slots }: YardChatProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  
  const isChatActive = useMemo(() => messages.length > 0, [messages]);

  const isDataAvailable = useMemo(() => {
    return slots.some(s => !s.available);
  }, [slots]);

  useEffect(() => {
     if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth'
        });
    }
  }, [messages])

  const prepareYardData = (): YardData => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    const totalCapacity = operationalSlots.length;
    const occupied = operationalSlots.filter(s => !s.available && !s.isBlocked).length;
    const available = operationalSlots.filter(s => s.available && !s.isBlocked).length;
    const blocked = operationalSlots.filter(s => s.isBlocked).length;
    const occupationPercentage = totalCapacity > 0 ? (occupied / totalCapacity) * 100 : 0;
    
    const occupiedSlotsList = slots
      .filter(s => !s.available && s.containerId)
      .map(s => ({
        containerId: s.containerId,
        label: s.label,
        block: s.block,
        height: s.height,
        cargoType: s.cargoType,
        shipName: s.shipName,
      }));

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
    const allShipNames = new Set(slots.filter(s => s.shipName && s.containerId).map(s => s.shipName!));
    
    allShipNames.forEach(shipName => {
        data[shipName] = { dryRemovals: 0, reeferRemovals: 0 };
    });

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
        if (!currentSlot.shipName || !data[currentSlot.shipName]) continue;

        const containersAbove = stack.slice(0, i);
        const blockingContainers = containersAbove.filter(s => s.shipName !== currentSlot.shipName);
        const removals = blockingContainers.length;

        if (removals > 0) {
          const shipName = currentSlot.shipName;
          if (currentSlot.cargoType === 'reefer') {
            data[shipName].reeferRemovals++;
          } else {
            data[shipName].dryRemovals++;
          }
        }
      }
    });

    const removalStats = Object.entries(data).map(([shipName, stats]) => ({
      shipName,
      ...stats
    }));

    const poweredBlocksOnE = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];

    return {
      yardStats: { totalCapacity, occupied, available, blocked, occupationPercentage: parseFloat(occupationPercentage.toFixed(1)) },
      blockStats,
      removalStats,
      occupiedSlotsList,
      poweredBlocksOnE,
    };
  };

  const handleSendMessage = async (message: string) => {
    if (!message.trim() && messages.length > 0) return;

    setLoading(true);
    setError(null);
    
    const yardData = prepareYardData();
    if (yardData.yardStats.occupied === 0) {
        toast({
            variant: "destructive",
            title: "Sem Dados Suficientes",
            description: "A IA precisa de dados de ocupação para gerar uma análise. Carregue uma planilha primeiro.",
        });
        setLoading(false);
        return;
    }

    const userMessage: ChatMessage = { role: 'user', content: message };
    
    // Add user message to history, but only if it's not the initial analysis call
    const currentHistory = message ? [...messages, userMessage] : [...messages];
    setMessages(currentHistory);
    setCurrentMessage('');

    try {
      const result = await continueChat({
        yardData: yardData,
        history: currentHistory,
      });

      if (result && result.answer) {
        setMessages(prev => [...prev, { role: 'model', content: result.answer }]);
      } else {
        throw new Error("A resposta da IA está vazia ou em formato incorreto.");
      }
    } catch (err) {
      console.error("Error during chat:", err);
      const errorMessage = err instanceof Error ? err.message : "Ocorreu um erro desconhecido.";
      setError(`Falha ao comunicar com a IA: ${errorMessage}`);
      setMessages(prev => [...prev, { role: 'model', content: "Desculpe, não consegui processar sua solicitação. Por favor, tente novamente."}]);
    } finally {
      setLoading(false);
    }
  };

  const handleInitialAnalysis = () => {
    const initialPrompt = "Faça uma breve análise inicial dos dados do pátio que estou lhe fornecendo. Aponte 2 ou 3 insights principais em formato de lista.";
    const firstMessage: ChatMessage = { role: 'model', content: "Olá! Sou o SlotBot, seu assistente de logística. Analisando os dados do pátio para você..." };
    
    // Set an introductory message immediately
    setMessages([firstMessage]);

    // Then call the AI
    handleSendMessage(initialPrompt);
  }

  return (
    <Card className="shadow-lg flex flex-col h-[500px]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="text-primary" />
          Chat com IA
        </CardTitle>
        <CardDescription>
          Converse com o Gemini para obter insights sobre o pátio.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col gap-4 overflow-hidden">
        <ScrollArea className="flex-grow pr-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {!isDataAvailable && (
                 <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg h-full flex flex-col justify-center items-center">
                    <Lightbulb className="h-8 w-8 mb-2" />
                    <p>Nenhum dado de ocupação para analisar. Carregue uma planilha para começar a conversar.</p>
                </div>
            )}
            
            {isDataAvailable && !isChatActive && (
                 <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg h-full flex flex-col justify-center items-center">
                    <Lightbulb className="h-8 w-8 mb-2" />
                    <p>Clique no botão abaixo para iniciar a análise do pátio com a IA.</p>
                </div>
            )}

            {messages.map((msg, index) => (
              <div key={index} className={cn("flex items-start gap-3", msg.role === 'user' && "justify-end")}>
                 {msg.role === 'model' && (
                    <div className="bg-primary/20 p-2 rounded-full">
                        <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                )}
                 <div className={cn(
                    "p-3 rounded-lg max-w-[85%]",
                    msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                 )}>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                 </div>
                 {msg.role === 'user' && (
                     <div className="bg-muted p-2 rounded-full">
                        <User className="h-4 w-4 text-foreground" />
                    </div>
                 )}
              </div>
            ))}
            
            {loading && messages.length > 0 && (
                <div className="flex items-start gap-3">
                     <div className="bg-primary/20 p-2 rounded-full">
                        <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div className="p-3 rounded-lg bg-muted flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Pensando...</p>
                    </div>
                </div>
            )}

          </div>
        </ScrollArea>
      </CardContent>
      <CardFooter className="pt-4 border-t">
        {!isChatActive ? (
             <Button onClick={handleInitialAnalysis} disabled={loading || !isDataAvailable} className="w-full">
                {loading ? <Loader2 className="animate-spin" /> : <><Sparkles className="mr-2 h-4 w-4" /> Iniciar Análise</>}
            </Button>
        ) : (
            <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(currentMessage);}} className="flex w-full items-center gap-2">
                <Textarea
                    placeholder="Digite sua pergunta..."
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage(currentMessage);
                        }
                    }}
                    rows={1}
                    className="flex-grow resize-none"
                    disabled={loading || !isDataAvailable}
                />
                <Button type="submit" size="icon" disabled={loading || !currentMessage.trim()}>
                    {loading ? <Loader2 className="animate-spin" /> : <Send />}
                </Button>
            </form>
        )}
      </CardFooter>
    </Card>
  );
}

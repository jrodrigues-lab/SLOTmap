"use client";

import { useState } from "react";
import { suggestSlotAvailability } from "@/ai/flows/suggest-slot-availability";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, Zap, Lightbulb } from "lucide-react";
import type { Slot } from "@/types";
import { useToast } from "@/hooks/use-toast";
import type { SuggestSlotAvailabilityOutput } from "@/ai/flows/suggest-slot-availability";

interface SuggestionToolProps {
  slots: Slot[];
  onApplySuggestion: (suggestedLabels: string[]) => void;
}

const historicalUsageData = "Monday 9AM-12PM: Slots A1-A5, B1-B5 are heavily used. Friday 2PM-5PM: Slots E1-E5 are popular. Wednesdays are generally low usage across all slots. Weekends have sporadic usage, mainly in the C-line slots (C1-C5). Early mornings on weekdays are almost always free.";

export default function SuggestionTool({ slots, onApplySuggestion }: SuggestionToolProps) {
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<SuggestSlotAvailabilityOutput | null>(null);
  const { toast } = useToast();

  const getSuggestion = async () => {
    setLoading(true);
    setSuggestion(null);

    try {
      const currentAvailability = slots.filter(s => s.available).map(s => s.label).join(', ');

      const result = await suggestSlotAvailability({
        historicalUsageData,
        currentAvailability: currentAvailability || "Nenhuma",
      });

      const currentAvailableLabels = slots.filter(s => s.available).map(s => s.label).sort().join(',');
      const suggestedAvailableLabels = result.suggestedAvailability.split(',').map(s => s.trim()).sort().join(',');

      if (currentAvailableLabels === suggestedAvailableLabels) {
        toast({
          title: "Nenhuma Otimização Necessária",
          description: "A IA determinou que o arranjo atual das posições é o ideal.",
        });
      } else {
        setSuggestion(result);
        toast({
            title: "Sugestão Pronta!",
            description: "A IA tem um novo arranjo de posições para você considerar.",
          });
      }
    } catch (error) {
      console.error("AI suggestion failed:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Falha ao obter a sugestão da IA. Por favor, tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!suggestion) return;
    const suggestedLabels = suggestion.suggestedAvailability.split(',').map(s => s.trim());
    onApplySuggestion(suggestedLabels);
    setSuggestion(null);
    toast({
        title: "Sugestão Aplicada!",
        description: "A disponibilidade das posições foi atualizada.",
      });
  };

  return (
    <Card className="shadow-lg sticky top-8">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
            <Lightbulb className="text-accent" />
            Ferramenta de Sugestão IA
        </CardTitle>
        <CardDescription>Otimize a disponibilidade de posições com base em padrões históricos de uso.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {suggestion ? (
            <div className="space-y-4 p-4 bg-muted/50 rounded-lg border">
                <div>
                    <h4 className="font-semibold text-foreground">Disponibilidade Sugerida</h4>
                    <p className="text-sm text-muted-foreground break-words font-mono">{suggestion.suggestedAvailability}</p>
                </div>
                <div>
                    <h4 className="font-semibold text-foreground">Justificativa</h4>
                    <p className="text-sm text-muted-foreground">{suggestion.reasoning}</p>
                </div>
            </div>
        ) : (
            <div className="p-4 text-center bg-muted/50 rounded-lg border">
              <p className="text-sm text-muted-foreground">
                {slots.length > 0 ? "Clique no botão abaixo para obter uma sugestão da IA para otimizar suas posições." : "Carregue uma planilha para ativar a ferramenta de sugestão."}
              </p>
            </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        {!suggestion && (
             <Button onClick={getSuggestion} disabled={loading || slots.length === 0} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                {loading ? <Loader2 className="animate-spin" /> : <Zap />}
                {loading ? "Analisando..." : "Sugerir Posições Ótimas"}
             </Button>
        )}
        {suggestion && (
          <>
            <Button onClick={handleApply} className="w-full">
              Aplicar Sugestão
            </Button>
            <Button onClick={() => setSuggestion(null)} variant="ghost" className="w-full">
              Dispensar
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}

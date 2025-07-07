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
        currentAvailability: currentAvailability || "None",
      });

      const currentAvailableLabels = slots.filter(s => s.available).map(s => s.label).sort().join(',');
      const suggestedAvailableLabels = result.suggestedAvailability.split(',').map(s => s.trim()).sort().join(',');

      if (currentAvailableLabels === suggestedAvailableLabels) {
        toast({
          title: "No Optimization Needed",
          description: "The AI has determined the current slot arrangement is optimal.",
        });
      } else {
        setSuggestion(result);
        toast({
            title: "Suggestion Ready!",
            description: "The AI has a new slot arrangement for you to consider.",
          });
      }
    } catch (error) {
      console.error("AI suggestion failed:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to get AI suggestion. Please try again.",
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
        title: "Suggestion Applied!",
        description: "The slot availability has been updated.",
      });
  };

  return (
    <Card className="shadow-lg sticky top-8">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
            <Lightbulb className="text-accent" />
            AI Suggestion Tool
        </CardTitle>
        <CardDescription>Optimize slot availability based on historical usage patterns.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {suggestion ? (
            <div className="space-y-4 p-4 bg-muted/50 rounded-lg border">
                <div>
                    <h4 className="font-semibold text-foreground">Suggested Availability</h4>
                    <p className="text-sm text-muted-foreground break-words font-mono">{suggestion.suggestedAvailability}</p>
                </div>
                <div>
                    <h4 className="font-semibold text-foreground">Reasoning</h4>
                    <p className="text-sm text-muted-foreground">{suggestion.reasoning}</p>
                </div>
            </div>
        ) : (
            <div className="p-4 text-center bg-muted/50 rounded-lg border">
              <p className="text-sm text-muted-foreground">
                Click the button below to get an AI-powered suggestion for optimizing your slots.
              </p>
            </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        {!suggestion && (
             <Button onClick={getSuggestion} disabled={loading} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                {loading ? <Loader2 className="animate-spin" /> : <Zap />}
                {loading ? "Analyzing..." : "Suggest Optimal Slots"}
             </Button>
        )}
        {suggestion && (
          <>
            <Button onClick={handleApply} className="w-full">
              Apply Suggestion
            </Button>
            <Button onClick={() => setSuggestion(null)} variant="ghost" className="w-full">
              Dismiss
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}

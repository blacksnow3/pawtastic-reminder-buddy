import { useState } from "react";
import { useAiSuggestions } from "@/hooks/useAiSuggestions";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, Sparkles, Loader2, Crown, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";

interface AiSuggestionsCardProps {
  petName: string;
  petType: string;
  breed?: string | null;
  ageYears?: number | null;
  medications?: string[];
  healthRecords?: string[];
}

export const AiSuggestionsCard = ({
  petName,
  petType,
  breed,
  ageYears,
  medications,
  healthRecords,
}: AiSuggestionsCardProps) => {
  const { isPremium } = useSubscription();
  const { suggestion, isLoading, getSuggestion, clearSuggestion } = useAiSuggestions();
  const [selectedType, setSelectedType] = useState<"medication" | "vet_visit" | "general">("general");

  if (!isPremium) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center py-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-display font-bold">AI Suggestions</h3>
          <p className="mt-1 text-sm text-muted-foreground">Get AI-powered health tips for {petName}</p>
          <Link to="/upgrade">
            <Button className="mt-4" size="sm">
              <Crown className="mr-2 h-4 w-4" /> Upgrade to Premium
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const handleGetSuggestion = () => {
    getSuggestion({
      petName,
      petType,
      breed,
      ageYears,
      medications,
      healthRecords,
      suggestionType: selectedType,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display flex items-center gap-2 text-lg">
          <Brain className="h-5 w-5 text-primary" /> AI Health Advisor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(["general", "medication", "vet_visit"] as const).map((type) => (
            <Button
              key={type}
              variant={selectedType === type ? "default" : "outline"}
              size="sm"
              onClick={() => { setSelectedType(type); clearSuggestion(); }}
            >
              {type === "general" ? "General Health" : type === "medication" ? "Medication Review" : "Vet Visit Prep"}
            </Button>
          ))}
        </div>

        <Button onClick={handleGetSuggestion} disabled={isLoading} className="w-full">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" /> Get AI Recommendation
            </>
          )}
        </Button>

        {suggestion && (
          <div className="rounded-lg bg-muted p-4 text-sm leading-relaxed prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown>{suggestion}</ReactMarkdown>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

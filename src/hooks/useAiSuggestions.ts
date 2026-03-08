import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface SuggestionParams {
  petName: string;
  petType: string;
  breed?: string | null;
  ageYears?: number | null;
  medications?: string[];
  healthRecords?: string[];
  suggestionType: "medication" | "vet_visit" | "general";
}

export function useAiSuggestions() {
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const getSuggestion = async (params: SuggestionParams) => {
    setIsLoading(true);
    setSuggestion(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-pet-suggestions", {
        body: params,
      });

      if (error) throw error;
      if (data?.error) {
        if (data.error.includes("Premium")) {
          toast.error("This feature requires a Premium subscription");
        } else {
          toast.error(data.error);
        }
        return;
      }

      setSuggestion(data.suggestion);
    } catch (e: any) {
      toast.error(e.message || "Failed to get AI suggestions");
    } finally {
      setIsLoading(false);
    }
  };

  return { suggestion, isLoading, getSuggestion, clearSuggestion: () => setSuggestion(null) };
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface HealthRecord {
  id: string;
  pet_id: string;
  user_id: string;
  record_type: string;
  title: string;
  description: string | null;
  record_date: string;
  document_url: string | null;
  created_at: string;
  updated_at: string;
}

export function useHealthRecords(petId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["health_records", user?.id, petId],
    queryFn: async () => {
      let q = supabase.from("health_records").select("*").order("record_date", { ascending: false });
      if (petId) q = q.eq("pet_id", petId);
      const { data, error } = await q;
      if (error) throw error;
      return data as HealthRecord[];
    },
    enabled: !!user,
  });
}

export function useCreateHealthRecord() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (record: Omit<HealthRecord, "id" | "user_id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("health_records")
        .insert({ ...record, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["health_records"] });
      toast.success("Record added!");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useDeleteHealthRecord() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("health_records").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["health_records"] });
      toast.success("Record removed");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

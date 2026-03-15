import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Medication {
  id: string;
  pet_id: string;
  user_id: string;
  name: string;
  dosage: string | null;
  frequency: string;
  start_date: string;
  end_date: string | null;
  instructions: string | null;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicationLog {
  id: string;
  medication_id: string;
  user_id: string;
  scheduled_at: string;
  taken_at: string | null;
  status: string;
  notes: string | null;
  created_at: string;
}

export function useMedications(petId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["medications", user?.id, petId],
    queryFn: async () => {
      let q = supabase.from("medications").select("*").order("created_at", { ascending: false });
      if (petId) q = q.eq("pet_id", petId);
      const { data, error } = await q;
      if (error) throw error;
      return data as Medication[];
    },
    enabled: !!user,
  });
}

export function useCreateMedication() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (med: { pet_id: string; name: string; dosage: string | null; frequency: string; start_date: string; end_date: string | null; instructions: string | null; photo_url: string | null; is_active: boolean }) => {
      const { data, error } = await supabase
        .from("medications")
        .insert({ ...med, frequency: med.frequency as any, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["medications"] });
      qc.invalidateQueries({ queryKey: ["medication_logs"] });
      toast.success("Medication added!");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useDeleteMedication() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("medications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["medications"] });
      toast.success("Medication removed");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useMedicationLogs(medicationId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["medication_logs", user?.id, medicationId],
    queryFn: async () => {
      let q = supabase.from("medication_logs").select("*").order("scheduled_at", { ascending: true }).limit(5000);
      if (medicationId) q = q.eq("medication_id", medicationId);
      const { data, error } = await q;
      if (error) throw error;
      return data as MedicationLog[];
    },
    enabled: !!user,
  });
}

export function useLogMedication() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (log: { medication_id: string; scheduled_at: string; status: string; taken_at?: string; notes?: string }) => {
      const { data, error } = await supabase
        .from("medication_logs")
        .insert({ ...log, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["medication_logs"] });
      toast.success("Dose logged!");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useUpdateMedicationLog() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; status: string; taken_at?: string }) => {
      const { error } = await supabase.from("medication_logs").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["medication_logs"] });
    },
    onError: (e: any) => toast.error(e.message),
  });
}

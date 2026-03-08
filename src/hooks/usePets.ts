import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Pet {
  id: string;
  user_id: string;
  name: string;
  pet_type: string;
  breed: string | null;
  age_years: number | null;
  age_months: number | null;
  weight_kg: number | null;
  photo_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function usePets() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["pets", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pets")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Pet[];
    },
    enabled: !!user,
  });
}

export function useCreatePet() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (pet: { name: string; pet_type: string; breed: string | null; age_years: number | null; age_months: number | null; weight_kg: number | null; photo_url: string | null; notes: string | null }) => {
      const { data, error } = await supabase
        .from("pets")
        .insert({ ...pet, pet_type: pet.pet_type as any, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Pet added!");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useUpdatePet() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Pet> & { id: string }) => {
      const { pet_type, ...rest } = updates as any;
      const payload: any = { ...rest, updated_at: new Date().toISOString() };
      if (pet_type) payload.pet_type = pet_type;
      const { data, error } = await supabase
        .from("pets")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Pet updated!");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useDeletePet() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Pet removed");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

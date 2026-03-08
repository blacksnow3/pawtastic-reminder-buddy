import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface EmergencyContact {
  id: string;
  pet_id: string;
  user_id: string;
  contact_type: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
}

export function useEmergencyContacts(petId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["emergency_contacts", user?.id, petId],
    queryFn: async () => {
      let q = supabase.from("emergency_contacts").select("*").order("created_at", { ascending: false });
      if (petId) q = q.eq("pet_id", petId);
      const { data, error } = await q;
      if (error) throw error;
      return data as EmergencyContact[];
    },
    enabled: !!user,
  });
}

export function useCreateEmergencyContact() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (contact: Omit<EmergencyContact, "id" | "user_id" | "created_at">) => {
      const { data, error } = await supabase
        .from("emergency_contacts")
        .insert({ ...contact, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["emergency_contacts"] });
      toast.success("Contact added!");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useDeleteEmergencyContact() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("emergency_contacts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["emergency_contacts"] });
      toast.success("Contact removed");
    },
    onError: (e: any) => toast.error(e.message),
  });
}

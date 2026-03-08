import { useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const CHECK_INTERVAL_MS = 60_000;

export function useNotificationReminder() {
  const { user } = useAuth();
  const lastNotifiedRef = useRef<Set<string>>(new Set());

  const checkPendingMeds = useCallback(async () => {
    if (!user) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const now = new Date();
    const windowStart = new Date(now.getTime() - 5 * 60_000);

    const { data: logs } = await supabase
      .from("medication_logs")
      .select("id, medication_id, scheduled_at")
      .eq("status", "pending")
      .gte("scheduled_at", windowStart.toISOString())
      .lte("scheduled_at", now.toISOString());

    if (!logs) return;

    // Get medication details for the logs
    const medIds = [...new Set(logs.map((l) => l.medication_id))];
    if (medIds.length === 0) return;

    const { data: meds } = await supabase
      .from("medications")
      .select("id, name, dosage, pet_id")
      .in("id", medIds);

    const petIds = [...new Set((meds || []).map((m) => m.pet_id))];
    const { data: pets } = await supabase
      .from("pets")
      .select("id, name")
      .in("id", petIds);

    const medMap = new Map((meds || []).map((m) => [m.id, m]));
    const petMap = new Map((pets || []).map((p) => [p.id, p]));

    for (const log of logs) {
      if (lastNotifiedRef.current.has(log.id)) continue;
      lastNotifiedRef.current.add(log.id);

      const med = medMap.get(log.medication_id);
      const pet = med ? petMap.get(med.pet_id) : null;
      const petName = pet?.name || "your pet";
      const medName = med?.name || "medication";

      new Notification("💊 Medication Reminder", {
        body: `Time to give ${petName} their ${medName}${med?.dosage ? ` (${med.dosage})` : ""}`,
        icon: "/favicon.ico",
        tag: `med-${log.id}`,
      });
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (!("Notification" in window)) return;

    checkPendingMeds();
    const interval = setInterval(checkPendingMeds, CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [user, checkPendingMeds]);
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;

  const result = await Notification.requestPermission();
  return result === "granted";
}

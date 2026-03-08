import { useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const CHECK_INTERVAL_MS = 60_000; // check every minute

export function useNotificationReminder() {
  const { user } = useAuth();
  const lastNotifiedRef = useRef<Set<string>>(new Set());

  const checkPendingMeds = useCallback(async () => {
    if (!user) return;
    if (Notification.permission !== "granted") return;

    const now = new Date();
    const windowStart = new Date(now.getTime() - 5 * 60_000); // 5 min ago

    const { data: logs } = await supabase
      .from("medication_logs")
      .select("id, medication_id, scheduled_at, medications(name, dosage, pets(name))")
      .eq("status", "pending")
      .gte("scheduled_at", windowStart.toISOString())
      .lte("scheduled_at", now.toISOString());

    if (!logs) return;

    for (const log of logs) {
      if (lastNotifiedRef.current.has(log.id)) continue;
      lastNotifiedRef.current.add(log.id);

      const med = (log as any).medications;
      const petName = med?.pets?.name || "your pet";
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

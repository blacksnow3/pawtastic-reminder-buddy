import { useState, useEffect, useRef } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMedications, useMedicationLogs, useUpdateMedicationLog } from "@/hooks/useMedications";
import { usePets } from "@/hooks/usePets";
import { format, isSameDay, parseISO, isBefore, startOfDay } from "date-fns";
import { CalendarDays, Pill, Check, X, Clock } from "lucide-react";
import type { DayContentProps } from "react-day-picker";

const CalendarView = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const { data: medications = [] } = useMedications();
  const { data: logs = [] } = useMedicationLogs();
  const { data: pets = [] } = usePets();
  const updateLog = useUpdateMedicationLog();
  const autoMissedRef = useRef<Set<string>>(new Set());

  // Auto-miss past pending logs
  useEffect(() => {
    const today = startOfDay(new Date());
    const overdueLogs = logs.filter(
      (l) => l.status === "pending" && isBefore(parseISO(l.scheduled_at), today) && !autoMissedRef.current.has(l.id)
    );
    overdueLogs.forEach((log) => {
      autoMissedRef.current.add(log.id);
      updateLog.mutate({ id: log.id, status: "missed" });
    });
  }, [logs]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedLogs = selectedDate
    ? logs.filter((l) => isSameDay(parseISO(l.scheduled_at), selectedDate))
    : [];

  const handleMarkTaken = (logId: string) => {
    updateLog.mutate({ id: logId, status: "taken", taken_at: new Date().toISOString() });
  };

  const handleMarkMissed = (logId: string) => {
    updateLog.mutate({ id: logId, status: "missed" });
  };

  const datesWithLogs = logs.reduce<Record<string, { taken: number; pending: number; missed: number }>>((acc, log) => {
    const key = format(parseISO(log.scheduled_at), "yyyy-MM-dd");
    if (!acc[key]) acc[key] = { taken: 0, pending: 0, missed: 0 };
    if (log.status === "taken") acc[key].taken++;
    else if (log.status === "missed") acc[key].missed++;
    else acc[key].pending++;
    return acc;
  }, {});

  const renderDayContent = (props: DayContentProps) => {
    const dateKey = format(props.date, "yyyy-MM-dd");
    const info = datesWithLogs[dateKey];
    return (
      <div className="relative flex flex-col items-center">
        <span>{props.date.getDate()}</span>
        {info && (
          <div className="flex gap-0.5 absolute -bottom-1">
            {info.taken > 0 && <span className="h-1.5 w-1.5 rounded-full bg-green-500" />}
            {info.pending > 0 && <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />}
            {info.missed > 0 && <span className="h-1.5 w-1.5 rounded-full bg-destructive" />}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Calendar</h1>
        <p className="text-muted-foreground mt-1">View and manage your medication schedule</p>
      </div>

      <div className="flex gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-green-500" /> Given</div>
        <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-yellow-500" /> Pending</div>
        <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-destructive" /> Missed</div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card>
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md"
              components={{ DayContent: renderDayContent }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "Select a date"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedLogs.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <Pill className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>No medications scheduled for this day</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedLogs.map((log) => {
                  const med = medications.find((m) => m.id === log.medication_id);
                  const pet = pets.find((p) => p.id === med?.pet_id);
                  const isPending = log.status === "pending";
                  const givenTime = log.status === "taken" && log.taken_at
                    ? format(parseISO(log.taken_at), "h:mm a")
                    : null;

                  return (
                    <div key={log.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{med?.name || "Unknown"}</p>
                        <p className="text-sm text-muted-foreground">
                          {pet?.name} • Scheduled {format(parseISO(log.scheduled_at), "h:mm a")}
                          {med?.dosage && ` • ${med.dosage}`}
                        </p>
                        {givenTime && (
                          <p className="text-xs text-primary flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" /> Given at {givenTime}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        {isPending ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 text-primary border-primary/30 hover:bg-primary/10"
                              onClick={() => handleMarkTaken(log.id)}
                              disabled={updateLog.isPending}
                            >
                              <Check className="h-4 w-4" /> Given
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                              onClick={() => handleMarkMissed(log.id)}
                              disabled={updateLog.isPending}
                            >
                              <X className="h-4 w-4" /> Missed
                            </Button>
                          </>
                        ) : (
                          <Badge variant={log.status === "taken" ? "default" : "destructive"}>
                            {log.status === "taken" ? "✓ Given" : "Missed"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CalendarView;

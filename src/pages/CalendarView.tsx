import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMedications, useMedicationLogs } from "@/hooks/useMedications";
import { usePets } from "@/hooks/usePets";
import { format, isSameDay, parseISO } from "date-fns";
import { CalendarDays, Pill } from "lucide-react";

const CalendarView = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const { data: medications = [] } = useMedications();
  const { data: logs = [] } = useMedicationLogs();
  const { data: pets = [] } = usePets();

  const selectedLogs = selectedDate
    ? logs.filter((l) => isSameDay(parseISO(l.scheduled_at), selectedDate))
    : [];

  // Days that have logs
  const datesWithLogs = logs.reduce<Record<string, { taken: number; pending: number; missed: number }>>((acc, log) => {
    const key = format(parseISO(log.scheduled_at), "yyyy-MM-dd");
    if (!acc[key]) acc[key] = { taken: 0, pending: 0, missed: 0 };
    if (log.status === "taken") acc[key].taken++;
    else if (log.status === "missed") acc[key].missed++;
    else acc[key].pending++;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Calendar</h1>
        <p className="text-muted-foreground mt-1">View your medication schedule</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card>
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md"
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
                  return (
                    <div key={log.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <p className="font-medium">{med?.name || "Unknown"}</p>
                        <p className="text-sm text-muted-foreground">
                          {pet?.name} • {format(parseISO(log.scheduled_at), "h:mm a")}
                        </p>
                      </div>
                      <Badge
                        variant={log.status === "taken" ? "default" : log.status === "missed" ? "destructive" : "secondary"}
                      >
                        {log.status === "taken" ? "Given" : log.status === "missed" ? "Missed" : "Pending"}
                      </Badge>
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

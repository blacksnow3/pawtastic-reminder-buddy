import { useState } from "react";
import { useMedications, useCreateMedication, useDeleteMedication, useMedicationLogs, useUpdateMedicationLog } from "@/hooks/useMedications";
import { usePets } from "@/hooks/usePets";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { FileUpload } from "@/components/FileUpload";
import { Pill, Plus, Trash2, Check, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { isToday, parseISO, format } from "date-fns";

const frequencies = [
  { value: "once_daily", label: "Once Daily" },
  { value: "twice_daily", label: "Twice Daily" },
  { value: "three_times_daily", label: "Three Times Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Biweekly" },
  { value: "monthly", label: "Monthly" },
  { value: "as_needed", label: "As Needed" },
];

const Medications = () => {
  const { data: medications = [], isLoading } = useMedications();
  const { data: pets = [] } = usePets();
  const { data: logs = [] } = useMedicationLogs();
  const createMed = useCreateMedication();
  const deleteMed = useDeleteMedication();
  const updateLog = useUpdateMedicationLog();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    pet_id: "",
    name: "",
    dosage: "",
    frequency: "once_daily",
    start_date: new Date().toISOString().split("T")[0],
    end_date: "",
    instructions: "",
    photo_url: "",
    is_active: true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMed.mutate(
      {
        pet_id: form.pet_id,
        name: form.name,
        dosage: form.dosage || null,
        frequency: form.frequency,
        start_date: form.start_date,
        end_date: form.end_date || null,
        instructions: form.instructions || null,
        photo_url: form.photo_url || null,
        is_active: form.is_active,
      },
      {
        onSuccess: () => {
          setOpen(false);
          setForm({ pet_id: "", name: "", dosage: "", frequency: "once_daily", start_date: new Date().toISOString().split("T")[0], end_date: "", instructions: "", photo_url: "", is_active: true });
        },
      }
    );
  };

  const getTodayLogs = (medId: string) => {
    return logs.filter(
      (l) => l.medication_id === medId && isToday(parseISO(l.scheduled_at))
    );
  };

  const handleToggleDose = (logId: string, currentStatus: string) => {
    if (currentStatus === "taken") {
      updateLog.mutate({ id: logId, status: "pending", taken_at: null });
    } else {
      // Record exact current time when marking as given
      updateLog.mutate({ id: logId, status: "taken", taken_at: new Date().toISOString() });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold md:text-3xl">Medications</h1>
          <p className="text-muted-foreground mt-1">Manage your pets' medications</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button disabled={pets.length === 0}><Plus className="mr-2 h-4 w-4" /> Add Medication</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="font-display">Add Medication</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FileUpload
                bucket="med-photos"
                label="Upload Medication Photo"
                currentUrl={form.photo_url || null}
                onUpload={(url) => setForm({ ...form, photo_url: url })}
                onRemove={() => setForm({ ...form, photo_url: "" })}
              />
              <div className="space-y-2">
                <Label>Pet *</Label>
                <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select pet" /></SelectTrigger>
                  <SelectContent>
                    {pets.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Medication Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Dosage</Label>
                  <Input value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="e.g. 10mg" />
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {frequencies.map((f) => (
                        <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Instructions</Label>
                <Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
              </div>
              <Button type="submit" className="w-full" disabled={createMed.isPending || !form.pet_id}>
                {createMed.isPending ? "Adding..." : "Add Medication"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Card key={i} className="animate-pulse"><CardContent className="h-20 p-4" /></Card>)}
        </div>
      ) : medications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Pill className="mb-4 h-12 w-12 text-muted-foreground opacity-40" />
            <p className="text-lg font-medium">No medications</p>
            <p className="text-muted-foreground mb-4">{pets.length === 0 ? "Add a pet first" : "Add a medication for your pet"}</p>
          </CardContent>
        </Card>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {medications.map((med) => {
            const pet = pets.find((p) => p.id === med.pet_id);
            const todayLogs = getTodayLogs(med.id);

            return (
              <Card key={med.id} className="group">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 shrink-0">
                        {med.photo_url ? (
                          <img src={med.photo_url} alt={med.name} className="h-10 w-10 rounded-xl object-cover" />
                        ) : (
                          <Pill className="h-5 w-5 text-accent" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{med.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {pet?.name || "Unknown pet"} • {med.dosage || "No dosage"} • {med.frequency.replace(/_/g, " ")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={med.is_active ? "default" : "secondary"}>{med.is_active ? "Active" : "Inactive"}</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                        onClick={() => deleteMed.mutate(med.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {todayLogs.length > 0 && (
                    <div className="mt-3 pt-3 border-t space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Today's Doses</p>
                      <div className="flex flex-wrap gap-3">
                        {todayLogs.map((log) => {
                          const scheduledTime = format(parseISO(log.scheduled_at), "h:mm a");
                          const isGiven = log.status === "taken";
                          const givenTime = isGiven && log.taken_at
                            ? format(parseISO(log.taken_at), "h:mm a")
                            : null;

                          return (
                            <button
                              key={log.id}
                              onClick={() => handleToggleDose(log.id, log.status)}
                              disabled={updateLog.isPending}
                              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                                isGiven
                                  ? "border-primary/30 bg-primary/10 text-primary"
                                  : "border-border hover:border-primary/30 hover:bg-primary/5"
                              }`}
                            >
                              <div className={`flex h-4 w-4 items-center justify-center rounded-sm border ${
                                isGiven ? "border-primary bg-primary" : "border-muted-foreground"
                              }`}>
                                {isGiven && <Check className="h-3 w-3 text-primary-foreground" />}
                              </div>
                              <span>{scheduledTime}</span>
                              {isGiven && givenTime ? (
                                <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                                  <Clock className="h-3 w-3" /> Given {givenTime}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">Pending</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default Medications;

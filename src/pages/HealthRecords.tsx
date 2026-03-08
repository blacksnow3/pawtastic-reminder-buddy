import { useState } from "react";
import { useHealthRecords, useCreateHealthRecord, useDeleteHealthRecord } from "@/hooks/useHealthRecords";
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
import { FileHeart, Plus, Trash2, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

const recordTypes = [
  { value: "vet_visit", label: "Vet Visit" },
  { value: "vaccination", label: "Vaccination" },
  { value: "surgery", label: "Surgery" },
  { value: "lab_result", label: "Lab Result" },
  { value: "other", label: "Other" },
];

const HealthRecords = () => {
  const { data: records = [], isLoading } = useHealthRecords();
  const { data: pets = [] } = usePets();
  const createRecord = useCreateHealthRecord();
  const deleteRecord = useDeleteHealthRecord();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    pet_id: "",
    record_type: "vet_visit",
    title: "",
    description: "",
    record_date: new Date().toISOString().split("T")[0],
    document_url: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRecord.mutate(
      {
        pet_id: form.pet_id,
        record_type: form.record_type,
        title: form.title,
        description: form.description || null,
        record_date: form.record_date,
        document_url: form.document_url || null,
      },
      {
        onSuccess: () => {
          setOpen(false);
          setForm({ pet_id: "", record_type: "vet_visit", title: "", description: "", record_date: new Date().toISOString().split("T")[0], document_url: "" });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold md:text-3xl">Health Records</h1>
          <p className="text-muted-foreground mt-1">Track vet visits, vaccinations, and more</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button disabled={pets.length === 0}><Plus className="mr-2 h-4 w-4" /> Add Record</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="font-display">Add Health Record</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={form.record_type} onValueChange={(v) => setForm({ ...form, record_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {recordTypes.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input type="date" value={form.record_date} onChange={(e) => setForm({ ...form, record_date: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Document / Image</Label>
                <FileUpload
                  bucket="health-documents"
                  accept="image/*,.pdf,.doc,.docx"
                  label="Upload Document"
                  currentUrl={form.document_url && form.document_url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? form.document_url : null}
                  onUpload={(url) => setForm({ ...form, document_url: url })}
                  onRemove={() => setForm({ ...form, document_url: "" })}
                />
                {form.document_url && !form.document_url.match(/\.(jpg|jpeg|png|gif|webp)$/i) && (
                  <p className="text-xs text-muted-foreground">Document attached ✓</p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={createRecord.isPending || !form.pet_id}>
                {createRecord.isPending ? "Adding..." : "Add Record"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Card key={i} className="animate-pulse"><CardContent className="h-20 p-4" /></Card>)}
        </div>
      ) : records.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileHeart className="mb-4 h-12 w-12 text-muted-foreground opacity-40" />
            <p className="text-lg font-medium">No health records</p>
            <p className="text-muted-foreground mb-4">{pets.length === 0 ? "Add a pet first" : "Start tracking your pet's health"}</p>
          </CardContent>
        </Card>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {records.map((rec) => {
            const pet = pets.find((p) => p.id === rec.pet_id);
            return (
              <Card key={rec.id} className="group">
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 shrink-0">
                      <FileHeart className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{rec.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {pet?.name || "Unknown pet"} • {rec.record_date}
                      </p>
                      {rec.description && <p className="mt-1 text-sm text-muted-foreground line-clamp-1">{rec.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {rec.document_url && (
                      <a href={rec.document_url} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    <Badge variant="outline" className="capitalize">{rec.record_type.replace(/_/g, " ")}</Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                      onClick={() => deleteRecord.mutate(rec.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default HealthRecords;

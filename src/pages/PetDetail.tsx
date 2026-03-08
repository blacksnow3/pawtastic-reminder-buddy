import { useParams, Link } from "react-router-dom";
import { usePets } from "@/hooks/usePets";
import { useMedications } from "@/hooks/useMedications";
import { useHealthRecords } from "@/hooks/useHealthRecords";
import { useEmergencyContacts, useCreateEmergencyContact, useDeleteEmergencyContact } from "@/hooks/useEmergencyContacts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PawPrint, Pill, FileHeart, Phone, Plus, Trash2, ArrowLeft } from "lucide-react";
import { AiSuggestionsCard } from "@/components/AiSuggestionsCard";
import { useState } from "react";

const petEmoji: Record<string, string> = {
  dog: "🐕", cat: "🐈", bird: "🐦", fish: "🐟", rabbit: "🐇", hamster: "🐹", reptile: "🦎", other: "🐾",
};

const PetDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { data: pets = [] } = usePets();
  const { data: medications = [] } = useMedications(id);
  const { data: records = [] } = useHealthRecords(id);
  const { data: contacts = [] } = useEmergencyContacts(id);
  const createContact = useCreateEmergencyContact();
  const deleteContact = useDeleteEmergencyContact();
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ contact_type: "vet", name: "", phone: "", address: "" });

  const pet = pets.find((p) => p.id === id);

  if (!pet) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-muted-foreground">Pet not found</p>
        <Link to="/pets"><Button variant="outline" className="mt-4"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Pets</Button></Link>
      </div>
    );
  }

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    createContact.mutate(
      { pet_id: pet.id, contact_type: contactForm.contact_type, name: contactForm.name, phone: contactForm.phone || null, address: contactForm.address || null, notes: null },
      { onSuccess: () => { setContactOpen(false); setContactForm({ contact_type: "vet", name: "", phone: "", address: "" }); } }
    );
  };

  return (
    <div className="space-y-6">
      <Link to="/pets" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" /> Back to Pets
      </Link>

      {/* Pet header */}
      <Card>
        <CardContent className="flex items-center gap-5 p-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 text-4xl">
            {pet.photo_url ? (
              <img src={pet.photo_url} alt={pet.name} className="h-20 w-20 rounded-2xl object-cover" />
            ) : (
              petEmoji[pet.pet_type] || "🐾"
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">{pet.name}</h1>
            <p className="text-muted-foreground capitalize">{pet.pet_type}{pet.breed ? ` • ${pet.breed}` : ""}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {pet.age_years != null && <Badge variant="secondary">{pet.age_years}y{pet.age_months ? ` ${pet.age_months}m` : ""}</Badge>}
              {pet.weight_kg != null && <Badge variant="secondary">{pet.weight_kg} kg</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Suggestions Card */}
      <AiSuggestionsCard
        petName={pet.name}
        petType={pet.pet_type}
        breed={pet.breed}
        ageYears={pet.age_years}
        medications={medications.filter(m => m.is_active).map(m => m.name)}
        healthRecords={records.slice(0, 5).map(r => `${r.title} (${r.record_date})`)}
      />

      <Tabs defaultValue="medications">
        <TabsList>
          <TabsTrigger value="medications"><Pill className="mr-1 h-4 w-4" /> Medications</TabsTrigger>
          <TabsTrigger value="records"><FileHeart className="mr-1 h-4 w-4" /> Health Records</TabsTrigger>
          <TabsTrigger value="emergency"><Phone className="mr-1 h-4 w-4" /> Emergency</TabsTrigger>
        </TabsList>

        <TabsContent value="medications" className="mt-4">
          {medications.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <Pill className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>No medications for {pet.name}</p>
                <Link to="/medications"><Button variant="outline" size="sm" className="mt-3"><Plus className="mr-1 h-4 w-4" /> Add Medication</Button></Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {medications.map((med) => (
                <Card key={med.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{med.name}</p>
                      <p className="text-sm text-muted-foreground">{med.dosage} • {med.frequency.replace(/_/g, " ")}</p>
                    </div>
                    <Badge variant={med.is_active ? "default" : "secondary"}>{med.is_active ? "Active" : "Inactive"}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="records" className="mt-4">
          {records.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <FileHeart className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>No health records</p>
                <Link to="/health-records"><Button variant="outline" size="sm" className="mt-3"><Plus className="mr-1 h-4 w-4" /> Add Record</Button></Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <Card key={rec.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{rec.title}</p>
                        <p className="text-sm text-muted-foreground">{rec.record_date} • {rec.record_type.replace(/_/g, " ")}</p>
                      </div>
                      <Badge variant="outline" className="capitalize">{rec.record_type.replace(/_/g, " ")}</Badge>
                    </div>
                    {rec.description && <p className="mt-2 text-sm text-muted-foreground">{rec.description}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="emergency" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Dialog open={contactOpen} onOpenChange={setContactOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="mr-1 h-4 w-4" /> Add Contact</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle className="font-display">Add Emergency Contact</DialogTitle></DialogHeader>
                <form onSubmit={handleAddContact} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select value={contactForm.contact_type} onValueChange={(v) => setContactForm({ ...contactForm, contact_type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vet">Veterinarian</SelectItem>
                        <SelectItem value="emergency_clinic">Emergency Clinic</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Name *</Label>
                    <Input value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Address</Label>
                    <Input value={contactForm.address} onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })} />
                  </div>
                  <Button type="submit" className="w-full" disabled={createContact.isPending}>Add Contact</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {contacts.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <Phone className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>No emergency contacts</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {contacts.map((c) => (
                <Card key={c.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{c.contact_type.replace(/_/g, " ")}{c.phone ? ` • ${c.phone}` : ""}</p>
                      {c.address && <p className="text-sm text-muted-foreground">{c.address}</p>}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteContact.mutate(c.id)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PetDetail;

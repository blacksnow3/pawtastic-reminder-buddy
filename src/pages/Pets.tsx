import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePets, useCreatePet, useDeletePet, useUpdatePet, Pet } from "@/hooks/usePets";
import { useSubscription, FREE_PET_LIMIT } from "@/hooks/useSubscription";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { FileUpload } from "@/components/FileUpload";
import { PawPrint, Plus, Trash2, Pencil, Crown } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";

const petTypes = ["dog", "cat", "bird", "fish", "rabbit", "hamster", "reptile", "other"];

const emptyForm = { name: "", pet_type: "dog", breed: "", age_years: "", age_months: "", weight_kg: "", notes: "", photo_url: "" };

const Pets = () => {
  const { data: pets = [], isLoading } = usePets();
  const { isPremium, isLoading: subLoading } = useSubscription();
  const navigate = useNavigate();
  const createPet = useCreatePet();
  const updatePet = useUpdatePet();
  const deletePet = useDeletePet();
  const [open, setOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [form, setForm] = useState(emptyForm);

  const canAddPet = isPremium || pets.length < FREE_PET_LIMIT;

  const openCreate = () => {
    if (!canAddPet) {
      toast.error(`Free plan allows up to ${FREE_PET_LIMIT} pets. Upgrade to Premium for unlimited pets!`);
      return;
    }
    setEditingPet(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (pet: Pet, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingPet(pet);
    setForm({
      name: pet.name,
      pet_type: pet.pet_type,
      breed: pet.breed || "",
      age_years: pet.age_years?.toString() || "",
      age_months: pet.age_months?.toString() || "",
      weight_kg: pet.weight_kg?.toString() || "",
      notes: pet.notes || "",
      photo_url: pet.photo_url || "",
    });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      pet_type: form.pet_type as any,
      breed: form.breed || null,
      age_years: form.age_years ? parseInt(form.age_years) : null,
      age_months: form.age_months ? parseInt(form.age_months) : null,
      weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
      photo_url: form.photo_url || null,
      notes: form.notes || null,
    };

    if (editingPet) {
      updatePet.mutate({ id: editingPet.id, ...payload }, {
        onSuccess: () => { setOpen(false); setEditingPet(null); },
      });
    } else {
      createPet.mutate(payload, {
        onSuccess: () => { setOpen(false); setForm(emptyForm); },
      });
    }
  };

  const petEmoji: Record<string, string> = {
    dog: "🐕", cat: "🐈", bird: "🐦", fish: "🐟", rabbit: "🐇", hamster: "🐹", reptile: "🦎", other: "🐾",
  };

  const isPending = createPet.isPending || updatePet.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold md:text-3xl">My Pets</h1>
          <p className="text-muted-foreground mt-1">Manage your pet profiles</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> Add Pet
              {!canAddPet && <Crown className="ml-1 h-3 w-3" />}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">{editingPet ? "Edit Pet" : "Add New Pet"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FileUpload
                bucket="pet-photos"
                label="Upload Photo"
                currentUrl={form.photo_url || null}
                onUpload={(url) => setForm({ ...form, photo_url: url })}
                onRemove={() => setForm({ ...form, photo_url: "" })}
              />
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.pet_type} onValueChange={(v) => setForm({ ...form, pet_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {petTypes.map((t) => (
                      <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Breed</Label>
                <Input value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Years</Label>
                  <Input type="number" min="0" value={form.age_years} onChange={(e) => setForm({ ...form, age_years: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Months</Label>
                  <Input type="number" min="0" max="11" value={form.age_months} onChange={(e) => setForm({ ...form, age_months: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Weight (kg)</Label>
                  <Input type="number" step="0.1" min="0" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? "Saving..." : editingPet ? "Save Changes" : "Add Pet"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse"><CardContent className="h-40 p-6" /></Card>
          ))}
        </div>
      ) : pets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <PawPrint className="mb-4 h-12 w-12 text-muted-foreground opacity-40" />
            <p className="text-lg font-medium">No pets yet</p>
            <p className="text-muted-foreground mb-4">Add your first pet to get started</p>
            <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Add Pet</Button>
          </CardContent>
        </Card>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => (
            <Card key={pet.id} className="group relative overflow-hidden hover:shadow-md transition-shadow">
              <Link to={`/pets/${pet.id}`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-2xl shrink-0">
                      {pet.photo_url ? (
                        <img src={pet.photo_url} alt={pet.name} className="h-14 w-14 rounded-2xl object-cover" />
                      ) : (
                        petEmoji[pet.pet_type] || "🐾"
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-lg font-bold">{pet.name}</h3>
                      <p className="text-sm text-muted-foreground capitalize">
                        {pet.pet_type}{pet.breed ? ` • ${pet.breed}` : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {pet.age_years != null && (
                          <Badge variant="secondary">{pet.age_years}y{pet.age_months ? ` ${pet.age_months}m` : ""}</Badge>
                        )}
                        {pet.weight_kg != null && (
                          <Badge variant="secondary">{pet.weight_kg} kg</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Link>
              <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" onClick={(e) => openEdit(pet, e)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={(e) => { e.preventDefault(); deletePet.mutate(pet.id); }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default Pets;

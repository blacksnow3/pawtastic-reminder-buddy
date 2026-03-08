import { useState } from "react";
import { usePets, useCreatePet, useDeletePet, Pet } from "@/hooks/usePets";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PawPrint, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const petTypes = ["dog", "cat", "bird", "fish", "rabbit", "hamster", "reptile", "other"];

const Pets = () => {
  const { data: pets = [], isLoading } = usePets();
  const createPet = useCreatePet();
  const deletePet = useDeletePet();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    pet_type: "dog" as string,
    breed: "",
    age_years: "",
    age_months: "",
    weight_kg: "",
    notes: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createPet.mutate(
      {
        name: form.name,
        pet_type: form.pet_type as any,
        breed: form.breed || null,
        age_years: form.age_years ? parseInt(form.age_years) : null,
        age_months: form.age_months ? parseInt(form.age_months) : null,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
        photo_url: null,
        notes: form.notes || null,
      },
      {
        onSuccess: () => {
          setOpen(false);
          setForm({ name: "", pet_type: "dog", breed: "", age_years: "", age_months: "", weight_kg: "", notes: "" });
        },
      }
    );
  };

  const petEmoji: Record<string, string> = {
    dog: "🐕", cat: "🐈", bird: "🐦", fish: "🐟", rabbit: "🐇", hamster: "🐹", reptile: "🦎", other: "🐾",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold md:text-3xl">My Pets</h1>
          <p className="text-muted-foreground mt-1">Manage your pet profiles</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Add Pet</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">Add New Pet</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <Button type="submit" className="w-full" disabled={createPet.isPending}>
                {createPet.isPending ? "Adding..." : "Add Pet"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-40 p-6" />
            </Card>
          ))}
        </div>
      ) : pets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <PawPrint className="mb-4 h-12 w-12 text-muted-foreground opacity-40" />
            <p className="text-lg font-medium">No pets yet</p>
            <p className="text-muted-foreground mb-4">Add your first pet to get started</p>
            <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Pet</Button>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {pets.map((pet) => (
            <Card key={pet.id} className="group relative overflow-hidden hover:shadow-md transition-shadow">
              <Link to={`/pets/${pet.id}`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-2xl">
                      {pet.photo_url ? (
                        <img src={pet.photo_url} alt={pet.name} className="h-14 w-14 rounded-2xl object-cover" />
                      ) : (
                        petEmoji[pet.pet_type] || "🐾"
                      )}
                    </div>
                    <div className="flex-1">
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
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                onClick={() => deletePet.mutate(pet.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default Pets;

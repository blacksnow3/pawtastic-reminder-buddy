import { usePets } from "@/hooks/usePets";
import { useMedications, useMedicationLogs, useUpdateMedicationLog } from "@/hooks/useMedications";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  PawPrint,
  Pill,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  ChevronRight,
} from "lucide-react";
import { format, isToday, isPast, parseISO } from "date-fns";

const Dashboard = () => {
  const { data: pets = [], isLoading: petsLoading } = usePets();
  const { data: medications = [] } = useMedications();
  const { data: logs = [] } = useMedicationLogs();
  const updateLog = useUpdateMedicationLog();

  const activeMeds = medications.filter((m) => m.is_active);

  const todayLogs = logs.filter((l) => isToday(parseISO(l.scheduled_at)));
  const pendingToday = todayLogs.filter((l) => l.status === "pending");
  const completedToday = todayLogs.filter((l) => l.status === "taken");
  const missedLogs = logs.filter(
    (l) => l.status === "pending" && isPast(parseISO(l.scheduled_at)) && !isToday(parseISO(l.scheduled_at))
  );

  const handleMarkTaken = (logId: string) => {
    updateLog.mutate({
      id: logId,
      status: "taken",
      taken_at: new Date().toISOString(),
    });
  };

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };
  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your pet care schedule</p>
        <p className="hidden">Impact-Site-Verification: 4829d2ba-fd5f-41e3-9111-8e7a586bc78c</p>
      </div>

      {/* Stats */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <motion.div variants={item}>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <PawPrint className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Pets</p>
                <p className="text-2xl font-bold">{pets.length}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={item}>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
                <Pill className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Meds</p>
                <p className="text-2xl font-bold">{activeMeds.length}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={item}>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
                <CheckCircle2 className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Given Today</p>
                <p className="text-2xl font-bold">{completedToday.length}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={item}>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Missed Doses</p>
                <p className="text-2xl font-bold">{missedLogs.length}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's Schedule */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-display text-lg">Today's Schedule</CardTitle>
            <Clock className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {pendingToday.length === 0 && completedToday.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <Pill className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>No medications scheduled for today</p>
                <Link to="/medications">
                  <Button variant="outline" size="sm" className="mt-3">
                    <Plus className="mr-1 h-4 w-4" /> Add Medication
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {[...pendingToday, ...completedToday].map((log) => {
                  const med = medications.find((m) => m.id === log.medication_id);
                  const pet = pets.find((p) => p.id === med?.pet_id);
                  return (
                    <div key={log.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <p className="font-medium">{med?.name || "Unknown"}</p>
                        <p className="text-sm text-muted-foreground">
                          {pet?.name} • {med?.dosage} • {format(parseISO(log.scheduled_at), "h:mm a")}
                        </p>
                      </div>
                      {log.status === "taken" ? (
                        <Badge>Given</Badge>
                      ) : (
                        <Button size="sm" onClick={() => handleMarkTaken(log.id)} disabled={updateLog.isPending}>
                          <CheckCircle2 className="mr-1 h-4 w-4" /> Mark Given
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Pets quick access */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-display text-lg">My Pets</CardTitle>
            <Link to="/pets">
              <Button variant="ghost" size="sm">
                View All <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {pets.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <PawPrint className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>No pets yet</p>
                <Link to="/pets">
                  <Button variant="outline" size="sm" className="mt-3">
                    <Plus className="mr-1 h-4 w-4" /> Add Pet
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {pets.slice(0, 4).map((pet) => {
                  const petMeds = activeMeds.filter((m) => m.pet_id === pet.id);
                  return (
                    <Link key={pet.id} to={`/pets/${pet.id}`} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        {pet.photo_url ? (
                          <img src={pet.photo_url} alt={pet.name} className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <PawPrint className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{pet.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">{pet.pet_type}{pet.breed ? ` • ${pet.breed}` : ""}</p>
                      </div>
                      <Badge variant="outline">{petMeds.length} meds</Badge>
                    </Link>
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

export default Dashboard;

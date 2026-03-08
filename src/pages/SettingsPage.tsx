import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, User } from "lucide-react";
import { NotificationSetup } from "@/components/NotificationSetup";

const SettingsPage = () => {
  const { user, signOut } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <User className="h-5 w-5" /> Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={user?.email || ""} disabled />
          </div>
          <div className="space-y-2">
            <Label>Member Since</Label>
            <Input value={user?.created_at ? new Date(user.created_at).toLocaleDateString() : ""} disabled />
          </div>
        </CardContent>
      </Card>

      <NotificationSetup />

      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2 text-destructive">
            <Settings className="h-5 w-5" /> Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={signOut}>Sign Out</Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsPage;

import { useState, useEffect } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requestNotificationPermission } from "@/hooks/useNotificationReminder";
import { usePushSubscription } from "@/hooks/usePushSubscription";
import { toast } from "sonner";

export function NotificationSetup() {
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>("default");
  const { isSupported: pushSupported, isSubscribed, subscribe, unsubscribe } = usePushSubscription();

  useEffect(() => {
    if ("Notification" in window) {
      setBrowserPermission(Notification.permission);
    }
  }, []);

  const handleEnableBrowser = async () => {
    const granted = await requestNotificationPermission();
    setBrowserPermission(granted ? "granted" : "denied");
    if (granted) {
      toast.success("Browser notifications enabled!");
    } else {
      toast.error("Notification permission denied. Please enable in browser settings.");
    }
  };

  const handleTogglePush = async () => {
    if (isSubscribed) {
      await unsubscribe();
      toast.success("Push notifications disabled");
    } else {
      // Ensure browser notifications are enabled first
      if (browserPermission !== "granted") {
        const granted = await requestNotificationPermission();
        setBrowserPermission(granted ? "granted" : "denied");
        if (!granted) {
          toast.error("Please enable browser notifications first");
          return;
        }
      }
      const ok = await subscribe();
      if (ok) {
        toast.success("Push notifications enabled! You'll get reminders even when the app is in the background.");
      } else {
        toast.error("Could not enable push notifications");
      }
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <h3 className="font-display font-semibold flex items-center gap-2">
          <BellRing className="h-5 w-5 text-primary" />
          Notification Settings
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-sm">Browser Notifications</p>
            <p className="text-xs text-muted-foreground">Get reminders when the app is open</p>
          </div>
          {browserPermission === "granted" ? (
            <div className="flex items-center gap-2 text-sm text-success">
              <Bell className="h-4 w-4" /> Enabled
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={handleEnableBrowser}>
              Enable
            </Button>
          )}
        </div>

        {pushSupported && (
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Push Notifications</p>
              <p className="text-xs text-muted-foreground">Get reminders even when the app is closed</p>
            </div>
            <Button size="sm" variant={isSubscribed ? "secondary" : "outline"} onClick={handleTogglePush}>
              {isSubscribed ? (
                <><BellOff className="mr-1 h-4 w-4" /> Disable</>
              ) : (
                <><Bell className="mr-1 h-4 w-4" /> Enable</>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

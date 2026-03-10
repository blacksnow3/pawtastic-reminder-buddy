import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Crown, CreditCard, CalendarDays, CheckCircle2, PawPrint } from "lucide-react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";

const SubscriptionPage = () => {
  const { user } = useAuth();
  const { data: subscription, isLoading, isPremium } = useSubscription();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <PawPrint className="h-8 w-8 animate-pulse text-primary" />
      </div>
    );
  }

  const plan = subscription?.plan || "free";
  const status = subscription?.status || "active";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Subscription</h1>
        <p className="text-muted-foreground mt-1">Manage your plan and billing</p>
      </div>

      <Card className={isPremium ? "border-primary/30 bg-primary/5" : ""}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="font-display flex items-center gap-2">
              {isPremium ? <Crown className="h-5 w-5 text-primary" /> : <CreditCard className="h-5 w-5 text-muted-foreground" />}
              {isPremium ? "Premium Plan" : "Free Plan"}
            </CardTitle>
            <Badge variant={isPremium ? "default" : "secondary"}>
              {status === "active" ? "Active" : status}
            </Badge>
          </div>
          <CardDescription>
            {isPremium
              ? "You have access to all premium features"
              : "Upgrade to unlock unlimited pets, AI suggestions, and more"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="text-sm text-muted-foreground">Plan</p>
              <p className="font-medium capitalize">{plan}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-sm text-muted-foreground">Status</p>
              <p className="font-medium capitalize">{status}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-sm text-muted-foreground">Account Email</p>
              <p className="font-medium text-sm truncate">{user?.email}</p>
            </div>
            {subscription?.current_period_end && (
              <div className="rounded-lg border p-3">
                <p className="text-sm text-muted-foreground">Renews On</p>
                <p className="font-medium">
                  {format(parseISO(subscription.current_period_end), "MMM d, yyyy")}
                </p>
              </div>
            )}
          </div>

          {isPremium && (
            <div className="space-y-2 pt-2">
              <p className="text-sm font-medium">Your Premium Features</p>
              {["Unlimited pets", "AI health suggestions", "Push notifications", "Priority support"].map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  {f}
                </div>
              ))}
            </div>
          )}

          {!isPremium && (
            <Link to="/upgrade">
              <Button className="w-full">
                <Crown className="mr-2 h-4 w-4" /> Upgrade to Premium
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      {isPremium && (
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Billing Info
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Your subscription is managed through PayPal. To cancel or modify your subscription, 
              please visit your PayPal account settings.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SubscriptionPage;

import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Lock } from "lucide-react";
import { Link } from "react-router-dom";

interface PremiumGateProps {
  feature: string;
  children: React.ReactNode;
}

export const PremiumGate = ({ feature, children }: PremiumGateProps) => {
  const { isPremium, isLoading } = useSubscription();

  if (isLoading) return null;

  if (isPremium) return <>{children}</>;

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center py-8 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        <h3 className="font-display font-bold">{feature}</h3>
        <p className="mt-1 text-sm text-muted-foreground">This feature requires a Premium subscription</p>
        <Link to="/upgrade">
          <Button className="mt-4" size="sm">
            <Crown className="mr-2 h-4 w-4" /> Upgrade to Premium
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
};

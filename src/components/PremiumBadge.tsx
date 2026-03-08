import { useSubscription } from "@/hooks/useSubscription";
import { Badge } from "@/components/ui/badge";
import { Crown } from "lucide-react";
import { Link } from "react-router-dom";

export const PremiumBadge = () => {
  const { isPremium } = useSubscription();

  if (isPremium) {
    return (
      <Badge variant="default" className="gap-1">
        <Crown className="h-3 w-3" /> Premium
      </Badge>
    );
  }

  return (
    <Link to="/upgrade">
      <Badge variant="outline" className="cursor-pointer gap-1 hover:bg-primary/10 transition-colors">
        <Crown className="h-3 w-3" /> Upgrade
      </Badge>
    </Link>
  );
};

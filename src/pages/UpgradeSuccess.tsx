import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Crown, Loader2 } from "lucide-react";

const UpgradeSuccess = () => {
  const [searchParams] = useSearchParams();
  const checkoutId = searchParams.get("checkout_id");
  const [status, setStatus] = useState<"loading" | "succeeded" | "failed">("loading");
  const qc = useQueryClient();

  useEffect(() => {
    const verify = async () => {
      try {
        // Polar legacy flow (if someone comes back with checkout_id)
        if (checkoutId) {
          const { data, error } = await supabase.functions.invoke("polar-verify-checkout", {
            body: { checkoutId },
          });

          if (error) throw error;
          if (data?.status === "succeeded") {
            setStatus("succeeded");
            qc.invalidateQueries({ queryKey: ["subscription"] });
            return;
          }

          setStatus("failed");
          return;
        }

        // PayPal flow: subscription is activated during capture, so just confirm from DB.
        const { data: userData } = await supabase.auth.getUser();
        if (!userData?.user) {
          setStatus("failed");
          return;
        }

        const { data: sub, error: subError } = await supabase
          .from("user_subscriptions")
          .select("plan,status")
          .eq("user_id", userData.user.id)
          .maybeSingle();

        if (subError) throw subError;

        if (sub?.plan === "premium" && sub?.status === "active") {
          setStatus("succeeded");
          qc.invalidateQueries({ queryKey: ["subscription"] });
        } else {
          setStatus("failed");
        }
      } catch {
        setStatus("failed");
      }
    };

    verify();
  }, [checkoutId, qc]);

  return (
    <div className="flex items-center justify-center py-20">
      <Card className="mx-auto max-w-md w-full">
        <CardContent className="flex flex-col items-center py-12 text-center">
          {status === "loading" && (
            <>
              <Loader2 className="mb-4 h-12 w-12 animate-spin text-primary" />
              <h2 className="font-display text-xl font-bold">Verifying payment...</h2>
              <p className="mt-2 text-muted-foreground">Please wait while we confirm your upgrade</p>
            </>
          )}
          {status === "succeeded" && (
            <>
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-8 w-8 text-primary" />
              </div>
              <h2 className="font-display text-xl font-bold">Welcome to Premium! 🎉</h2>
              <p className="mt-2 text-muted-foreground">You now have access to unlimited pets, AI suggestions, and push notifications.</p>
              <div className="mt-6 flex gap-3">
                <Link to="/">
                  <Button>Go to Dashboard</Button>
                </Link>
                <Link to="/pets">
                  <Button variant="outline">
                    <Crown className="mr-2 h-4 w-4" /> Add More Pets
                  </Button>
                </Link>
              </div>
            </>
          )}
          {status === "failed" && (
            <>
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                <span className="text-2xl">❌</span>
              </div>
              <h2 className="font-display text-xl font-bold">Payment Not Verified</h2>
              <p className="mt-2 text-muted-foreground">We couldn't confirm your payment. Please try again or contact support.</p>
              <div className="mt-6 flex gap-3">
                <Link to="/upgrade">
                  <Button>Try Again</Button>
                </Link>
                <Link to="/">
                  <Button variant="outline">Go to Dashboard</Button>
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UpgradeSuccess;

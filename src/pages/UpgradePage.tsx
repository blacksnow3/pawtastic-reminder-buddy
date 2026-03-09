import { useState, useEffect } from "react";
import { useSubscription } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, PawPrint, Sparkles, Bell, Brain } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import PayPalCheckoutButton from "@/components/PayPalCheckoutButton";

const UpgradePage = () => {
  const { isPremium, isLoading } = useSubscription();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("polar-products");
        if (error) throw error;
        if (data?.items) {
          setProducts(data.items);
        }
      } catch (e) {
        console.error("Failed to fetch products:", e);
        toast.error("Failed to load products");
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchProducts();
  }, []);

  const handleUpgrade = async () => {
    if (!products.length) {
      toast.error("No products available");
      return;
    }

    // Use the first product (you can modify this logic as needed)
    const premiumProduct = products[0];
    
    setCheckoutLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("polar-checkout", {
        body: {
          productId: premiumProduct.id,
          successUrl: `${window.location.origin}/upgrade/success?checkout_id={CHECKOUT_ID}`,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to start checkout");
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (isLoading || loadingProducts) {
    return (
      <div className="flex items-center justify-center py-20">
        <PawPrint className="h-8 w-8 animate-pulse text-primary" />
      </div>
    );
  }

  const freeFeatures = [
    "Up to 2 pet profiles",
    "Basic medication tracking",
    "Health record storage",
    "Calendar view",
    "Emergency contacts",
  ];

  const premiumFeatures = [
    "Unlimited pet profiles",
    "AI-powered medication suggestions",
    "AI vet visit recommendations",
    "Push notifications for reminders",
    "Priority support",
    "All free features included",
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold md:text-3xl">Choose Your Plan</h1>
        <p className="text-muted-foreground mt-2">Unlock premium features for better pet care</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2"
      >
        {/* Free Plan */}
        <Card className="relative">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <PawPrint className="h-6 w-6 text-muted-foreground" />
            </div>
            <CardTitle className="font-display text-xl">Free</CardTitle>
            <p className="text-3xl font-bold">$0<span className="text-sm font-normal text-muted-foreground">/month</span></p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {freeFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  {feature}
                </li>
              ))}
            </ul>
            {!isPremium && (
              <Button variant="outline" className="mt-6 w-full" disabled>
                Current Plan
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Premium Plan */}
        <Card className="relative border-primary shadow-lg">
          {isPremium && (
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">Active</Badge>
          )}
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Crown className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="font-display text-xl">Premium</CardTitle>
            <p className="text-3xl font-bold">$4.99<span className="text-sm font-normal text-muted-foreground">/month</span></p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {premiumFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {feature}
                </li>
              ))}
            </ul>
            {isPremium ? (
              <Button variant="outline" className="mt-6 w-full" disabled>
                <Crown className="mr-2 h-4 w-4" /> You're Premium
              </Button>
            ) : (
              <Button className="mt-6 w-full" onClick={handleUpgrade} disabled={checkoutLoading}>
                {checkoutLoading ? "Redirecting..." : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" /> Upgrade to Premium
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Feature highlights */}
      <div className="mx-auto max-w-3xl">
        <h2 className="font-display mb-4 text-center text-lg font-bold">Premium Features</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex flex-col items-center p-6 text-center">
              <Brain className="mb-3 h-8 w-8 text-primary" />
              <h3 className="font-display font-bold">AI Suggestions</h3>
              <p className="mt-1 text-sm text-muted-foreground">Get personalized medication tips and vet visit recommendations</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-6 text-center">
              <Bell className="mb-3 h-8 w-8 text-primary" />
              <h3 className="font-display font-bold">Push Notifications</h3>
              <p className="mt-1 text-sm text-muted-foreground">Never miss a medication dose with real-time alerts</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-6 text-center">
              <PawPrint className="mb-3 h-8 w-8 text-primary" />
              <h3 className="font-display font-bold">Unlimited Pets</h3>
              <p className="mt-1 text-sm text-muted-foreground">Add as many pets as you need with no restrictions</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UpgradePage;

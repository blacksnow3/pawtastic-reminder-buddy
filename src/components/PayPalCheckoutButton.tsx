import { useEffect, useRef, useState } from "react";
import { loadScript } from "@paypal/paypal-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    paypal?: any;
  }
}

type PayPalCheckoutButtonProps = {
  amount?: string; // display-only; server enforces the real price
  currency?: string; // display-only; server enforces the real currency
  disabled?: boolean;
  onSuccess?: () => void;
};

const PayPalCheckoutButton = ({
  amount = "4.99",
  currency = "USD",
  disabled,
  onSuccess,
}: PayPalCheckoutButtonProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [sdkReady, setSdkReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadClientId = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-paypal-client-id");
        if (error) throw error;
        if (!data?.clientId) throw new Error("PayPal client ID not configured");
        if (!cancelled) setClientId(String(data.clientId));
      } catch (e: any) {
        console.error(e);
        toast.error(e?.message || "Failed to initialize PayPal");
      }
    };

    loadClientId();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;

    const loadSdk = async () => {
      try {
        await loadScript({
          clientId,
          currency,
          intent: "capture",
          components: "buttons",
          // Optional: reduce UI noise
          "disable-funding": "paylater,credit",
        });

        if (!cancelled) setSdkReady(true);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load PayPal");
      }
    };

    loadSdk();
    return () => {
      cancelled = true;
    };
  }, [clientId, currency]);

  useEffect(() => {
    if (!sdkReady) return;
    if (!containerRef.current) return;
    if (!window.paypal?.Buttons) return;

    containerRef.current.innerHTML = "";

    const buttons = window.paypal.Buttons({
      style: {
        layout: "vertical",
        shape: "rect",
        label: "paypal",
      },
      createOrder: async () => {
        const { data, error } = await supabase.functions.invoke("paypal-create-order", {
          body: {},
        });

        if (error) throw error;
        if (!data?.orderId) throw new Error(data?.error || "Failed to create PayPal order");
        return data.orderId;
      },
      onApprove: async (data: any) => {
        try {
          const { data: captureData, error } = await supabase.functions.invoke("paypal-capture-order", {
            body: { orderId: data.orderID },
          });

          if (error) throw error;

          if (captureData?.status === "COMPLETED") {
            toast.success("Premium activated");
            onSuccess?.();
            return;
          }

          throw new Error("Payment not completed");
        } catch (e: any) {
          console.error(e);
          toast.error(e?.message || "Failed to capture payment");
        }
      },
      onError: (err: any) => {
        console.error(err);
        toast.error("PayPal error");
      },
    });

    if (!buttons.isEligible()) return;

    buttons.render(containerRef.current);

    return () => {
      try {
        buttons.close();
      } catch {
        // ignore
      }
    };
  }, [sdkReady, onSuccess]);

  return (
    <div className={cn(disabled && "pointer-events-none opacity-60")}
      aria-label={`PayPal checkout (${currency} ${amount})`}
    >
      <div ref={containerRef} />
    </div>
  );
};

export default PayPalCheckoutButton;

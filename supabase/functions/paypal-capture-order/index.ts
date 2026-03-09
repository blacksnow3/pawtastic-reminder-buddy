import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, getPayPalAccessToken, json } from "../_shared/paypal.ts";

const PREMIUM_PRICE = "4.99";
const PREMIUM_CURRENCY = "USD";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, { status: 401 });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return json({ error: "Unauthorized" }, { status: 401 });

    const userId = user.id;

    const { orderId } = await req.json();
    if (!orderId || typeof orderId !== "string") return json({ error: "Missing orderId" }, { status: 400 });

    const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
    const secret = Deno.env.get("PAYPAL_SECRET");
    if (!clientId || !secret) throw new Error("PayPal credentials not configured");

    const { baseUrl, accessToken } = await getPayPalAccessToken(clientId, secret);

    const captureRes = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    const captureText = await captureRes.text();
    if (!captureRes.ok) {
      console.error("PayPal capture error:", captureRes.status, captureText);
      return json({ error: "Failed to capture PayPal order" }, { status: 500 });
    }

    const capture = JSON.parse(captureText);

    const pu = capture?.purchase_units?.[0];
    const capturedAmount = pu?.payments?.captures?.[0]?.amount;
    const customId = pu?.payments?.captures?.[0]?.custom_id || pu?.custom_id;

    if (customId && customId !== userId) {
      return json({ error: "Order does not belong to current user" }, { status: 403 });
    }

    if (capturedAmount?.currency_code !== PREMIUM_CURRENCY || capturedAmount?.value !== PREMIUM_PRICE) {
      // Fallback: check purchase_units level amount
      const puAmount = pu?.amount;
      if (puAmount?.currency_code !== PREMIUM_CURRENCY || puAmount?.value !== PREMIUM_PRICE) {
        console.error("PayPal amount mismatch:", capturedAmount, puAmount);
        return json({ error: "Amount mismatch" }, { status: 400 });
      }
    }

    if (capture?.status === "COMPLETED") {
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );

      const { error: upsertError } = await adminClient.from("user_subscriptions").upsert(
        {
          user_id: userId,
          plan: "premium",
          status: "active",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

      if (upsertError) {
        console.error("Subscription upsert error:", upsertError);
        return json({ error: "Failed to activate subscription" }, { status: 500 });
      }
    }

    return json({ status: capture?.status });
  } catch (e) {
    console.error("paypal-capture-order error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, { status: 500 });
  }
});

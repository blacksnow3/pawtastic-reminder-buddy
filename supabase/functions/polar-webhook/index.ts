import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const event = body.type;
    const data = body.data;

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    if (event === "subscription.active" || event === "subscription.updated") {
      const externalCustomerId = data.customer?.external_id;
      if (externalCustomerId) {
        await adminClient.from("user_subscriptions").upsert({
          user_id: externalCustomerId,
          plan: "premium",
          status: "active",
          polar_customer_id: data.customer_id,
          polar_subscription_id: data.id,
          current_period_end: data.current_period_end,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      }
    }

    if (event === "subscription.canceled" || event === "subscription.revoked") {
      const externalCustomerId = data.customer?.external_id;
      if (externalCustomerId) {
        await adminClient.from("user_subscriptions").upsert({
          user_id: externalCustomerId,
          plan: "free",
          status: "canceled",
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("webhook error:", e);
    return new Response(JSON.stringify({ error: "Webhook processing failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

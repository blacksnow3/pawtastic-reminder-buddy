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

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) return json({ error: "Unauthorized" }, { status: 401 });

    const userId = claimsData.claims.sub;

    const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
    const secret = Deno.env.get("PAYPAL_SECRET");
    if (!clientId || !secret) throw new Error("PayPal credentials not configured");

    const { baseUrl, accessToken } = await getPayPalAccessToken(clientId, secret);

    const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            description: "Premium subscription",
            custom_id: userId,
            amount: {
              currency_code: PREMIUM_CURRENCY,
              value: PREMIUM_PRICE,
            },
          },
        ],
      }),
    });

    const orderText = await orderRes.text();
    if (!orderRes.ok) {
      console.error("PayPal create-order error:", orderRes.status, orderText);
      return json({ error: "Failed to create PayPal order" }, { status: 500 });
    }

    const order = JSON.parse(orderText);
    return json({ orderId: order.id });
  } catch (e) {
    console.error("paypal-create-order error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, { status: 500 });
  }
});

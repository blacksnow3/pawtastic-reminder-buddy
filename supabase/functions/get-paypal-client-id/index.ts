import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, json } from "../_shared/paypal.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
  if (!clientId) return json({ error: "PAYPAL_CLIENT_ID not configured" }, { status: 500 });

  // Client ID is safe to expose (it's public), but we still serve it from the backend.
  return json({ clientId });
});

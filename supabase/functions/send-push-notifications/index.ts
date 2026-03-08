import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Get VAPID private key
    const { data: privateKeyData } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "vapid_private_key_jwk")
      .single();

    if (!privateKeyData) {
      return new Response(JSON.stringify({ error: "VAPID keys not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const privateKeyJwk = JSON.parse(privateKeyData.value);
    const privateKey = await crypto.subtle.importKey(
      "jwk",
      privateKeyJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );

    // Find pending medication logs that are due (within the last 5 minutes)
    const now = new Date();
    const fiveMinAgo = new Date(now.getTime() - 5 * 60_000);

    const { data: pendingLogs } = await supabase
      .from("medication_logs")
      .select("id, user_id, medication_id, scheduled_at")
      .eq("status", "pending")
      .gte("scheduled_at", fiveMinAgo.toISOString())
      .lte("scheduled_at", now.toISOString());

    if (!pendingLogs || pendingLogs.length === 0) {
      return new Response(JSON.stringify({ sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get medication details
    const medIds = [...new Set(pendingLogs.map((l) => l.medication_id))];
    const { data: meds } = await supabase
      .from("medications")
      .select("id, name, dosage, pet_id, pets(name)")
      .in("id", medIds);

    const medMap = new Map((meds || []).map((m) => [m.id, m]));

    // Group by user
    const userLogs = new Map<string, typeof pendingLogs>();
    for (const log of pendingLogs) {
      const arr = userLogs.get(log.user_id) || [];
      arr.push(log);
      userLogs.set(log.user_id, arr);
    }

    let sent = 0;

    for (const [userId, logs] of userLogs) {
      // Get push subscriptions for this user
      const { data: subs } = await supabase
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("user_id", userId);

      if (!subs || subs.length === 0) continue;

      for (const log of logs) {
        const med = medMap.get(log.medication_id) as any;
        const petName = med?.pets?.name || "your pet";
        const medName = med?.name || "medication";

        const payload = JSON.stringify({
          title: "💊 Medication Reminder",
          body: `Time to give ${petName} their ${medName}${med?.dosage ? ` (${med.dosage})` : ""}`,
          tag: `med-${log.id}`,
          url: "/medications",
        });

        for (const sub of subs) {
          try {
            await sendWebPush(sub, payload, privateKey, supabaseUrl);
            sent++;
          } catch (e) {
            console.error("Push send error:", e);
            // If subscription is expired, remove it
            if ((e as any).status === 410) {
              await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
            }
          }
        }
      }
    }

    return new Response(JSON.stringify({ sent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function sendWebPush(
  sub: { endpoint: string; p256dh: string; auth: string },
  payload: string,
  privateKey: CryptoKey,
  audience: string
) {
  // Create JWT for VAPID
  const header = { typ: "JWT", alg: "ES256" };
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    aud: new URL(sub.endpoint).origin,
    exp: now + 3600,
    sub: `mailto:noreply@petcare.app`,
  };

  const headerB64 = base64url(JSON.stringify(header));
  const claimsB64 = base64url(JSON.stringify(claims));
  const unsigned = `${headerB64}.${claimsB64}`;

  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    privateKey,
    new TextEncoder().encode(unsigned)
  );

  // Convert DER signature to raw
  const rawSig = derToRaw(new Uint8Array(signature));
  const token = `${unsigned}.${base64url(rawSig)}`;

  // Get public key for VAPID
  const publicKeyData = await crypto.subtle.exportKey("jwk", privateKey);

  const response = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
      TTL: "3600",
      Authorization: `vapid t=${token}, k=${await getPublicKeyBase64(privateKey)}`,
    },
    body: payload,
  });

  if (!response.ok) {
    const err = new Error(`Push failed: ${response.status}`);
    (err as any).status = response.status;
    throw err;
  }
}

function base64url(input: string | Uint8Array): string {
  let str: string;
  if (typeof input === "string") {
    str = btoa(input);
  } else {
    str = btoa(String.fromCharCode(...input));
  }
  return str.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function derToRaw(der: Uint8Array): Uint8Array {
  // Simple DER to raw conversion for ECDSA P-256
  const raw = new Uint8Array(64);
  if (der[0] === 0x30) {
    let offset = 2;
    const rLen = der[offset + 1];
    const rStart = offset + 2 + (rLen - 32);
    raw.set(der.slice(rStart, rStart + 32), 0);
    offset = offset + 2 + rLen;
    const sLen = der[offset + 1];
    const sStart = offset + 2 + (sLen - 32);
    raw.set(der.slice(sStart, sStart + 32), 32);
  }
  return raw;
}

async function getPublicKeyBase64(privateKey: CryptoKey): Promise<string> {
  // We need the public key - extract from JWK
  const jwk = await crypto.subtle.exportKey("jwk", privateKey);
  const pubJwk = { ...jwk, d: undefined, key_ops: ["verify"] };
  const pubKey = await crypto.subtle.importKey(
    "jwk",
    pubJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["verify"]
  );
  const raw = await crypto.subtle.exportKey("raw", pubKey);
  return base64url(new Uint8Array(raw));
}

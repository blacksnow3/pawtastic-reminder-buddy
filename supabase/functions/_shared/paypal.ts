export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

export const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    ...init,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

type TokenResult = { baseUrl: string; accessToken: string };

const fetchToken = async (baseUrl: string, clientId: string, secret: string) => {
  const basic = btoa(`${clientId}:${secret}`);

  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const text = await res.text();
  if (!res.ok) {
    return { ok: false as const, status: res.status, text };
  }

  const data = JSON.parse(text);
  return { ok: true as const, accessToken: data.access_token as string };
};

export const getPayPalAccessToken = async (clientId: string, secret: string): Promise<TokenResult> => {
  const sandbox = "https://api-m.sandbox.paypal.com";
  const live = "https://api-m.paypal.com";

  // Try sandbox first (most dev apps use sandbox), then live.
  const sandboxRes = await fetchToken(sandbox, clientId, secret);
  if (sandboxRes.ok) return { baseUrl: sandbox, accessToken: sandboxRes.accessToken };

  const liveRes = await fetchToken(live, clientId, secret);
  if (liveRes.ok) return { baseUrl: live, accessToken: liveRes.accessToken };

  console.error("PayPal token error (sandbox):", sandboxRes.status, sandboxRes.text);
  console.error("PayPal token error (live):", liveRes.status, liveRes.text);
  throw new Error("PayPal credentials are invalid for both sandbox and live environments");
};

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check premium status
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    const { data: sub } = await adminClient
      .from("user_subscriptions")
      .select("plan")
      .eq("user_id", user.id)
      .single();

    if (!sub || sub.plan !== "premium") {
      return new Response(JSON.stringify({ error: "Premium subscription required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const { petName, petType, breed, ageYears, medications, healthRecords, suggestionType } = await req.json();

    const systemPrompt = `You are a board-certified veterinary advisor AI with deep knowledge of animal health, pharmacology, and preventive care. Your responses must be:

1. **Evidence-based**: Reference real veterinary guidelines (AAHA, AVMA, WSAVA) and known medical facts
2. **Specific to the animal**: Tailor advice to the exact breed, age, species, and current medications
3. **Actionable**: Give concrete steps, dosage considerations, timing, and warning signs
4. **Safety-first**: Always flag drug interactions, contraindications, and when to see a vet urgently

Format your response with markdown: use **bold** for important points, bullet lists for recommendations, and headers for sections. Keep it concise but thorough (3-5 key points).`;

    let userPrompt = "";
    const petInfo = `${breed ? breed + " " : ""}${petType}, approximately ${ageYears || "unknown"} years old`;

    if (suggestionType === "medication") {
      userPrompt = `Pet: "${petName}" — ${petInfo}
Current medications: ${medications?.length ? medications.join(", ") : "none listed"}

Please provide:
- Specific medication management tips for this breed/species/age
- Known drug interactions or side effects to monitor for the listed medications
- Recommended supplements or preventive medications appropriate for this pet's profile
- Signs that a medication may need adjustment
- Proper storage and administration tips`;
    } else if (suggestionType === "vet_visit") {
      userPrompt = `Pet: "${petName}" — ${petInfo}
Recent health records: ${healthRecords?.length ? healthRecords.join(", ") : "none listed"}
Current medications: ${medications?.length ? medications.join(", ") : "none listed"}

Please provide:
- Specific screenings and tests recommended for this breed/age (e.g., blood panels, dental, imaging)
- Vaccination schedule updates based on current guidelines
- Questions to ask the vet about current medications and health status
- Breed-specific health risks to discuss
- Preventive care milestones coming up`;
    } else {
      userPrompt = `Pet: "${petName}" — ${petInfo}
Current medications: ${medications?.length ? medications.join(", ") : "none listed"}

Please provide:
- Breed-specific health concerns and common conditions for this age
- Nutrition and diet recommendations specific to this pet's profile
- Exercise and mental stimulation guidelines
- Dental care and grooming best practices
- Seasonal health considerations and parasite prevention`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI error:", response.status, text);
      throw new Error("AI request failed");
    }

    const result = await response.json();
    const suggestion = result.choices?.[0]?.message?.content || "No suggestions available.";

    return new Response(JSON.stringify({ suggestion }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai suggestion error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

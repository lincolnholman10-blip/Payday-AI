// Payday AI server-side chat endpoint.
// Set secrets in Supabase: OPENAI_API_KEY and (optionally) OPENAI_MODEL.
// Deploy: supabase functions deploy payday-chat
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Please sign in first." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Your session is invalid. Please sign in again." }, 401);

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) return json({ error: "The AI service is not configured yet. Add OPENAI_API_KEY to Supabase Edge Function secrets." }, 503);

    const body = await req.json();
    const incoming = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
    const messages = incoming
      .filter((m: any) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 6000) }));
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return json({ error: "Send a message to get started." }, 400);
    }

    const systemPrompt = `You are Payday AI, a friendly, clever, upbeat assistant. Be helpful, clear, respectful, and encouraging. Answer questions accurately, explain schoolwork step by step so students can learn, and adapt explanations to the user's level. Do not simply encourage cheating on tests; help the student understand the material. If you are uncertain, say so. Never claim to remember information outside the conversation history provided to you. Keep answers age-appropriate. Use concise formatting unless more detail is useful.`;

    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: 0.7,
        max_tokens: 900,
      }),
    });
    const result = await aiResponse.json();
    if (!aiResponse.ok) {
      console.error("AI provider error:", result);
      return json({ error: "The AI provider could not complete that request. Check the server configuration and API billing." }, 502);
    }
    const reply = result.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return json({ error: "The AI returned an empty response. Please try again." }, 502);
    return json({ reply });
  } catch (error) {
    console.error(error);
    return json({ error: "Unexpected server error. Please try again." }, 500);
  }
});
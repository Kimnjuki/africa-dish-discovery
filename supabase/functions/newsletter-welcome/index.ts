import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const SITE = "https://www.ladhaquest.com";
const FROM = Deno.env.get("RESEND_FROM") || "LadhaQuest <hello@ladhaquest.com>";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Three-part welcome series (R1-5 / R-3). Step 1 fires on signup; 2–3 via cron/ops. */
const SERIES = [
  {
    step: 1,
    subject: "Welcome to LadhaQuest — your African cooking starter pack",
    html: (name?: string | null) => `
      <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#1a1a1a">
        <h1 style="font-size:22px">Karibu${name ? `, ${name}` : ""}</h1>
        <p>Thanks for joining LadhaQuest. Start with dishes that work in a diaspora kitchen tonight:</p>
        <ul>
          <li><a href="${SITE}/recipe/jollof-rice-nigeria">Nigerian jollof rice</a></li>
          <li><a href="${SITE}/recipe/egusi-soup-nigeria">Egusi soup</a></li>
          <li><a href="${SITE}/african-diaspora-recipes">Diaspora cooking hub</a></li>
        </ul>
        <p>Your free starter cookbook download is on the site after signup. Next email: how Cook Mode and substitutions work.</p>
        <p style="color:#666;font-size:12px"><a href="${SITE}/open-data">Open data</a> · <a href="${SITE}/corrections">Corrections</a></p>
      </div>`,
  },
  {
    step: 2,
    subject: "Cook Mode + pantry swaps — cook African food where you live",
    html: () => `
      <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#1a1a1a">
        <h1 style="font-size:22px">Cook with the tools built for real kitchens</h1>
        <p>Open any recipe and tap <strong>Start cooking</strong> for distraction-free steps, unit toggle, and servings scaler.</p>
        <p>Hard-to-find ingredients? Tap the swap icon next to an ingredient, or browse the <a href="${SITE}/african-ingredients">ingredients guide</a>.</p>
        <p><a href="${SITE}/challenges">Join a seasonal challenge</a> and stamp your <a href="${SITE}/passport">cooking passport</a>.</p>
      </div>`,
  },
  {
    step: 3,
    subject: "Plan a week of African meals (and cook offline)",
    html: () => `
      <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#1a1a1a">
        <h1 style="font-size:22px">From pantry to plate</h1>
        <p>Use the <a href="${SITE}/meal-planner">meal planner</a>, shopping list, and <a href="${SITE}/offline-recipes">offline packs</a> so dinner still happens on low data.</p>
        <p>Country hubs worth bookmarking: <a href="${SITE}/nigerian-recipes">Nigeria</a>, <a href="${SITE}/kenyan-recipes">Kenya</a>, <a href="${SITE}/ethiopian-recipes">Ethiopia</a>.</p>
      </div>`,
  },
] as const;

function readErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message: unknown }).message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!Deno.env.get("RESEND_API_KEY")) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured", skipped: true }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const name = body?.name ? String(body.name).trim() : null;
    const step = Math.min(3, Math.max(1, Number(body?.step) || 1));
    if (!email || !email.includes("@")) {
      return new Response(JSON.stringify({ error: "Invalid email" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const template = SERIES.find((s) => s.step === step) || SERIES[0];
    const emailResponse = await resend.emails.send({
      from: FROM,
      to: [email],
      subject: template.subject,
      html: template.html(name),
    });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (supabaseUrl && serviceKey) {
      const admin = createClient(supabaseUrl, serviceKey);
      const { data: row } = await admin
        .from("newsletter_subscribers")
        .select("id, preferences")
        .eq("email", email)
        .maybeSingle();
      if (row?.id) {
        const prefs =
          row.preferences && typeof row.preferences === "object" && !Array.isArray(row.preferences)
            ? { ...(row.preferences as Record<string, unknown>) }
            : {};
        prefs.welcome_series_step = step;
        prefs.welcome_series_sent_at = new Date().toISOString();
        await admin
          .from("newsletter_subscribers")
          .update({ preferences: prefs })
          .eq("id", row.id);
      }
    }

    return new Response(JSON.stringify({ ok: true, step, id: emailResponse.data?.id || null }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("newsletter-welcome error", error);
    return new Response(JSON.stringify({ error: readErrorMessage(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

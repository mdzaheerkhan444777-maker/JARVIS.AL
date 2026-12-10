import { createClient } from "@supabase/supabase-js";
import { interpretCommand } from "@/lib/assistant";

export const runtime = "nodejs";
export const maxDuration = 10;

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json({ error: "Send this request as application/json." }, 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return json({ error: "The request body must be a JSON object." }, 400);
  }

  const body = payload as Record<string, unknown>;
  if (typeof body.text !== "string" || body.text.trim().length === 0) {
    return json({ error: "Add a non-empty text command." }, 400);
  }

  const command = body.text.trim();
  if (command.length > 500) {
    return json({ error: "Commands must be 500 characters or fewer." }, 413);
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseServerKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  )?.trim();

  if (!supabaseUrl || !supabaseServerKey) {
    return json(
      {
        error:
          "The assistant API is not configured. Add SUPABASE_URL and a server-only Supabase service key.",
      },
      503,
    );
  }

  const interpretation = interpretCommand(command, {
    locale: typeof body.locale === "string" ? body.locale : "en-US",
    timeZone: typeof body.timeZone === "string" ? body.timeZone : "UTC",
  });

  try {
    const supabase = createClient(supabaseUrl, supabaseServerKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });

    const { data, error } = await supabase
      .from("jarvis_commands")
      .insert({ command, response: interpretation.response })
      .select("created_at")
      .single();

    if (error) {
      console.error("[assistant] Command log insert failed:", error.message);
      return json({ error: "I couldn't save that command. Please try again shortly." }, 503);
    }

    return json({
      intent: interpretation.intent,
      confidence: interpretation.confidence,
      response: interpretation.response,
      action: interpretation.action,
      timestamp: data.created_at,
    });
  } catch (error) {
    console.error(
      "[assistant] Request failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return json({ error: "The assistant is temporarily unavailable." }, 503);
  }
}

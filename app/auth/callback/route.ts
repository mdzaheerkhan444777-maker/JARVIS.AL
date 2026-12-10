import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  try {
    const supabase = await createSupabaseServerClient();
    if (code && supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL("/assistant", requestUrl.origin));
      }
    }
  } catch {
    // Return to sign-in with a generic message; never expose auth exchange details.
  }

  return NextResponse.redirect(new URL("/?auth=callback", requestUrl.origin));
}

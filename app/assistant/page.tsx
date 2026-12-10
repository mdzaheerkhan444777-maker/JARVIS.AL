import { redirect } from "next/navigation";
import AssistantConsole from "./assistant-console";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/");

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/");

  return <AssistantConsole userEmail={data.user.email ?? "Signed-in user"} />;
}

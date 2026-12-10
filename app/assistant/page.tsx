import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AssistantConsole from "./assistant-console";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Assistant",
  robots: { index: false, follow: false },
};

export default async function AssistantPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/");

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/");

  return <AssistantConsole userEmail={data.user.email ?? "Signed-in user"} />;
}

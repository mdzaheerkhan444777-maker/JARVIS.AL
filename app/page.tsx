import { redirect } from "next/navigation";
import AuthLanding from "@/components/auth-landing";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{ auth?: string | string[] }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect("/assistant");
  }

  const query = await searchParams;
  return (
    <AuthLanding
      configured={Boolean(getSupabasePublicConfig())}
      callbackError={query.auth === "callback"}
    />
  );
}

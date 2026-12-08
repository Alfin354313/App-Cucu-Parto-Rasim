import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireSignedIn() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) redirect("/login?error=" + encodeURIComponent("Profil akun belum disiapkan oleh Admin."));
  return { supabase, user, profile };
}

export async function requireAdmin() {
  const context = await requireSignedIn();
  if (context.profile.role !== "admin") redirect("/");
  return context;
}

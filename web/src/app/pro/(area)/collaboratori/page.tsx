import { getTranslations } from "next-intl/server";
import { PageHead } from "@/components/pro/PageHead";
import styles from "@/components/pro/Pro.module.css";
import { TeamList } from "@/components/pro/TeamList";
import { requireStudio } from "@/lib/pro/server";

export async function generateMetadata() {
  return { title: (await getTranslations("pro"))("team.title") };
}

export default async function TeamPage() {
  const { supabase, studio, user, owner } = await requireStudio();
  const t = await getTranslations("pro.team");
  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.rpc("studio_team", { p_studio: studio.id }),
    owner ? supabase.from("studio_invites").select("email, role").eq("studio_id", studio.id).order("created_at") : Promise.resolve({ data: [] }),
  ]);
  return (
    <main className={styles.page}>
      <PageHead title={t("title")} intro={t("intro")} back="/pro/studio" />
      <TeamList
        owner={owner}
        me={user.id}
        members={(members ?? []).map((m) => ({ id: m.user_id, name: m.name, email: m.email, role: m.role }))}
        invites={(invites ?? []).map((i) => ({ email: String(i.email), role: i.role }))}
      />
    </main>
  );
}

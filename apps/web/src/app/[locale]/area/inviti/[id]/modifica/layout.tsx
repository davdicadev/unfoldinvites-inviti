import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sectionCatalog } from "@unfold/templates";
import { WizardProvider } from "@/components/wizard/WizardContext";
import { WizardShell } from "@/components/wizard/WizardShell";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { assetBase } from "@/lib/templates";
import { loadInvitation } from "@/lib/wizard/server";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function WizardLayout({ children, params }: LayoutProps<"/[locale]/area/inviti/[id]/modifica">) {
  const { locale, id } = await params;
  if (!(await getCurrentUser())) redirect({ href: "/accedi", locale });
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  // Una bozza avvisata della cancellazione si tiene appena la coppia la apre.
  if (inv.status === "draft") {
    const supabase = await createClient();
    await supabase.rpc("keep_draft", { p_invitation: inv.id });
  }
  return (
    <WizardProvider id={inv.id} templateName={inv.template.name} product={inv.template.product} schema={inv.template.schema} catalog={sectionCatalog(inv.template.schema)}
      assetBase={assetBase(inv.template)} initialContent={inv.content} initialUpdatedAt={inv.updatedAt}>
      <WizardShell>{children}</WizardShell>
    </WizardProvider>
  );
}

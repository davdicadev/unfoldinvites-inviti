import type { Metadata } from "next";
import { ProFrame } from "@/components/pro/ProFrame";
import { ToastProvider } from "@/components/ui";
import { requireStudio } from "@/lib/pro/server";

export const metadata: Metadata = { title: { default: "Unfold Pro", template: "%s · Unfold Pro" } };

export default async function ProLayout({ children }: LayoutProps<"/pro">) {
  await requireStudio();
  return (
    <ToastProvider>
      <ProFrame>{children}</ProFrame>
    </ToastProvider>
  );
}

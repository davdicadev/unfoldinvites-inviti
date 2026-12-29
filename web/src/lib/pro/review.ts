import "server-only";
import type { InvitationContent } from "@unfold/templates";
import type { StudioBrand } from "@/lib/invitations/context";
import { createClient } from "@/lib/supabase/server";
import { REVIEW_TOKEN } from "./review-link";

export type ReviewComment = { id: string; section: string; body: string; author: string | null; status: "open" | "resolved" };
export type Review = {
  invitation: string;
  template: string;
  content: InvitationContent;
  mode: "review" | "edit";
  approvedAt: string | null;
  publishedSlug: string | null;
  brand: boolean;
  studio: Omit<StudioBrand, "id" | "email">;
  planner: string | null;
  comments: ReviewComment[];
};

/** L'invito dietro un link di approvazione; null se il link è sbagliato o scaduto. */
export async function openReview(token: string, count = false): Promise<Review | null> {
  if (!REVIEW_TOKEN.test(token)) return null;
  const { data } = await (await createClient()).rpc("review_open", { p_token: token, p_count: count });
  return data as unknown as Review | null;
}

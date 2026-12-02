
"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/adminAuth";
import { getSupabaseAdmin } from "@/lib/supabase";

export type SocialLinksState = {
  success?: boolean;
  error?: string;
};

const platforms = [
  "twitter",
  "telegram",
  "discord",
  "instagram",
  "linkedin",
  "youtube",
] as const;

export async function saveSocialLinks(
  previousState: SocialLinksState,
  formData: FormData
): Promise<SocialLinksState> {
  await assertAdmin();

  const social: Record<string, string> = {};

  for (const platform of platforms) {
    const value = String(formData.get(platform) ?? "").trim();

    if (value) {
      try {
        const url = new URL(value);

        if (
          url.protocol !== "https:" ||
          !url.hostname.includes(".")
        ) {
          return { error: `Please enter a valid HTTPS link for ${platform}.` };
        }
      } catch {
        return { error: `Please enter a valid URL for ${platform}.` };
      }
    }

    social[platform] = value;
  }

  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("site_settings")
    .upsert(
      {
        id: "main",
        social,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Social links save error:", error);
    return {
      error: "Could not save your social links. Please try again.",
    };
  }

  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/admin/social-media");

  return { success: true };
}

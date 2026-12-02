
import { assertAdmin } from "@/lib/adminAuth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { siteConfig } from "@/data/site-config";
import SocialMediaForm from "./SocialMediaForm";

export const dynamic = "force-dynamic";

export default async function SocialMediaSettingsPage() {
  await assertAdmin();

  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("site_settings")
    .select("social")
    .eq("id", "main")
    .maybeSingle();

  if (error) {
    throw new Error("Could not load social media settings.");
  }

  const savedLinks = (data?.social ?? {}) as Record<string, string>;

  const initialLinks = {
    ...siteConfig.social,
    ...savedLinks,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="text-xs font-semibold tracking-[0.25em] text-[#D9C266]">
          MANUMIT ME FOUNDATION
        </p>

        <h1 className="mt-2 text-3xl font-bold text-white">
          Social Media Settings
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Update your official social media links from one place.
        </p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-8">
        <h2 className="mb-2 text-lg font-semibold text-white">
          Official Community Links
        </h2>

        <p className="mb-7 text-sm text-gray-400">
          Enter the full HTTPS address for each platform.
        </p>

        <SocialMediaForm initialLinks={initialLinks} />
      </section>
    </div>
  );
}

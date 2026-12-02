
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { siteConfig } from "@/data/site-config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("site_settings")
      .select("social")
      .eq("id", "main")
      .maybeSingle();

    if (error) {
      throw error;
    }

    return NextResponse.json(
      {
        social: {
          ...siteConfig.social,
          ...(data?.social ?? {}),
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Social links API error:", error);

    return NextResponse.json(
      { error: "Could not load social links." },
      { status: 500 }
    );
  }
}

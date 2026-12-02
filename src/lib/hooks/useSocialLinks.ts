
"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/data/site-config";

type SocialLinks = {
  twitter: string;
  telegram: string;
  discord: string;
  instagram: string;
  linkedin: string;
  youtube: string;
};

export function useSocialLinks() {
  const [social, setSocial] = useState<SocialLinks>({
    ...siteConfig.social,
  });

  useEffect(() => {
    let active = true;

    async function loadSocialLinks() {
      try {
        const response = await fetch("/api/social-links", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Could not load social links.");
        }

        const result = await response.json();

        if (active && result.social) {
          setSocial({
            ...siteConfig.social,
            ...result.social,
          });
        }
      } catch (error) {
        console.error("Social links loading error:", error);
      }
    }

    loadSocialLinks();

    return () => {
      active = false;
    };
  }, []);

  return social;
}


import type { Metadata } from "next";
import { Accordion } from "@/components/ui/Accordion";
import { SectionReveal } from "@/components/ui/SectionReveal";
import { gettingStartedItems } from "@/data/howToGetStarted";

export const metadata: Metadata = {
  title: "How to Get Started | MANUMIT CORE (MMC)",
  description:
    "Learn how to create a crypto wallet, buy MANUMIT CORE (MMC), manage your tokens, and send or receive MMC.",
};

export default function HowToGetStartedPage() {
  // Group items by category
  const categories = Array.from(
    new Set(gettingStartedItems.map((item) => item.category || "General"))
  );

  return (
    <div className="bg-ivory min-h-screen pt-24">
      {/* Header */}
      <section className="relative py-16 lg:py-24 border-b border-ink/8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-ivory via-cream to-forest/6" />

        <div className="container-wide relative text-center">
          <SectionReveal>
            <p className="text-gold text-xs font-semibold tracking-widest uppercase mb-3">
              Your Journey Starts Here
            </p>

            <div className="section-divider" />

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-ink mb-4">
              How to Get
              <br />
              <span className="text-forest-gradient">Started</span>
            </h1>

            <p className="text-ink/65 max-w-lg mx-auto text-lg">
              New to crypto or MANUMIT CORE? Follow our simple guide
              to create your wallet, purchase MMC, and manage your tokens.
            </p>
          </SectionReveal>
        </div>
      </section>

      {/* Getting Started by Category */}
      <section className="py-20 lg:py-28">
        <div className="container-wide max-w-3xl">
          {categories.map((category, ci) => {
            const items = gettingStartedItems.filter(
              (item) => (item.category || "General") === category
            );

            return (
              <SectionReveal key={category} delay={ci * 0.05}>
                <div className="mb-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6 rounded-full bg-forest-gradient" />

                    <h2 className="font-display text-lg font-bold text-forest-dark uppercase tracking-wider">
                      {category}
                    </h2>
                  </div>

                  <Accordion items={items} />
                </div>
              </SectionReveal>
            );
          })}
        </div>
      </section>
    </div>
  );
}

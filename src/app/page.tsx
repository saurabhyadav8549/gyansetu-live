import Navbar from "@/components/Navbar";
import RequestForm from "@/components/RequestForm";
import { CheckCircle2, Sparkles, Clock, Shield, Users } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

const featureIcons = [Users, CheckCircle2, Clock, Shield];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Value Proposition & Trust */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs sm:text-sm font-semibold">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{siteConfig.demoBadge}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              {siteConfig.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              {siteConfig.heroSubtitle}
            </p>

            {/* Pocket-Friendly Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white border border-emerald-200 shadow-xs">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider">
                  {siteConfig.pricingCard.badge}
                </span>
                <span className="text-xs font-semibold text-emerald-800">
                  • Zero Registration Fee
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {siteConfig.pricingCard.headline}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {siteConfig.pricingCard.subtext}
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              {siteConfig.features.map((feat, idx) => {
                const Icon = featureIcons[idx % featureIcons.length];
                return (
                  <div
                    key={feat.title}
                    className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 text-sm">
                        {feat.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {feat.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Lead Request Form */}
          <div className="lg:col-span-5">
            <RequestForm />
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-500">
        © 2026 {siteConfig.brandName}. All rights reserved. • Online Home Tuition for Classes 6th–10th.
      </footer>
    </div>
  );
}
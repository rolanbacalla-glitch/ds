"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import {
  VisualArchivePopout,
  type PopoutPillar,
} from "@/components/portfolio/visual-archive-popout";
import { FLAGSHIP_CASE_STUDIES } from "@/data/portfolio-works";

const ARCHIVE_COLLECTIONS: Array<{
  title: string;
  category: string;
  summary: string;
  pillar: PopoutPillar;
}> = [
  {
    title: "StreamMagic",
    category: "Connected Audio · Companion App",
    summary: "Cross-platform mobile control and streaming UX for Cambridge Audio hardware.",
    pillar: "Cambridge Audio",
  },
  {
    title: "Melomania Connect",
    category: "Audio Hardware · Personas & UI",
    summary: "Personalised EQ tuning, firmware onboarding, and acoustic mode workflows.",
    pillar: "Cambridge Audio",
  },
  {
    title: "Design Systems Foundations",
    category: "Tokens · Components · WCAG 2.2 AA",
    summary: "Multi-brand OKLCH token architecture, accessible primitives, and documentation.",
    pillar: "FinTech & SaaS",
  },
];

export default function PortfolioPage() {
  const [popoutOpen, setPopoutOpen] = useState(false);
  const [initialPillar, setInitialPillar] = useState<PopoutPillar>("All");

  const openPopout = (pillar: PopoutPillar = "All") => {
    setInitialPillar(pillar);
    setPopoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--sys-surface-canvas)] text-[var(--sys-on-surface)]">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-40 h-14 border-b border-[var(--sys-outline-variant)] bg-[var(--sys-surface-canvas)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-2 rounded-md text-sm font-medium text-[var(--sys-on-surface-secondary)] transition-colors hover:text-[var(--sys-on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to Design System</span>
          </Link>

          <button
            type="button"
            onClick={() => openPopout("All")}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md bg-[var(--sys-primary)] px-3.5 text-xs font-semibold text-[var(--sys-on-primary)] transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Visual Archive (18)</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <section
          aria-labelledby="work-section-heading"
          className="space-y-4 border-b border-[var(--sys-outline-variant)] pb-10"
        >
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--sys-primary)]">
            Showcase / Case Studies
          </p>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <h1
                id="work-section-heading"
                className="text-3xl font-semibold tracking-[-0.035em] text-[var(--sys-on-surface)] sm:text-5xl text-balance"
              >
                Selected Case Studies
              </h1>
              <p className="text-base leading-relaxed text-[var(--sys-on-surface-secondary)]">
                Flagship product work across connected audio, enterprise SaaS, and design
                systems—plus an 18-work interactive visual archive.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPopout("All")}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-low)] px-5 text-sm font-semibold text-[var(--sys-on-surface)] border border-[var(--sys-outline)] transition-colors hover:bg-[var(--sys-surface-high)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)] lg:self-end"
            >
              <span>Open Visual Archive</span>
              <ArrowUpRight className="h-4 w-4 text-[var(--sys-primary)]" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Flagship Deep-Dive Links */}
        {FLAGSHIP_CASE_STUDIES.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
              Featured Deep Dives
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {FLAGSHIP_CASE_STUDIES.map((study) => (
                <Link
                  key={study.slug}
                  href={`/portfolio/${study.slug}`}
                  className="group tonal-card flex min-h-[220px] flex-col justify-between p-6 transition-colors hover:border-[var(--sys-outline)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]"
                >
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] text-[var(--sys-on-surface-tertiary)]">
                      {study.timeline} · {study.role}
                    </p>
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)] group-hover:text-[var(--sys-primary)] transition-colors">
                      {study.shortTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--sys-on-surface-secondary)]">
                      {study.outcomeHeadline}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sys-primary)]">
                    Read case study
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Interactive Visual Archive Entry Points */}
        <section className="space-y-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
            Visual Archive Collections
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ARCHIVE_COLLECTIONS.map((card) => (
              <article
                key={card.title}
                className="tonal-card flex min-h-[210px] flex-col justify-between p-6"
              >
                <div className="space-y-2">
                  <p className="text-xs text-[var(--sys-on-surface-tertiary)]">{card.category}</p>
                  <h3 className="text-xl font-semibold tracking-tight text-[var(--sys-on-surface)]">
                    {card.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--sys-on-surface-secondary)]">
                    {card.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPopout(card.pillar)}
                  className="mt-4 inline-flex min-h-[40px] w-fit items-center gap-1.5 text-xs font-semibold text-[var(--sys-primary)] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]"
                >
                  Open in Visual Archive
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </section>
      </main>

      <VisualArchivePopout
        isOpen={popoutOpen}
        onClose={() => setPopoutOpen(false)}
        initialPillar={initialPillar}
      />
    </div>
  );
}


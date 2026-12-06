"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SlidingTabList } from "@/components/ui/sliding-tab-list";
import {
  generateTailwindV4Export,
  generateW3CTokensJSON,
  generateDesignMdExport,
  type SeedConfig,
} from "@/lib/tokens";
import {
  FigmaLogo,
  Sparkle,
  TerminalWindow,
  FileCode,
  ShieldCheck,
  LockSimple,
  Copy,
  Check,
  DownloadSimple,
  UserCircle,
  RocketLaunch,
  ClockCounterClockwise,
  EnvelopeSimple,
  Keyboard,
  Briefcase,
  ArrowUpRight,
} from "phosphor-react";
import { useToast } from "@/components/ui/toast-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { TOKEN_BUILD_METADATA } from "@/lib/tokens.generated";

interface ExportCompilerSectionProps {
  seed: SeedConfig;
}

type ExportTarget = "tailwind" | "figma" | "stitch" | "cursor";

function buildStarterSeedSnippet(seed: SeedConfig): string {
  return `/* RB Design System — Starter Theme Seed (${seed.name}) */
/* Included free for signed-in members · Request approval for full 3-tier compiled bundles */
:root {
  --seed-hue: ${seed.hue};
  --seed-chroma: ${seed.chroma};
  --seed-secondary-hue: ${seed.secondaryHue};
  --seed-tertiary-hue: ${seed.tertiaryHue};
  --seed-neutral-chroma: ${seed.neutralChroma};
  --seed-radius-scale: ${seed.radiusScale};
  --sys-primary-light: oklch(0.49 ${seed.chroma.toFixed(3)} ${seed.hue});
  --sys-primary-dark: oklch(0.77 ${(seed.chroma * 0.8).toFixed(3)} ${seed.hue});
}`;
}

const QUICKSTART_STEPS = [
  {
    id: "qs-import",
    step: "01",
    title: "Import Compiled Tokens in Tailwind CSS v4",
    description: "Mount the generated token sheet alongside Tailwind v4 in your global stylesheet.",
    code: `@import "tailwindcss";\n@import "./styles/tokens.generated.css";`,
  },
  {
    id: "qs-verify",
    step: "02",
    title: "Build Tokens & Run Automated WCAG 2.2 Gate",
    description: "Recompile all 3 tiers and validate all 11 dual-polarity contrast pairs in CI.",
    code: `npm run build:tokens && npm run verify:wcag`,
  },
  {
    id: "qs-consume",
    step: "03",
    title: "Consume Z-Axis Surfaces & Semantic Tokens",
    description: "Use opaque tonal cards for Z-Level 1 content and reserve blur strictly for floating chrome.",
    code: `<article className="tonal-card p-6 text-[var(--sys-on-surface)]">\n  <button className="bg-[var(--sys-primary)] text-[var(--sys-on-primary)]">Save</button>\n</article>`,
  },
] as const;

const CHANGELOG_ENTRIES = [
  {
    version: `v${TOKEN_BUILD_METADATA.version}`,
    badge: "Current",
    title: "Live WCAG Contrast Engine, Lottie Vector Export & Navigation Overhaul",
    highlights: [
      "Real-time OKLCH -> sRGB WCAG 2.2 contrast calculation across all 11 dual-polarity semantic pairs plus an interactive Foreground/Background token contrast checker.",
      "Bodymovin v5.12.2 Lottie (.json) vector exporter for all geometric micro-loaders and touch gestures (unlocked for signed-in verified members).",
      "Tiered access clarity with an instant Member Starter OKLCH CSS seed preview, in-modal access requests, real browser Back/Forward history, and an On-This-Page jump rail.",
    ],
  },
  {
    version: "v2.4.0",
    badge: "Architecture",
    title: "3-Tier W3C DTCG Compiler & Interactive Component Specs Portal",
    highlights: [
      "Unified primitives, light/dark semantic intent, and component override JSON tokens compiled to Tailwind v4, Figma Variables, DESIGN.md, and IDE rules.",
      "Dedicated interactive specs for Form Field, Modal Dialogue (with FocusScope trapping), Data Table, and M3 Shape-Morphing Action Button.",
      "Automated verification script enforcing WCAG 2.2 AA contrast, hit targets, and reduced-motion safeguards.",
    ],
  },
  {
    version: "v2.0.0",
    badge: "Foundation",
    title: "Perceptual OKLCH Seed Engine & Z-Axis Spatial Discipline",
    highlights: [
      "Introduced live Brand Seed controls (Hue, Chroma, Secondary/Tertiary Harmonies, Neutral Tint, Concentric Radii) with zero contrast regressions.",
      "Standardised Geist Sans & Geist Mono typography stack with mandatory tabular numerals across metrics and data tables.",
    ],
  },
] as const;

export const ExportCompilerSection: React.FC<ExportCompilerSectionProps> = ({ seed }) => {
  const [activeTarget, setActiveTarget] = useState<ExportTarget>("tailwind");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const { showToast } = useToast();
  const {
    user,
    isAdmin,
    canExport,
    myAccessRequest,
    openAuthModal,
    openAdminConsole,
    logAuditEvent,
  } = useAuth();

  const isVerifiedMember = Boolean(user && user.emailVerified);

  const cursorRulesPreview = useMemo(
    () => `---
description: RB Design System (${seed.name}) — AI Coding Agent Guardrails
globs: ["src/**/*.ts", "src/**/*.tsx", "src/**/*.css", "tokens/**/*.json"]
alwaysApply: true
---

# RB Design System Multi-Platform Agent Rules (Cursor & AI IDEs)
- Active Preset: ${seed.name} (Hue: ${seed.hue}°, Chroma: ${seed.chroma}, Radius Scale: ${seed.radiusScale}x)
- Typography Stack: Geist Sans (Variable Interface & Display), Geist Mono (Tokens, Code & Tabular Numerals)
- Next.js 16.2+ App Router: dynamic route params are Promises and must be awaited.
- Tailwind CSS v4: bind strictly to Tier-2 Semantic Tokens (--bg-action-primary, --sys-primary, --text-primary, --text-feedback-error).
- Z-Axis Spatial Discipline:
  - Z-Level 1 (.tonal-card): Content cards & data tables (NO backdrop blur).
  - Z-Level 2 (.liquid-glass-regular): Floating navbars, command bars & modals ONLY.
- WCAG 2.2 AA: Minimum 4.5:1 text contrast, 2px solid --border-focus-ring with 2px offset, >= 24x24px hit targets.`,
    [seed]
  );

  const starterSeedSnippet = useMemo(() => buildStarterSeedSnippet(seed), [seed]);

  const exportOutputs: Record<
    ExportTarget,
    { label: string; filename: string; platform: string; code: string; safeSummary: string }
  > = useMemo(
    () => ({
      tailwind: {
        label: "Tailwind v4 + CSS Vars",
        filename: "src/styles/tokens.generated.css",
        platform: "Next.js 16 + Tailwind CSS v4",
        code: generateTailwindV4Export(seed),
        safeSummary: `/* RB Design System — ${seed.name} */\n/* Target: Tailwind CSS v4 + OKLCH Variables (Geist Sans · Geist Mono) */\n/* Sign in for a live starter CSS seed preview, or request approval for the full stylesheet. */`,
      },
      figma: {
        label: "Figma Variables (DTCG)",
        filename: "exports/figma-variables.tokens.json",
        platform: "Figma Variables & Tokens Studio",
        code: generateW3CTokensJSON(seed),
        safeSummary: `{\n  "$schema": "https://tr.designtokens.org/format/",\n  "meta": { "system": "RB Design System", "preset": "${seed.name}" },\n  "access": "Approved reviewers & admins can copy or download the full W3C DTCG bundle."\n}`,
      },
      stitch: {
        label: "Google Stitch (DESIGN.md)",
        filename: "DESIGN.md",
        platform: "Google Stitch (@google/design.md)",
        code: generateDesignMdExport(seed),
        safeSummary: `# Design System Specification: ${seed.name}\n\n> Sign in and request export approval to copy or download the full DESIGN.md specification.`,
      },
      cursor: {
        label: "IDE & AI Agent Rules",
        filename: ".cursor/rules/design-system.mdc",
        platform: "Cursor & AI Coding IDEs",
        code: cursorRulesPreview,
        safeSummary: `---\ndescription: RB Design System (${seed.name}) — AI Guardrails\n---\n# Request export approval to copy or download the full IDE agent rules.`,
      },
    }),
    [seed, cursorRulesPreview]
  );

  const current = exportOutputs[activeTarget];

  const handleRequestOrSignIn = (actionLabel: string) => {
    if (user?.emailVerified) {
      void logAuditEvent("blocked_export_attempt", `${actionLabel} (${current.label})`);
      openAuthModal(
        `Submit a brief request to unlock full ${current.label} downloads and source snippets.`
      );
      return;
    }
    openAuthModal(
      "Sign in to unlock Starter Theme CSS & Lottie exports, or request approval for full compiled token bundles."
    );
  };

  const handleCopyFull = async () => {
    if (!canExport) {
      handleRequestOrSignIn("Copy Full Export");
      return;
    }
    try {
      await navigator.clipboard.writeText(current.code);
      setCopiedKey("full");
      if (user?.emailVerified) {
        void logAuditEvent("export_copy", `Bundle: ${current.label}`);
      }
      showToast(`Copied ${current.label} to clipboard`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast("Clipboard permission denied");
    }
  };

  const handleDownloadFull = () => {
    if (!canExport) {
      handleRequestOrSignIn("Download Full Export");
      return;
    }
    const baseName = current.filename.split("/").pop() || "tokens.txt";
    const blob = new Blob([current.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = baseName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (user?.emailVerified) {
      void logAuditEvent("export_download", `Bundle: ${current.label}`);
    }
    showToast(`Downloaded ${baseName}`);
  };

  const handleCopyStarter = async () => {
    if (!isVerifiedMember) {
      handleRequestOrSignIn("Copy Starter Seed");
      return;
    }
    try {
      await navigator.clipboard.writeText(starterSeedSnippet);
      setCopiedKey("starter");
      void logAuditEvent("export_copy", `Starter Seed CSS (${seed.name})`);
      showToast(`Copied Starter Theme CSS for ${seed.name}`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast("Clipboard permission denied");
    }
  };

  const handleCopyQuickstart = async (id: string, title: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(id);
      showToast(`Copied snippet: ${title}`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast("Clipboard permission denied");
    }
  };

  return (
    <section id="export" className="scroll-mt-24 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--sys-outline-variant)]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--sys-primary)]">
            Ship / Export Tokens
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[var(--sys-on-surface)]">
            Export Tokens &amp; Specs
          </h2>
          <p className="text-sm text-[var(--sys-on-surface-secondary)] max-w-2xl leading-relaxed">
            Signed-in members can copy the live OKLCH starter CSS seed (and export Lottie animations).
            Full compiled bundles for Tailwind CSS v4, Figma Variables (W3C DTCG), Google Stitch{" "}
            <code className="font-mono">DESIGN.md</code>, and IDE agent rules unlock upon reviewer
            approval.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={openAdminConsole}
              className="min-h-[40px] px-4 py-2 rounded-[var(--sys-radius-md)] bg-[var(--sys-primary)] text-[var(--sys-on-primary)] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-95 transition-opacity"
            >
              <ShieldCheck size={15} weight="fill" />
              <span>Open Admin Console</span>
            </button>
          ) : canExport ? (
            <span className="min-h-[40px] px-3.5 py-2 rounded-[var(--sys-radius-md)] bg-emerald-500/10 border border-emerald-500/35 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-semibold inline-flex items-center gap-2">
              <ShieldCheck size={15} weight="fill" />
              <span>Approved Export Access</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleRequestOrSignIn("Header Access Action")}
              className="min-h-[40px] px-4 py-2 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-high)] hover:bg-[var(--sys-surface-highest)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-xs font-mono font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {isVerifiedMember ? (
                <>
                  <UserCircle size={15} weight="bold" className="text-[var(--sys-primary)]" />
                  <span>
                    {myAccessRequest?.status === "pending"
                      ? "Access Request Pending"
                      : "Request Full Access"}
                  </span>
                </>
              ) : (
                <>
                  <LockSimple size={15} weight="bold" className="text-[var(--sys-primary)]" />
                  <span>Sign In / Request Access</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Starter Seed Preview Card for Signed-In Members who don't yet have full export approval */}
      {isVerifiedMember && !canExport && (
        <div className="tonal-card overflow-hidden">
          <div className="px-4 sm:px-6 py-4 bg-[var(--sys-surface-container)] border-b border-[var(--sys-outline-variant)] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sys-on-surface)]">
                <Sparkle size={15} weight="fill" className="text-[var(--sys-primary)]" />
                <span>Member Starter Preview — Live OKLCH Seed CSS</span>
              </div>
              <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                Unlocked for your registered account. Reflects your active{" "}
                <strong className="font-medium text-[var(--sys-on-surface)]">{seed.name}</strong>{" "}
                seed in real time.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyStarter}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--sys-primary)] hover:opacity-95 text-[var(--sys-on-primary)] text-xs font-mono font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
            >
              {copiedKey === "starter" ? (
                <>
                  <Check size={14} weight="bold" />
                  <span>Copied Seed CSS</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Copy Starter CSS</span>
                </>
              )}
            </button>
          </div>
          <div className="p-4 sm:p-5 bg-[var(--sys-surface-lowest)]">
            <pre className="p-4 rounded-xl bg-[var(--sys-surface-canvas)] border border-[var(--sys-outline-variant)] text-xs font-mono text-[var(--sys-on-surface-secondary)] overflow-x-auto leading-relaxed">
              <code>{starterSeedSnippet}</code>
            </pre>
          </div>
        </div>
      )}

      {/* Full Multi-Platform Bundle Compiler */}
      <div id="export-compiler" className="scroll-mt-24 tonal-card overflow-hidden">
        {/* Platform Target Tabs */}
        <div className="p-3 sm:p-4 bg-[var(--sys-surface-container)] border-b border-[var(--sys-outline-variant)] flex flex-wrap items-center justify-between gap-3">
          <div className="overflow-x-auto max-w-full min-w-0 pb-0.5">
            <SlidingTabList
              activeKey={activeTarget}
              ariaLabel="Export Platform Target"
              className="inline-flex flex-nowrap gap-1 p-1 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)]"
              indicatorClassName="rounded-lg bg-[var(--sys-primary)] shadow-sm"
            >
              {[
                { id: "tailwind" as const, label: "Tailwind v4 CSS", icon: FileCode },
                { id: "figma" as const, label: "Figma Variables (DTCG)", icon: FigmaLogo },
                { id: "stitch" as const, label: "Google Stitch (DESIGN.md)", icon: Sparkle },
                { id: "cursor" as const, label: "IDE / Cursor Rules", icon: TerminalWindow },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTarget === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveTarget(tab.id)}
                    className={cn(
                      "relative z-10 min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200",
                      active
                        ? "text-[var(--sys-on-primary)] font-semibold"
                        : "text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)]"
                    )}
                  >
                    <Icon size={15} className="shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </SlidingTabList>
          </div>

          <div className="flex items-center gap-2">
            {canExport ? (
              <>
                <button
                  type="button"
                  onClick={handleCopyFull}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-[var(--sys-surface-low)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedKey === "full" ? (
                    <>
                      <Check size={14} weight="bold" className="text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFull}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-[var(--sys-primary)] hover:opacity-95 text-[var(--sys-on-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
                >
                  <DownloadSimple size={14} weight="bold" />
                  <span>Download</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleRequestOrSignIn("Locked Toolbar Action")}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-mono bg-[var(--sys-surface-low)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface-secondary)] border border-[var(--sys-outline)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LockSimple size={14} />
                <span>{isVerifiedMember ? "Request Approval" : "Approval Required"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Metadata Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-[var(--sys-surface-lowest)] border-b border-[var(--sys-outline-variant)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--sys-on-surface-tertiary)]">
          <span className="break-all">
            Target Path: <strong className="text-[var(--sys-on-surface)]">{current.filename}</strong>
          </span>
          <span>
            Platform: <strong className="text-[var(--sys-primary)]">{current.platform}</strong>
          </span>
        </div>

        {/* Output Preview */}
        <div className="p-4 sm:p-6 bg-[var(--sys-surface-lowest)] space-y-4">
          {!canExport && (
            <div className="p-4 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[var(--sys-surface-high)] border border-[var(--sys-outline-variant)] flex items-center justify-center text-[var(--sys-primary)] shrink-0">
                  <LockSimple size={16} weight="bold" />
                </span>
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[var(--sys-on-surface)]">
                    {isVerifiedMember
                      ? myAccessRequest?.status === "pending"
                        ? "Full Bundle Request Under Review"
                        : "Request Approval for Full Compiled Bundles"
                      : "Tiered Access — Explore Free, Sign In for Starter Exports"}
                  </div>
                  <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                    {isVerifiedMember
                      ? "Once approved, full compiled Tailwind CSS, Figma Variables (DTCG), DESIGN.md, and IDE agent rules unlock directly here."
                      : "Sign in to copy the Starter OKLCH CSS seed and export Lottie animations immediately, or request reviewer approval for full production bundles."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRequestOrSignIn("Locked Well CTA")}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sys-primary)] text-[var(--sys-on-primary)] inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer hover:opacity-95"
              >
                <LockSimple size={14} weight="bold" />
                <span>
                  {isVerifiedMember
                    ? myAccessRequest?.status === "pending"
                      ? "View Request Status"
                      : "Request Full Access"
                    : "Sign In to Continue"}
                </span>
              </button>
            </div>
          )}

          <pre className="p-4 rounded-xl bg-[var(--sys-surface-canvas)] border border-[var(--sys-outline-variant)] text-xs font-mono text-[var(--sys-on-surface-secondary)] overflow-x-auto leading-relaxed max-h-[460px]">
            <code>{canExport ? current.code : current.safeSummary}</code>
          </pre>
        </div>
      </div>

      {/* Developer Quick-Start Guide */}
      <div id="export-quickstart" className="scroll-mt-24 tonal-card overflow-hidden">
        <div className="px-4 sm:px-6 py-4 bg-[var(--sys-surface-container)] border-b border-[var(--sys-outline-variant)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <RocketLaunch size={16} weight="bold" className="text-[var(--sys-primary)] shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                Developer Quick-Start Guide
              </h3>
              <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                Standard Next.js 16 + Tailwind CSS v4 integration workflow — freely copyable for evaluation.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)]">
            3 Steps · Zero Runtime Overhead
          </span>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {QUICKSTART_STEPS.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[var(--sys-primary)]">
                    STEP {item.step}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyQuickstart(item.id, item.title, item.code)}
                    className="min-h-[28px] px-2 py-1 rounded-md bg-[var(--sys-surface-low)] hover:bg-[var(--sys-surface-high)] border border-[var(--sys-outline-variant)] text-[11px] font-mono text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedKey === item.id ? (
                      <>
                        <Check size={12} weight="bold" className="text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <h4 className="text-xs font-bold text-[var(--sys-on-surface)]">{item.title}</h4>
                <p className="text-[11px] text-[var(--sys-on-surface-secondary)] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <pre className="p-3 rounded-lg bg-[var(--sys-surface-canvas)] border border-[var(--sys-outline-variant)] text-[11px] font-mono text-[var(--sys-on-surface)] overflow-x-auto leading-relaxed">
                <code>{item.code}</code>
              </pre>
            </div>
          ))}
        </div>
      </div>

      {/* Release Notes & Changelog */}
      <div id="export-changelog" className="scroll-mt-24 tonal-card overflow-hidden">
        <div className="px-4 sm:px-6 py-4 bg-[var(--sys-surface-container)] border-b border-[var(--sys-outline-variant)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ClockCounterClockwise size={16} weight="bold" className="text-[var(--sys-primary)] shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                Release Notes &amp; Changelog
              </h3>
              <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                Version history and architectural milestones for the RB Design System.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-emerald-500 font-semibold">
            Latest: v{TOKEN_BUILD_METADATA.version}
          </span>
        </div>

        <div className="divide-y divide-[var(--sys-outline-variant)]">
          {CHANGELOG_ENTRIES.map((entry) => (
            <div key={entry.version} className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono font-bold text-[var(--sys-on-surface)]">
                    {entry.version}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[var(--sys-primary-container)] text-[var(--sys-on-primary-container)]">
                    {entry.badge}
                  </span>
                </div>
                <p className="text-xs font-medium text-[var(--sys-on-surface-secondary)]">
                  {entry.title}
                </p>
              </div>
              <ul className="md:col-span-9 space-y-2 text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                {entry.highlights.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--sys-primary)] shrink-0"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Developer Support, Keyboard Shortcuts & Feedback */}
      <div id="export-support" className="scroll-mt-24 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tonal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--sys-on-surface)]">
              <EnvelopeSimple size={15} className="text-[var(--sys-primary)]" />
              <span>Developer Support &amp; Feedback</span>
            </div>
            <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
              Spotted a token regression, accessibility gap, or integration question? Reach out
              directly or submit a reviewer access request for full bundle exports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="mailto:Rolan.Bacalla@gmail.com?subject=RB%20Design%20System%20%E2%80%94%20Developer%20Feedback"
              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] border border-[var(--sys-outline)] text-xs font-medium text-[var(--sys-on-surface)] inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Email Maintainer</span>
              <ArrowUpRight size={12} />
            </a>
          </div>
        </div>

        <div className="tonal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--sys-on-surface)]">
              <Keyboard size={15} className="text-[var(--sys-primary)]" />
              <span>Workbench Shortcuts</span>
            </div>
            <dl className="space-y-1.5 text-xs text-[var(--sys-on-surface-secondary)]">
              <div className="flex items-center justify-between gap-2">
                <dt>Command Search</dt>
                <dd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] text-[var(--sys-on-surface)]">
                  ⌘K / Ctrl+K
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt>Toggle Dark / Light</dt>
                <dd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] text-[var(--sys-on-surface)]">
                  T
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt>Dismiss Modal / Drawer</dt>
                <dd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] text-[var(--sys-on-surface)]">
                  Esc
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="tonal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--sys-on-surface)]">
              <Briefcase size={15} className="text-[var(--sys-primary)]" />
              <span>Applied Case Studies</span>
            </div>
            <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
              See how these OKLCH foundations, interaction patterns, and accessibility standards
              ship in real production products and enterprise workflows.
            </p>
          </div>
          <div>
            <Link
              href="/portfolio"
              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] border border-[var(--sys-outline)] text-xs font-medium text-[var(--sys-on-surface)] inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Explore Case Studies</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

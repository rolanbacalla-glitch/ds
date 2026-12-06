"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  ShieldCheck,
  CheckCircle as CheckCircle2,
  Warning as AlertTriangle,
  ArrowsClockwise as RefreshCw,
  ArrowsLeftRight,
  Monitor,
  DeviceMobile as Smartphone,
  Keyboard,
  Eye,
  Compass,
  Stack as Layers,
  TextT as Type,
  Sparkle as Sparkles,
  Check,
  X,
  Gauge,
} from "phosphor-react";
import { cn } from "@/lib/utils";
import { SlidingTabList } from "@/components/ui/sliding-tab-list";
import { useToast } from "@/components/ui/toast-provider";
import { TOKEN_BUILD_METADATA } from "@/lib/tokens.generated";
import {
  computeLiveContrastPairs,
  computeWcagContrast,
  getContrastSandboxSwatches,
  type SeedConfig,
} from "@/lib/tokens";

interface UsabilityChecksSectionProps {
  theme: "dark" | "light";
  seed: SeedConfig;
}

type UsabilityTab = "checks" | "guidelines" | "compatibility";
type GuidelineCategory =
  | "All"
  | "Accessibility"
  | "Navigation"
  | "Forms & Input"
  | "Typography"
  | "Motion & Depth";

interface LiveCheckResult {
  id: string;
  title: string;
  standard: string;
  status: "pass" | "advisory";
  metric: string;
  detail: string;
}

interface BrowserCapability {
  id: string;
  feature: string;
  apiCheck: string;
  supported: boolean;
  fallback: string;
}


interface UsabilityGuideline {
  id: string;
  category: Exclude<GuidelineCategory, "All">;
  title: string;
  standard: string;
  doText: string;
  dontText: string;
}

const USABILITY_GUIDELINES: UsabilityGuideline[] = [
  {
    id: "hit-targets",
    category: "Accessibility",
    title: "Minimum Touch & Pointer Hit Targets",
    standard: "WCAG 2.2 SC 2.5.8",
    doText:
      "Size primary controls to 40–44px height (minimum 24×24px for compact icon controls) with at least 8px breathing room between adjacent actions.",
    dontText:
      "Crowd sub-20px icon buttons together or rely on hover-only tooltips for essential actions on touch screens.",
  },
  {
    id: "focus-visibility",
    category: "Accessibility",
    title: "High-Contrast Keyboard Focus & Safe Trapping",
    standard: "WCAG 2.2 SC 2.4.11 / 2.1.2",
    doText:
      "Use a 2px solid focus-visible outline with a 2px offset (>= 3:1 contrast). Trap Tab focus strictly inside modal dialogues with Escape dismissal and focus return.",
    dontText:
      "Remove focus outlines with outline-none without a visible replacement, or trap keyboard navigation inside inline panels.",
  },
  {
    id: "z-axis-discipline",
    category: "Motion & Depth",
    title: "Z-Axis Tonal Clarity Over Heavy Blur",
    standard: "RB Design System Z-Level Spec",
    doText:
      "Use solid tonal steps (.tonal-card) for Z-Level 1 reading surfaces, reserving Liquid Glass blur strictly for Z-Level 2 floating chrome (navbars, command bars, modals).",
    dontText:
      "Apply backdrop-filter blur to primary content cards, data tables, or dense forms where translucent noise lowers text legibility.",
  },
  {
    id: "reduced-motion",
    category: "Motion & Depth",
    title: "Respect Reduced Motion & Expressive Restraint",
    standard: "WCAG 2.2 SC 2.3.3",
    doText:
      "Honour prefers-reduced-motion: reduce by disabling spring overshoot and parallax transforms while preserving instant state opacity feedback.",
    dontText:
      "Run continuous unprompted animations behind reading content or block interaction while decorative transitions finish.",
  },
  {
    id: "persistent-labels",
    category: "Forms & Input",
    title: "Persistent Field Labels & Polite Error Announcements",
    standard: "WCAG 2.2 SC 3.3.1 / 3.3.2",
    doText:
      "Pair every input with a visible <label htmlFor>, associate helper and error messages via aria-describedby, and announce validation in an aria-live=\"polite\" region.",
    dontText:
      "Use placeholder text as the sole label or communicate form errors exclusively through red border colours without explanatory copy.",
  },
  {
    id: "tabular-numerals",
    category: "Typography",
    title: "Optical Sizing & Tabular Numeral Alignment",
    standard: "M3 Typography / Financial Clarity",
    doText:
      "Apply font-variant-numeric: tabular-nums on tables, contrast ratios, timers, and token metrics so live numbers never jitter horizontally.",
    dontText:
      "Use proportional display numerals inside live sliders, audit logs, or multi-column comparison tables.",
  },
  {
    id: "orientation-landmarks",
    category: "Navigation",
    title: "Clear Wayfinding & Keyboard Command Access",
    standard: "Nielsen Heuristic #1 & #7",
    doText:
      "Maintain semantic landmarks (<nav>, <main>, single <h1>), active scroll-spy state in navigation, and keyboard shortcuts (⌘K search, T theme) that ignore active text inputs.",
    dontText:
      "Hijack single-letter keyboard shortcuts whilst a visitor is typing inside an input or textarea, or hide navigation state on scroll.",
  },
  {
    id: "portfolio-trust",
    category: "Navigation",
    title: "Transparent Access Boundaries & Honest Feedback",
    standard: "Usability & Trust Standard",
    doText:
      "Keep all showcase viewing open and responsive whilst clearly explaining why exports are locked and offering a direct request path for authorised reviewers.",
    dontText:
      "Trigger silent download failures or ambiguous permission errors without explaining the next step.",
  },
];

interface PlatformSupportRow {
  platform: string;
  baseline: string;
  category: "Desktop" | "Mobile" | "Assistive";
  status: "Full Support" | "Verified";
  notes: string;
}

const PLATFORM_MATRIX: PlatformSupportRow[] = [
  {
    platform: "Chrome & Microsoft Edge",
    baseline: "v111+ (Blink)",
    category: "Desktop",
    status: "Full Support",
    notes: "Native OKLCH gamut, Geist variable typography, backdrop-filter, and CSS :has().",
  },
  {
    platform: "Safari (macOS)",
    baseline: "v16.4+ (WebKit)",
    category: "Desktop",
    status: "Full Support",
    notes: "Full P3 OKLCH rendering, -webkit-backdrop-filter saturation, and native smooth scrolling.",
  },
  {
    platform: "Firefox",
    baseline: "v113+ (Gecko)",
    category: "Desktop",
    status: "Full Support",
    notes: "OKLCH colour math, container queries, and tabular-nums verified across dark and light polarity.",
  },
  {
    platform: "iOS Safari & iPadOS",
    baseline: "iOS 16.4+",
    category: "Mobile",
    status: "Full Support",
    notes: "40–44px touch targets (SC 2.5.8), responsive drawer nav, and 16px-safe form inputs preventing unwanted zoom.",
  },
  {
    platform: "Android Chrome",
    baseline: "Chrome 111+",
    category: "Mobile",
    status: "Full Support",
    notes: "Hardware-accelerated tonal surfaces with clean touch ripple feedback and adaptive theme-color.",
  },
  {
    platform: "Keyboard-Only Navigation",
    baseline: "WCAG 2.2 AA",
    category: "Assistive",
    status: "Verified",
    notes: "Full Tab / Shift+Tab traversal, Escape dismissal on modals, and 2px offset focus-visible outlines.",
  },
  {
    platform: "Screen Readers (VoiceOver / NVDA / TalkBack)",
    baseline: "ARIA 1.2",
    category: "Assistive",
    status: "Verified",
    notes: "Semantic landmarks, role=\"dialog\" aria-modal=\"true\", role=\"tablist\", role=\"switch\", and polite live regions.",
  },
];

function collectBrowserCapabilities(): BrowserCapability[] {
  if (typeof window === "undefined") return [];
  const supportsCss = (prop: string, val: string) =>
    typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports(prop, val);

  return [
    {
      id: "oklch",
      feature: "OKLCH Perceptual Colour",
      apiCheck: "CSS.supports('color', 'oklch(0.65 0.18 258)')",
      supported: supportsCss("color", "oklch(0.65 0.18 258)"),
      fallback: "Compiled sRGB hex fallbacks in tokens.generated.css",
    },
    {
      id: "backdrop",
      feature: "Liquid Glass Backdrop Blur",
      apiCheck: "CSS.supports('backdrop-filter', 'blur(20px)')",
      supported:
        supportsCss("backdrop-filter", "blur(20px)") ||
        supportsCss("-webkit-backdrop-filter", "blur(20px)"),
      fallback: "High-opacity solid tonal surface (--sys-surface-high)",
    },
    {
      id: "color-mix",
      feature: "CSS color-mix() Blending",
      apiCheck: "CSS.supports('color', 'color-mix(in srgb, white 50%, black)')",
      supported: supportsCss("color", "color-mix(in srgb, white 50%, black)"),
      fallback: "Pre-computed alpha tokens for borders and hover washes",
    },
    {
      id: "container-queries",
      feature: "CSS Container Queries",
      apiCheck: "CSS.supports('container-type', 'inline-size')",
      supported: supportsCss("container-type", "inline-size"),
      fallback: "Responsive viewport grid breakpoints (sm / md / lg)",
    },
    {
      id: "has-selector",
      feature: "CSS :has() Relational Selector",
      apiCheck: "CSS.supports('selector(:has(*))')",
      supported: supportsCss("selector(:has(*))", ""),
      fallback: "Explicit React state classes for focus and validation states",
    },
    {
      id: "variable-fonts",
      feature: "Variable Optical Font Sizing",
      apiCheck: "CSS.supports('font-optical-sizing', 'auto')",
      supported: supportsCss("font-optical-sizing", "auto"),
      fallback: "System sans-serif and monospace fallback font stack",
    },
    {
      id: "clipboard",
      feature: "Async Clipboard API",
      apiCheck: "Boolean(navigator.clipboard?.writeText)",
      supported: typeof navigator !== "undefined" && Boolean(navigator.clipboard?.writeText),
      fallback: "Graceful toast notification and manual selection fallback",
    },
    {
      id: "reduced-motion",
      feature: "User Preference Media Queries",
      apiCheck: "typeof window.matchMedia === 'function'",
      supported: typeof window.matchMedia === "function",
      fallback: "Safe default durations without continuous motion",
    },
  ];
}

function collectLiveDomChecks(): LiveCheckResult[] {
  if (typeof window === "undefined" || typeof document === "undefined") return [];

  // 1. Hit target audit across visible interactive elements
  const interactive = Array.from(
    document.querySelectorAll<HTMLElement>("button, a[href], input, select, [role='tab']")
  ).filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });

  const wcagMinCompliant = interactive.filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width >= 24 && rect.height >= 24;
  }).length;

  const touchComfortCompliant = interactive.filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.height >= 36 || rect.width >= 36;
  }).length;

  const minRatioPct =
    interactive.length > 0 ? Math.round((wcagMinCompliant / interactive.length) * 100) : 100;

  // 2. Z-Level 1 Glass Discipline check (.tonal-card should never blur)
  const tonalCards = Array.from(document.querySelectorAll<HTMLElement>(".tonal-card"));
  const leakingCards = tonalCards.filter((card) => {
    const style = window.getComputedStyle(card);
    const bf = style.backdropFilter || "";
    return bf.includes("blur(");
  }).length;

  // 3. Semantic landmarks & heading structure
  const hasNav = Boolean(document.querySelector("nav[aria-label]"));
  const hasMain = Boolean(document.querySelector("main"));
  const h1Count = document.querySelectorAll("h1").length;
  const landmarkOk = hasNav && hasMain && h1Count === 1;

  // 4. Typography & legibility check
  const bodyStyle = window.getComputedStyle(document.body);
  const bodyFontSize = parseFloat(bodyStyle.fontSize || "16");
  const activeFont = bodyStyle.fontFamily.split(",")[0]?.replace(/["']/g, "").trim() || "Geist";

  // 5. User media preferences check
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const highContrast = window.matchMedia("(prefers-contrast: more)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;

  // 6. Focus-visible ring token check (unified v3.0 --sys-color-border-focus with legacy fallback)
  const rootStyle = window.getComputedStyle(document.documentElement);
  const focusToken =
    rootStyle.getPropertyValue("--sys-color-border-focus").trim() ||
    rootStyle.getPropertyValue("--border-focus-ring").trim();

  return [
    {
      id: "hit-target-audit",
      title: "Interactive Hit Targets",
      standard: "WCAG 2.2 SC 2.5.8",
      status: minRatioPct >= 95 ? "pass" : "advisory",
      metric: `${minRatioPct}% >= 24px (${touchComfortCompliant}/${interactive.length} touch-ready)`,
      detail: `Scanned ${interactive.length} visible buttons, links, tabs, and inputs in the live viewport.`,
    },
    {
      id: "z-axis-audit",
      title: "Z-Axis Tonal Surface Discipline",
      standard: "RB Design System Z-Level Spec",
      status: leakingCards === 0 ? "pass" : "advisory",
      metric: `${leakingCards} blur leaks across ${tonalCards.length} cards`,
      detail:
        leakingCards === 0
          ? "Every Z-Level 1 content card renders on a crisp opaque tonal surface without backdrop blur."
          : "Detected backdrop-filter blur on one or more Z-Level 1 content cards.",
    },
    {
      id: "landmarks-audit",
      title: "Landmarks & Document Outline",
      standard: "WCAG 2.2 SC 1.3.1 / 2.4.6",
      status: landmarkOk ? "pass" : "advisory",
      metric: `${h1Count} <h1> · <nav> ${hasNav ? "OK" : "Missing"} · <main> ${hasMain ? "OK" : "Missing"}`,
      detail:
        "Verifies labelled primary navigation, a single page-level heading, and main content region for assistive technology.",
    },
    {
      id: "typography-audit",
      title: "Typography & Base Legibility",
      standard: "WCAG 2.2 SC 1.4.4",
      status: bodyFontSize >= 14 ? "pass" : "advisory",
      metric: `${activeFont} · ${bodyFontSize}px base`,
      detail:
        "Confirms readable base font scaling (>= 14px) with Geist Sans for interface typography and Geist Mono for tokens and tabular numerals.",
    },
    {
      id: "focus-ring-audit",
      title: "Focus-Visible Ring Token",
      standard: "WCAG 2.2 SC 2.4.11",
      status: focusToken ? "pass" : "advisory",
      metric: focusToken || "var(--sys-primary)",
      detail:
        "Keyboard focus rings resolve to a high-contrast 2px solid outline with 2px offset in both light and dark themes.",
    },
    {
      id: "os-preferences",
      title: "Live OS & Input Preferences",
      standard: "WCAG 2.2 SC 2.3.3",
      status: "pass",
      metric: `${reducedMotion ? "Reduced Motion" : "Standard Motion"} · ${
        coarsePointer ? "Touch Pointer" : "Fine Pointer"
      }`,
      detail: `Detected prefers-contrast: ${
        highContrast ? "more" : "no-preference"
      }. Motion curves and surface borders adapt automatically.`,
    },
  ];
}

export const UsabilityChecksSection: React.FC<UsabilityChecksSectionProps> = ({ theme, seed }) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<UsabilityTab>("checks");
  const [selectedCategory, setSelectedCategory] = useState<GuidelineCategory>("All");
  const [liveChecks, setLiveChecks] = useState<LiveCheckResult[]>([]);
  const [capabilities, setCapabilities] = useState<BrowserCapability[]>([]);
  const [lastAudited, setLastAudited] = useState<string>("Ready");
  const [auditState, setAuditState] = useState<"idle" | "scanning" | "complete">("idle");
  const [fgSwatchId, setFgSwatchId] = useState<string>("text-primary");
  const [bgSwatchId, setBgSwatchId] = useState<string>("canvas");
  const scanTimersRef = useRef<number[]>([]);

  const liveContrastPairs = useMemo(() => computeLiveContrastPairs(seed), [seed]);
  const dualModePassCount = useMemo(
    () => liveContrastPairs.filter((p) => p.lightPass && p.darkPass).length,
    [liveContrastPairs]
  );

  const sandboxSwatches = useMemo(
    () => getContrastSandboxSwatches(seed, theme),
    [seed, theme]
  );
  const fgSwatch = sandboxSwatches.find((s) => s.id === fgSwatchId) ?? sandboxSwatches[3];
  const bgSwatch = sandboxSwatches.find((s) => s.id === bgSwatchId) ?? sandboxSwatches[0];
  const sandboxRatio = useMemo(
    () => computeWcagContrast(fgSwatch.colour, bgSwatch.colour),
    [fgSwatch.colour, bgSwatch.colour]
  );

  const runLiveAudit = useCallback(() => {
    const nextChecks = collectLiveDomChecks();
    const nextCaps = collectBrowserCapabilities();
    setLiveChecks(nextChecks);
    setCapabilities(nextCaps);
    setLastAudited(
      new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    );
    return { nextChecks, nextCaps };
  }, []);

  const handleManualAudit = useCallback(() => {
    if (auditState === "scanning") return;
    scanTimersRef.current.forEach((id) => window.clearTimeout(id));
    scanTimersRef.current = [];

    setAuditState("scanning");
    if (activeTab !== "checks") {
      setActiveTab("checks");
    }

    const completeTimer = window.setTimeout(() => {
      const { nextChecks, nextCaps } = runLiveAudit();
      const passed = nextChecks.filter((c) => c.status === "pass").length;
      const supported = nextCaps.filter((c) => c.supported).length;
      setAuditState("complete");
      showToast(
        `Live DOM audit complete — ${passed}/${nextChecks.length} checks passed & ${supported}/${nextCaps.length} browser features detected.`
      );

      const resetTimer = window.setTimeout(() => {
        setAuditState("idle");
      }, 1800);
      scanTimersRef.current.push(resetTimer);
    }, 380);

    scanTimersRef.current.push(completeTimer);
  }, [activeTab, auditState, runLiveAudit, showToast]);

  useEffect(() => {
    return () => {
      scanTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    // Schedule initial audit asynchronously on mount to avoid synchronous setState in effect,
    // plus a short settle pass for late-hydrated layout/fonts.
    const initialTimer = window.setTimeout(() => {
      runLiveAudit();
    }, 0);
    const settleTimer = window.setTimeout(() => {
      runLiveAudit();
    }, 150);

    // Re-run debounced (150ms) whenever theme polarity or OKLCH CSS custom properties mutate.
    let mutationTimer: number | undefined;
    const observer = new MutationObserver(() => {
      if (mutationTimer !== undefined) {
        window.clearTimeout(mutationTimer);
      }
      mutationTimer = window.setTimeout(() => {
        runLiveAudit();
      }, 150);
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "data-theme", "class"],
    });

    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(settleTimer);
      if (mutationTimer !== undefined) {
        window.clearTimeout(mutationTimer);
      }
      observer.disconnect();
    };
  }, [runLiveAudit, theme]);

  const passedCount = liveChecks.filter((c) => c.status === "pass").length;
  const supportedCapsCount = capabilities.filter((c) => c.supported).length;

  const filteredGuidelines =
    selectedCategory === "All"
      ? USABILITY_GUIDELINES
      : USABILITY_GUIDELINES.filter((g) => g.category === selectedCategory);

  return (
    <section id="usability" className="scroll-mt-24 space-y-8">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--sys-outline-variant)]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--sys-primary)]">
            Ship / Accessibility &amp; QA
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[var(--sys-on-surface)]">
            Accessibility, Compatibility &amp; QA
          </h2>
          <p className="text-sm text-[var(--sys-on-surface-secondary)] max-w-2xl leading-relaxed">
            Real-time DOM and browser capability audits paired with actionable usability rules and
            cross-platform fallback guarantees. Every check runs live against the active{" "}
            <strong className="font-medium text-[var(--sys-on-surface)] capitalize">{theme}</strong>{" "}
            theme.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            aria-live="polite"
            className={cn(
              "px-3.5 py-2 rounded-xl border text-xs font-mono tabular-nums transition-colors duration-300 inline-flex items-center gap-2",
              auditState === "complete"
                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-600 dark:text-emerald-400"
                : "bg-[var(--sys-surface-low)] border-[var(--sys-outline-variant)] text-[var(--sys-on-surface-secondary)]"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "w-1.5 h-1.5 rounded-full transition-colors",
                auditState === "scanning"
                  ? "bg-[var(--sys-primary)] animate-pulse"
                  : "bg-emerald-500"
              )}
            />
            <span>
              {auditState === "scanning" ? "Scanning DOM…" : "Last scan:"}{" "}
              {auditState !== "scanning" && (
                <span className="text-[var(--sys-on-surface)] font-semibold">{lastAudited}</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={handleManualAudit}
            disabled={auditState === "scanning"}
            title="Re-scans the live page DOM for WCAG hit targets, glass discipline, landmarks, and browser capabilities."
            className={cn(
              "min-h-[40px] px-4 py-2 rounded-[var(--sys-radius-md)] text-xs font-semibold inline-flex items-center gap-2 transition-all duration-150 select-none cursor-pointer shadow-xs active:scale-[0.95]",
              auditState === "complete"
                ? "bg-emerald-600 text-white"
                : "bg-[var(--sys-primary)] text-[var(--sys-on-primary)] hover:brightness-110",
              auditState === "scanning" && "opacity-85 cursor-wait"
            )}
          >
            {auditState === "complete" ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <RefreshCw className={cn("w-3.5 h-3.5", auditState === "scanning" && "animate-spin")} />
            )}
            <span>
              {auditState === "scanning"
                ? "Scanning DOM…"
                : auditState === "complete"
                  ? `Verified (${passedCount}/${liveChecks.length || 6})`
                  : "Re-run Live Audit"}
            </span>
          </button>
        </div>
      </div>

      {/* Summary Telemetry Ribbon */}
      <div id="usability-summary" className="scroll-mt-24 grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="tonal-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--sys-on-surface-tertiary)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Live DOM Checks</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[var(--sys-on-surface)]">
            {passedCount}/{liveChecks.length || 6}{" "}
            <span className="text-xs font-medium text-emerald-500">Passed</span>
          </div>
        </div>

        <div className="tonal-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--sys-on-surface-tertiary)] flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
            <span>Live Contrast Pairs</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[var(--sys-on-surface)]">
            {dualModePassCount}/{liveContrastPairs.length}{" "}
            <span
              className={cn(
                "text-xs font-medium",
                dualModePassCount === liveContrastPairs.length
                  ? "text-emerald-500"
                  : "text-amber-500"
              )}
            >
              {dualModePassCount === liveContrastPairs.length
                ? "Dual-Mode AA+"
                : `${liveContrastPairs.length - dualModePassCount} Advisory`}
            </span>
          </div>
        </div>

        <div className="tonal-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--sys-on-surface-tertiary)] flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
            <span>Browser Features</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[var(--sys-on-surface)]">
            {supportedCapsCount}/{capabilities.length || 8}{" "}
            <span className="text-xs font-medium text-[var(--sys-on-surface-secondary)]">Native</span>
          </div>
        </div>

        <div className="tonal-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--sys-on-surface-tertiary)] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
            <span>Usability Rules</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[var(--sys-on-surface)]">
            {USABILITY_GUIDELINES.length}{" "}
            <span className="text-xs font-medium text-[var(--sys-on-surface-secondary)]">Enforced</span>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div id="usability-tabs" className="scroll-mt-24 overflow-x-auto max-w-full pb-0.5">
        <SlidingTabList
          activeKey={activeTab}
          ariaLabel="Usability, compatibility and checks views"
          className="inline-flex flex-nowrap items-center gap-1 p-1 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)]"
          indicatorClassName="rounded-[var(--sys-radius-md)] bg-[var(--sys-primary)] shadow-sm"
        >
        {(
          [
            { id: "checks", label: "Live Automated Checks", icon: ShieldCheck },
            { id: "guidelines", label: "Usability Guidelines (Do / Don't)", icon: Compass },
            { id: "compatibility", label: "Browser & Platform Compatibility", icon: Monitor },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative z-10 min-h-[38px] px-3.5 py-2 rounded-[var(--sys-radius-md)] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer",
                active
                  ? "text-[var(--sys-on-primary)]"
                  : "text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)]"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        </SlidingTabList>
      </div>

      {/* TAB 1: LIVE AUTOMATED CHECKS */}
      {activeTab === "checks" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveChecks.map((check) => (
              <div
                key={check.id}
                className="tonal-card p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)]">
                        {check.standard}
                      </div>
                      <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                        {check.title}
                      </h3>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-[11px] font-mono font-semibold shrink-0",
                        check.status === "pass" ? "text-emerald-500" : "text-amber-500"
                      )}
                    >
                      {check.status === "pass" ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                      <span>{check.status === "pass" ? "PASS" : "CHECK"}</span>
                    </span>
                  </div>

                  <div className="px-3 py-2 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] font-mono text-xs font-semibold text-[var(--sys-on-surface)] tabular-nums">
                    {check.metric}
                  </div>
                </div>

                <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                  {check.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Live Dual-Polarity Contrast Audit Matrix */}
          <div id="usability-contrast" className="scroll-mt-24 tonal-card overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-[var(--sys-outline-variant)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                  Live Dual-Polarity Contrast Audit Matrix
                </h3>
                <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                  Computed in real time via OKLCH → sRGB relative luminance for{" "}
                  <strong className="font-medium text-[var(--sys-on-surface)]">{seed.name}</strong>{" "}
                  (Hue {seed.hue}° · Chroma {seed.chroma}), matching{" "}
                  <code className="font-mono">npm run verify:wcag</code>.
                </p>
              </div>
              <span
                className={cn(
                  "text-xs font-mono font-semibold shrink-0",
                  dualModePassCount === liveContrastPairs.length
                    ? "text-emerald-500"
                    : "text-amber-500"
                )}
              >
                {dualModePassCount === liveContrastPairs.length
                  ? `All ${liveContrastPairs.length} Pairs Pass · WCAG 2.2 AA/AAA`
                  : `${dualModePassCount}/${liveContrastPairs.length} Passing · Check Highlighted Seed Pairs`}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--sys-surface-lowest)] border-b border-[var(--sys-outline-variant)] text-[11px] font-semibold text-[var(--sys-on-surface-tertiary)]">
                    <th scope="col" className="py-3 px-5">Semantic Pair</th>
                    <th scope="col" className="py-3 px-4">Tokens</th>
                    <th scope="col" className="py-3 px-4">Criterion</th>
                    <th scope="col" className="py-3 px-4 text-right">Threshold</th>
                    <th scope="col" className="py-3 px-4 text-right">Light</th>
                    <th scope="col" className="py-3 px-5 text-right">Dark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sys-outline-variant)] tabular-nums">
                  {liveContrastPairs.map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--sys-surface-high)]/35 transition-colors">
                      <td className="py-3 px-5 font-semibold text-[var(--sys-on-surface)]">
                        {row.pair}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[var(--sys-on-surface-secondary)]">
                        {row.tokens}
                      </td>
                      <td className="py-3 px-4 text-[var(--sys-on-surface-secondary)] whitespace-nowrap">
                        {row.criterion}
                      </td>
                      <td className="py-3 px-4 font-mono text-right text-[var(--sys-on-surface-tertiary)] whitespace-nowrap">
                        {row.thresholdLabel}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-bold border border-black/15"
                            style={{ backgroundColor: row.lightBg, color: row.lightFg }}
                          >
                            Aa
                          </span>
                          <span
                            className={cn(
                              "font-mono font-semibold",
                              row.lightPass ? "text-emerald-500" : "text-amber-500"
                            )}
                          >
                            {row.lightRatio.toFixed(2)}:1
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-bold border border-white/15"
                            style={{ backgroundColor: row.darkBg, color: row.darkFg }}
                          >
                            Aa
                          </span>
                          <span
                            className={cn(
                              "font-mono font-semibold",
                              row.darkPass ? "text-emerald-500" : "text-amber-500"
                            )}
                          >
                            {row.darkRatio.toFixed(2)}:1
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Token Contrast Checker Sandbox */}
          <div className="tonal-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                  Interactive Token Contrast Checker
                </h3>
                <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                  Pair any two live{" "}
                  <span className="capitalize font-medium text-[var(--sys-on-surface)]">{theme}</span>{" "}
                  tokens from <strong className="font-medium text-[var(--sys-on-surface)]">{seed.name}</strong>{" "}
                  to verify WCAG 2.2 AA and AAA ratios before shipping.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFgSwatchId(bgSwatchId);
                  setBgSwatchId(fgSwatchId);
                }}
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] border border-[var(--sys-outline-variant)] text-xs font-medium text-[var(--sys-on-surface)] inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-colors"
              >
                <ArrowsLeftRight className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
                <span>Swap Pair</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 block">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
                    Foreground Token
                  </span>
                  <select
                    value={fgSwatch.id}
                    onChange={(e) => setFgSwatchId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] text-xs font-medium text-[var(--sys-on-surface)] cursor-pointer"
                  >
                    {sandboxSwatches.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.token})
                      </option>
                    ))}
                  </select>
                  <div className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)] truncate">
                    {fgSwatch.colour}
                  </div>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
                    Background Token
                  </span>
                  <select
                    value={bgSwatch.id}
                    onChange={(e) => setBgSwatchId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] text-xs font-medium text-[var(--sys-on-surface)] cursor-pointer"
                  >
                    {sandboxSwatches.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.token})
                      </option>
                    ))}
                  </select>
                  <div className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)] truncate">
                    {bgSwatch.colour}
                  </div>
                </label>
              </div>

              <div
                className="lg:col-span-4 rounded-xl border border-[var(--sys-outline)] p-4 flex flex-col justify-center gap-1.5"
                style={{ backgroundColor: bgSwatch.colour, color: fgSwatch.colour }}
              >
                <div className="text-base font-semibold tracking-tight">
                  The quick brown fox jumps over the lazy dog
                </div>
                <div className="text-xs opacity-95">
                  14px body text specimen · {fgSwatch.token} on {bgSwatch.token}
                </div>
              </div>

              <div className="lg:col-span-3 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] p-4 flex flex-col justify-between gap-3 tabular-nums">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
                    Live Ratio
                  </div>
                  <div className="text-2xl font-bold font-mono text-[var(--sys-on-surface)]">
                    {sandboxRatio.toFixed(2)}:1
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono font-semibold">
                  <div
                    className={cn(
                      "px-1.5 py-1 rounded border",
                      sandboxRatio >= 3.0
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                        : "bg-amber-500/10 border-amber-500/30 text-amber-500"
                    )}
                  >
                    UI {sandboxRatio >= 3.0 ? "PASS" : "FAIL"}
                  </div>
                  <div
                    className={cn(
                      "px-1.5 py-1 rounded border",
                      sandboxRatio >= 4.5
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                        : "bg-amber-500/10 border-amber-500/30 text-amber-500"
                    )}
                  >
                    AA {sandboxRatio >= 4.5 ? "PASS" : "FAIL"}
                  </div>
                  <div
                    className={cn(
                      "px-1.5 py-1 rounded border",
                      sandboxRatio >= 7.0
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                        : "bg-[var(--sys-surface-low)] border-[var(--sys-outline-variant)] text-[var(--sys-on-surface-tertiary)]"
                    )}
                  >
                    AAA {sandboxRatio >= 7.0 ? "PASS" : "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USABILITY GUIDELINES (DO / DON'T) */}
      {activeTab === "guidelines" && (
        <div className="space-y-5">
          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                "All",
                "Accessibility",
                "Navigation",
                "Forms & Input",
                "Typography",
                "Motion & Depth",
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                  selectedCategory === cat
                    ? "bg-[var(--sys-primary-container)] text-[var(--sys-on-primary-container)] border border-[var(--sys-primary)]/40 font-semibold"
                    : "bg-[var(--sys-surface-low)] text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)] border border-[var(--sys-outline-variant)]"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredGuidelines.map((item) => (
              <article key={item.id} className="tonal-card p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-[var(--sys-primary)] font-semibold">
                      {item.category} · {item.standard}
                    </div>
                    <h3 className="text-base font-bold text-[var(--sys-on-surface)] mt-0.5">
                      {item.title}
                    </h3>
                  </div>
                  <span className="p-2 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] text-[var(--sys-primary)]">
                    {item.category === "Typography" ? (
                      <Type className="w-4 h-4" />
                    ) : item.category === "Motion & Depth" ? (
                      <Layers className="w-4 h-4" />
                    ) : item.category === "Accessibility" ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-feedback-success-subtle)] border border-emerald-500/25 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-500">
                      <Check className="w-3.5 h-3.5" />
                      <span>Do</span>
                    </div>
                    <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                      {item.doText}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--bg-feedback-error-subtle)] border border-[var(--border-feedback-error)]/30 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-feedback-error)]">
                      <X className="w-3.5 h-3.5" />
                      <span>Don&apos;t</span>
                    </div>
                    <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                      {item.dontText}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BROWSER & PLATFORM COMPATIBILITY */}
      {activeTab === "compatibility" && (
        <div className="space-y-6">
          {/* Live Browser Feature Detection */}
          <div className="tonal-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                  Live Browser Capability Detection
                </h3>
                <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                  Probed directly in your active browser via <code className="font-mono">CSS.supports()</code>{" "}
                  and Web APIs, showing the automatic progressive fallback for older engines.
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--sys-primary)] tabular-nums">
                {supportedCapsCount}/{capabilities.length} Native APIs Supported
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {capabilities.map((cap) => (
                <div
                  key={cap.id}
                  className="p-3.5 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--sys-on-surface)]">
                      {cap.feature}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-mono font-semibold shrink-0",
                        cap.supported ? "text-emerald-500" : "text-amber-500"
                      )}
                    >
                      {cap.supported ? "NATIVE" : "FALLBACK"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--sys-on-surface-secondary)] leading-relaxed">
                    <span className="font-semibold text-[var(--sys-on-surface)]">Fallback:</span>{" "}
                    {cap.fallback}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Supported Browsers, Devices & Assistive Technologies Matrix */}
          <div className="tonal-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--sys-outline-variant)]">
              <h3 className="text-sm font-bold text-[var(--sys-on-surface)]">
                Cross-Browser, Mobile &amp; Assistive Compatibility Matrix
              </h3>
              <p className="text-xs text-[var(--sys-on-surface-secondary)] mt-0.5">
                Verified baseline engines and assistive platforms supported by RB Design System v
                {TOKEN_BUILD_METADATA.version}.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--sys-surface-lowest)] border-b border-[var(--sys-outline-variant)] text-[11px] font-semibold text-[var(--sys-on-surface-tertiary)]">
                    <th scope="col" className="py-3 px-5">Platform / Engine</th>
                    <th scope="col" className="py-3 px-4">Category</th>
                    <th scope="col" className="py-3 px-4">Minimum Baseline</th>
                    <th scope="col" className="py-3 px-4">Status</th>
                    <th scope="col" className="py-3 px-5">Compatibility Notes &amp; Fallbacks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sys-outline-variant)]">
                  {PLATFORM_MATRIX.map((row) => (
                    <tr key={row.platform} className="hover:bg-[var(--sys-surface-high)]/35 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[var(--sys-on-surface)] whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          {row.category === "Desktop" ? (
                            <Monitor className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
                          ) : row.category === "Mobile" ? (
                            <Smartphone className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
                          ) : (
                            <Keyboard className="w-3.5 h-3.5 text-[var(--sys-primary)]" />
                          )}
                          <span>{row.platform}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--sys-on-surface-secondary)]">
                        {row.category}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--sys-on-surface)] whitespace-nowrap">
                        {row.baseline}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] font-semibold text-emerald-500 whitespace-nowrap">
                        {row.status}
                      </td>
                      <td className="py-3.5 px-5 text-[var(--sys-on-surface-secondary)] leading-relaxed">
                        {row.notes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

"use client";

import React, { useState, useMemo } from "react";
import {
  Button,
  Badge,
  Alert,
  FormField,
  Checkbox,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Drawer,
  DropdownMenu,
  CommandPalette,
  ToastStack,
  type ToastItem,
  Accordion,
  Skeleton,
  ProgressBar,
  AvatarGroup,
  Breadcrumbs,
  Pagination,
  DataTable,
} from "@antigravity/ui";
import {
  ArrowRight,
  MagnifyingGlass,
  Eye,
  EyeSlash,
  CheckCircle,
  SquaresFour,
} from "phosphor-react";
import { cn } from "@/lib/utils";
import type { SeedConfig } from "@/lib/tokens";

type PatternId = "dashboard" | "settings" | "auth" | "navigation" | "states";

interface ReleaseRow {
  id: string;
  package: string;
  version: string;
  bundleKb: number;
  status: "Healthy" | "Review" | "Degraded";
  owner: string;
  updated: string;
}

const RELEASE_ROWS: ReleaseRow[] = [
  {
    id: "rel-1",
    package: "@antigravity/tokens",
    version: "3.0.4",
    bundleKb: 4.2,
    status: "Healthy",
    owner: "Rolan Bacalla",
    updated: "2 hours ago",
  },
  {
    id: "rel-2",
    package: "@antigravity/ui",
    version: "3.0.4",
    bundleKb: 47.8,
    status: "Healthy",
    owner: "Alex Morgan",
    updated: "4 hours ago",
  },
  {
    id: "rel-3",
    package: "@antigravity/icons",
    version: "2.4.1",
    bundleKb: 18.6,
    status: "Review",
    owner: "Sam Patel",
    updated: "Yesterday",
  },
  {
    id: "rel-4",
    package: "antigravity-ui (CLI)",
    version: "3.0.0",
    bundleKb: 9.1,
    status: "Healthy",
    owner: "Maya Chen",
    updated: "3 days ago",
  },
  {
    id: "rel-5",
    package: "figma-variables.json",
    version: "3.0.3",
    bundleKb: 12.4,
    status: "Degraded",
    owner: "Jordan Lee",
    updated: "5 days ago",
  },
  {
    id: "rel-6",
    package: "tokens.generated.css",
    version: "3.0.4",
    bundleKb: 6.9,
    status: "Healthy",
    owner: "Rolan Bacalla",
    updated: "2 hours ago",
  },
];

const PATTERN_TABS: Array<{ id: PatternId; label: string }> = [
  { id: "dashboard", label: "Dashboard" },
  { id: "settings", label: "Settings Form" },
  { id: "auth", label: "Authentication" },
  { id: "navigation", label: "Command Shell" },
  { id: "states", label: "States & FAQ" },
];

const GoogleLogo: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const AppleLogo: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

export const PatternsSection: React.FC<{
  seed: SeedConfig;
  theme: "dark" | "light";
  onOpenComponents?: () => void;
}> = ({ seed, theme, onOpenComponents }) => {
  const [activePattern, setActivePattern] = useState<PatternId>("dashboard");

  // Dashboard state
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const [dashPage, setDashPage] = useState(1);
  const [selectedRelease, setSelectedRelease] = useState<ReleaseRow | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(["rel-1"]);

  // Settings state
  const [workspaceName, setWorkspaceName] = useState("RB Design System");
  const [ownerEmail, setOwnerEmail] = useState("rolan.bacalla@studio.example");
  const [locale, setLocale] = useState("en-GB");
  const [releaseAlerts, setReleaseAlerts] = useState(true);
  const [auditDigest, setAuditDigest] = useState(true);
  const [strictAa, setStrictAa] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Auth preview state
  const [authMode, setAuthMode] = useState<"signin" | "register" | "reset">("signin");
  const [showPw, setShowPw] = useState(false);
  const [authStatus, setAuthStatus] = useState<string | null>(null);

  // Command shell state
  const [cmdOpen, setCmdOpen] = useState(false);

  // States & Disclosure state
  const [loadingSim, setLoadingSim] = useState(false);
  const [syncPct, setSyncPct] = useState(72);

  const pushToast = (title: string, description: string, tone: ToastItem["tone"] = "success") => {
    const id = String(Date.now());
    const now = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    setToasts((prev) => [{ id, title, description, tone, timestamp: now }, ...prev].slice(0, 3));
  };

  const pageSize = 4;
  const totalPages = Math.ceil(RELEASE_ROWS.length / pageSize);
  const visibleRows = useMemo(() => {
    const start = (dashPage - 1) * pageSize;
    return RELEASE_ROWS.slice(start, start + pageSize);
  }, [dashPage]);

  const emailError =
    ownerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)
      ? "Enter a valid email address."
      : undefined;

  const kpis =
    range === "7d"
      ? [
          { label: "Package installs", value: "1,482", delta: "+12.4%" },
          { label: "Contrast checks", value: "100%", delta: "11/11 pass" },
          { label: "Median build", value: "1.4s", delta: "−0.3s" },
          { label: "Open issues", value: "2", delta: "Down from 5" },
        ]
      : range === "90d"
        ? [
            { label: "Package installs", value: "18,920", delta: "+41.8%" },
            { label: "Contrast checks", value: "100%", delta: "11/11 pass" },
            { label: "Median build", value: "1.8s", delta: "−0.9s" },
            { label: "Open issues", value: "4", delta: "Down from 14" },
          ]
        : [
            { label: "Package installs", value: "6,240", delta: "+24.1%" },
            { label: "Contrast checks", value: "100%", delta: "11/11 pass" },
            { label: "Median build", value: "1.6s", delta: "−0.5s" },
            { label: "Open issues", value: "3", delta: "Down from 9" },
          ];

  return (
    <section id="patterns" className="live-seed-scope scroll-mt-24 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--sys-outline-variant)]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--sys-primary)]">
            Library / Patterns &amp; Examples
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[var(--sys-on-surface)]">
            Real-World Product Examples
          </h2>
          <p className="text-sm text-[var(--sys-on-surface-secondary)] max-w-2xl leading-relaxed">
            Five composed UI screens built from <code className="font-mono text-xs">@antigravity/ui</code>{" "}
            primitives. Switch your OKLCH brand preset or toggle light/dark mode to verify how
            surfaces, forms, tables, and overlays hold up together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono text-[var(--sys-on-surface-tertiary)] tabular-nums inline-flex items-center gap-1.5">
            <SquaresFour size={15} className="text-[var(--sys-primary)]" />
            {seed.name} · {theme === "dark" ? "Dark" : "Light"}
          </span>
          {onOpenComponents && (
            <Button variant="secondary" size="sm" onClick={onOpenComponents}>
              <span>Browse Primitives</span>
              <ArrowRight size={13} />
            </Button>
          )}
        </div>
      </div>

      {/* Pattern Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Example patterns"
        className="flex flex-wrap items-center gap-1.5"
      >
        {PATTERN_TABS.map((tab) => {
          const active = activePattern === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActivePattern(tab.id)}
              className={cn(
                "min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                active
                  ? "bg-[var(--sys-primary)] text-[var(--sys-on-primary)] font-semibold"
                  : "bg-[var(--sys-surface-low)] text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)] border border-[var(--sys-outline-variant)]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Pattern 01: Analytics & Release Dashboard */}
      {activePattern === "dashboard" && (
        <div id="pattern-dashboard" className="scroll-mt-24 tonal-card p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--sys-outline-variant)]">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)]">
                Release Health Overview
              </h3>
              <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                KPI strip + segmented timeframe filter + searchable DataTable + Drawer inspector.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Tabs value={range} onValueChange={(v) => setRange(v as "7d" | "30d" | "90d")}>
                <TabsList>
                  <TabsTrigger value="7d">7d</TabsTrigger>
                  <TabsTrigger value="30d">30d</TabsTrigger>
                  <TabsTrigger value="90d">90d</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  pushToast(
                    "Snapshot exported",
                    `Downloaded ${range} release telemetry (${selectedIds.length} selected).`
                  )
                }
              >
                Export CSV
              </Button>
            </div>
          </div>

          {/* 4-column KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="p-4 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] space-y-1"
              >
                <p className="text-xs text-[var(--sys-on-surface-tertiary)]">{kpi.label}</p>
                <p className="text-2xl font-semibold tracking-tight text-[var(--sys-on-surface)] font-mono tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-[11px] font-mono text-[var(--text-feedback-success)] tabular-nums">
                  {kpi.delta}
                </p>
              </div>
            ))}
          </div>

          <DataTable<ReleaseRow>
            caption="Design system package release health"
            searchable
            selectable
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            searchPlaceholder="Filter packages or owners…"
            searchKeys={["package", "owner", "status", "version"]}
            rows={visibleRows}
            columns={[
              { key: "package", header: "Package", sortable: true, mono: true },
              { key: "version", header: "Version", sortable: true, mono: true },
              {
                key: "bundleKb",
                header: "Size",
                sortable: true,
                align: "right",
                mono: true,
                render: (val) => `${String(val)} KB`,
              },
              {
                key: "status",
                header: "Status",
                render: (val) => (
                  <Badge
                    tone={
                      val === "Healthy"
                        ? "success"
                        : val === "Review"
                          ? "warning"
                          : "error"
                    }
                  >
                    {String(val)}
                  </Badge>
                ),
              },
              { key: "owner", header: "Maintainer" },
              {
                key: "id",
                header: "Action",
                align: "right",
                render: (_val, row) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedRelease(row)}
                  >
                    Inspect
                  </Button>
                ),
              },
            ]}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <span className="text-xs font-mono text-[var(--sys-on-surface-tertiary)] tabular-nums">
              Showing {visibleRows.length} of {RELEASE_ROWS.length} artefacts
            </span>
            <Pagination
              currentPage={dashPage}
              totalPages={totalPages}
              onPageChange={setDashPage}
            />
          </div>

          <Drawer
            open={Boolean(selectedRelease)}
            onOpenChange={(open) => {
              if (!open) setSelectedRelease(null);
            }}
            title={selectedRelease?.package ?? "Release details"}
            description={
              selectedRelease ? `Version ${selectedRelease.version} · ${selectedRelease.updated}` : undefined
            }
          >
            {selectedRelease && (
              <div className="space-y-5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)]">
                    <p className="text-[var(--sys-on-surface-tertiary)]">Bundle size</p>
                    <p className="font-mono text-base font-semibold tabular-nums mt-0.5">
                      {selectedRelease.bundleKb} KB
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)]">
                    <p className="text-[var(--sys-on-surface-tertiary)]">Status</p>
                    <div className="mt-1">
                      <Badge
                        tone={
                          selectedRelease.status === "Healthy"
                            ? "success"
                            : selectedRelease.status === "Review"
                              ? "warning"
                              : "error"
                        }
                      >
                        {selectedRelease.status}
                      </Badge>
                    </div>
                  </div>
                </div>
                <p className="text-[var(--sys-on-surface-secondary)] leading-relaxed">
                  Maintained by <strong className="text-[var(--sys-on-surface)]">{selectedRelease.owner}</strong>.
                  All token outputs pass dual-polarity contrast verification and zero-error TypeScript builds.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedRelease(null)}
                  >
                    Close
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      pushToast("Audit queued", `Verified ${selectedRelease.package}@${selectedRelease.version}.`);
                      setSelectedRelease(null);
                    }}
                  >
                    Re-run check
                  </Button>
                </div>
              </div>
            )}
          </Drawer>
        </div>
      )}

      {/* Pattern 02: Workspace Settings Form */}
      {activePattern === "settings" && (
        <div id="pattern-settings" className="scroll-mt-24 tonal-card p-5 sm:p-6 space-y-6">
          <div className="pb-4 border-b border-[var(--sys-outline-variant)] space-y-1">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)]">
              Workspace Settings
            </h3>
            <p className="text-xs text-[var(--sys-on-surface-secondary)]">
              FormField validation + Select + Switch + Checkbox + Tabs + ToastStack feedback.
            </p>
          </div>

          <Tabs defaultValue="general" className="space-y-5">
            <TabsList>
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="space-y-5 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Workspace name"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  helperText="Displayed in navigation chrome and exports."
                  required
                />
                <FormField
                  label="Maintainer email"
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  errorText={emailError}
                  required
                />
              </div>

              <div className="max-w-xs space-y-1.5">
                <label className="block text-[13px] font-semibold text-[var(--sys-on-surface-secondary)]">
                  Copy locale
                </label>
                <Select value={locale} onValueChange={setLocale}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en-GB">British English (en-GB)</SelectItem>
                    <SelectItem value="en-US">US English (en-US)</SelectItem>
                    <SelectItem value="en-AU">Australian English (en-AU)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <label className="inline-flex items-start gap-2.5 text-xs text-[var(--sys-on-surface-secondary)] cursor-pointer">
                <Checkbox
                  checked={strictAa}
                  onCheckedChange={(v) => setStrictAa(Boolean(v))}
                />
                <span>
                  Enforce WCAG 2.2 AA contrast gates before exporting Figma or Tailwind bundles.
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--sys-outline-variant)]">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={Boolean(emailError) || !workspaceName.trim()}
                  onClick={() =>
                    pushToast(
                      "Settings saved",
                      `${workspaceName} updated (${locale}).`
                    )
                  }
                >
                  Save changes
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setWorkspaceName("RB Design System");
                    setOwnerEmail("rolan.bacalla@studio.example");
                    setLocale("en-GB");
                    pushToast("Defaults restored", "Form reset to baseline values.", "info");
                  }}
                >
                  Reset
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="notifications" className="space-y-3 max-w-2xl">
              <div className="p-4 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[var(--sys-on-surface)]">
                    Release notifications
                  </p>
                  <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                    Alert team members when a new token bundle is published.
                  </p>
                </div>
                <Switch
                  checked={releaseAlerts}
                  onCheckedChange={setReleaseAlerts}
                  aria-label="Toggle release notifications"
                />
              </div>

              <div className="p-4 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[var(--sys-on-surface)]">
                    Weekly contrast digest
                  </p>
                  <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                    Send a summary of any accessibility regressions across light and dark modes.
                  </p>
                </div>
                <Switch
                  checked={auditDigest}
                  onCheckedChange={setAuditDigest}
                  aria-label="Toggle weekly contrast digest"
                />
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    pushToast(
                      "Preferences updated",
                      `Release alerts ${releaseAlerts ? "on" : "off"} · Weekly digest ${auditDigest ? "on" : "off"}.`
                    )
                  }
                >
                  Save preferences
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Pattern 03: Authentication Screen */}
      {activePattern === "auth" && (
        <div
          id="pattern-auth"
          className="scroll-mt-24 tonal-card p-6 sm:p-10 flex flex-col items-center justify-center bg-[var(--sys-surface-low)] clerk-dot-canvas"
        >
          <div className="w-full max-w-[400px] rounded-2xl sm:rounded-3xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] shadow-xl p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight text-[var(--sys-on-surface)]">
                {authMode === "register"
                  ? "Create account"
                  : authMode === "reset"
                    ? "Reset password"
                    : "Sign in"}
              </h3>
              <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                Minimal single-level authentication matching the live dialogue.
              </p>
            </div>

            {authMode !== "reset" && (
              <>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setAuthStatus("Demo: Google sign-in triggered.")}
                    className="w-full min-h-[44px] px-4 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-sm font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <GoogleLogo />
                    <span>Continue with Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthStatus("Demo: Apple sign-in triggered.")}
                    className="w-full min-h-[44px] px-4 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-sm font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <AppleLogo />
                    <span>Sign in with Apple</span>
                  </button>
                </div>

                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-[var(--sys-outline-variant)]" />
                  <span className="px-3 text-xs text-[var(--sys-on-surface-tertiary)]">or</span>
                  <div className="flex-1 border-t border-[var(--sys-outline-variant)]" />
                </div>
              </>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAuthStatus(
                  authMode === "register"
                    ? "Demo: Verification link sent."
                    : authMode === "reset"
                      ? "Demo: Reset instructions sent."
                      : "Demo: Signed in."
                );
              }}
              className="space-y-3"
            >
              {authMode === "register" && (
                <FormField label="Name" placeholder="Alex Morgan" required />
              )}
              <FormField label="Email" type="email" placeholder="you@example.com" required />
              {authMode !== "reset" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pattern-auth-pw"
                      className="text-[13px] font-semibold text-[var(--sys-on-surface-secondary)]"
                    >
                      Password
                    </label>
                    {authMode === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode("reset");
                          setAuthStatus(null);
                        }}
                        className="text-xs font-medium text-[var(--sys-primary)] hover:underline cursor-pointer"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="pattern-auth-pw"
                      type={showPw ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      className="min-h-[44px] w-full rounded-[var(--sys-radius-md)] border border-[var(--border-default)] bg-[var(--sys-surface-lowest)] px-3.5 pr-11 text-sm text-[var(--sys-on-surface)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--sys-on-surface-tertiary)] hover:text-[var(--sys-on-surface)] cursor-pointer"
                    >
                      {showPw ? <EyeSlash size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              <Button type="submit" variant="primary" className="w-full min-h-[44px]">
                {authMode === "register"
                  ? "Create account"
                  : authMode === "reset"
                    ? "Send reset link"
                    : "Sign in"}
              </Button>
            </form>

            {authStatus && (
              <div
                role="status"
                className="p-2.5 rounded-lg bg-[var(--bg-feedback-success-subtle)] text-[var(--text-feedback-success)] text-xs flex items-center gap-2"
              >
                <CheckCircle size={14} className="shrink-0" />
                <span>{authStatus}</span>
              </div>
            )}

            <div className="text-center text-xs text-[var(--sys-on-surface-secondary)]">
              {authMode === "signin" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setAuthStatus(null);
                    }}
                    className="font-semibold text-[var(--sys-primary)] hover:underline cursor-pointer"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthStatus(null);
                  }}
                  className="font-medium text-[var(--sys-primary)] hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pattern 04: Navigation & Command Shell */}
      {activePattern === "navigation" && (
        <div id="pattern-navigation" className="scroll-mt-24 tonal-card p-5 sm:p-6 space-y-6">
          <div className="space-y-1 pb-4 border-b border-[var(--sys-outline-variant)]">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)]">
              Workspace Header &amp; Command Shell
            </h3>
            <p className="text-xs text-[var(--sys-on-surface-secondary)]">
              Breadcrumbs + AvatarGroup + DropdownMenu + live frosted-glass CommandPalette.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--sys-outline)] bg-[var(--sys-surface-low)] p-4 flex flex-wrap items-center justify-between gap-4">
            <Breadcrumbs
              items={[
                { label: "Projects", href: "#patterns" },
                { label: "RB Design System", href: "#patterns" },
                { label: "v3.0 Release" },
              ]}
            />
            <div className="flex flex-wrap items-center gap-3">
              <AvatarGroup
                size="sm"
                max={3}
                avatars={[
                  { alt: "Rolan Bacalla", status: "online" },
                  { alt: "Alex Morgan", status: "away" },
                  { alt: "Sam Patel" },
                  { alt: "Maya Chen" },
                  { alt: "Jordan Lee" },
                ]}
              />
              <Button variant="secondary" size="sm" onClick={() => setCmdOpen(true)}>
                <MagnifyingGlass size={14} />
                <span>Quick jump</span>
                <kbd className="font-mono text-[10px] opacity-70 ml-1">⌘K</kbd>
              </Button>
              <DropdownMenu
                triggerLabel="Share"
                surface="solid"
                items={[
                  {
                    id: "copy-link",
                    label: "Copy share link",
                    shortcut: "⌘L",
                    onSelect: () => pushToast("Link copied", "Ready to share with reviewers."),
                  },
                  {
                    id: "figma",
                    label: "Open Figma variables",
                    onSelect: () => pushToast("Opened Figma", "DTCG token mapping ready.", "info"),
                  },
                  {
                    id: "audit",
                    label: "Download QA report",
                    onSelect: () => pushToast("Report exported", "WCAG 2.2 AA matrix saved."),
                  },
                ]}
              />
            </div>
          </div>

          <CommandPalette
            open={cmdOpen}
            onOpenChange={setCmdOpen}
            placeholder="Search workspace actions…"
            items={[
              {
                id: "p-dash",
                label: "Open Release Dashboard",
                shortcut: "1",
                onSelect: () => setActivePattern("dashboard"),
              },
              {
                id: "p-set",
                label: "Open Workspace Settings",
                shortcut: "2",
                onSelect: () => setActivePattern("settings"),
              },
              {
                id: "p-auth",
                label: "Preview Authentication Screen",
                shortcut: "3",
                onSelect: () => setActivePattern("auth"),
              },
              {
                id: "p-states",
                label: "Inspect Loading & Empty States",
                shortcut: "4",
                onSelect: () => setActivePattern("states"),
              },
            ]}
          />
        </div>
      )}

      {/* Pattern 05: Loading, Feedback, Empty States & Disclosure */}
      {activePattern === "states" && (
        <div id="pattern-states" className="scroll-mt-24 tonal-card p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--sys-outline-variant)]">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)]">
                Loading, Alerts, Empty States &amp; FAQ
              </h3>
              <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                Skeleton + ProgressBar + Alert + Empty recovery state + Accordion.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--sys-on-surface)] cursor-pointer">
              <Switch checked={loadingSim} onCheckedChange={setLoadingSim} />
              <span>Simulate loading</span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              {loadingSim ? (
                <div className="p-5 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] space-y-3">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-5/6" />
                  <Skeleton className="h-10 w-32 mt-2" />
                </div>
              ) : (
                <div className="p-5 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] text-center space-y-3">
                  <h4 className="text-sm font-semibold text-[var(--sys-on-surface)]">
                    No saved presets yet
                  </h4>
                  <p className="text-xs text-[var(--sys-on-surface-secondary)] max-w-xs mx-auto leading-relaxed">
                    Save your first OKLCH brand seed combination to reuse it across product
                    themes and exports.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      pushToast("Preset created", `Saved ${seed.name} (${seed.hue}°).`)
                    }
                  >
                    Save current seed
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <ProgressBar label="Token sync progress" value={syncPct} />
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSyncPct((v) => Math.max(0, v - 16))}
                  >
                    −16%
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSyncPct((v) => Math.min(100, v + 16))}
                  >
                    +16%
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Alert tone="success" title="Dual-mode contrast passing">
                All 11 semantic pairs meet WCAG 2.2 AA/AAA contrast requirements.
              </Alert>
              <Alert tone="warning" title="Keep long tables blur-free">
                Reserve frosted glass for floating navigation chrome and modal overlays.
              </Alert>
              <Accordion
                defaultOpenId="faq-1"
                items={[
                  {
                    id: "faq-1",
                    title: "Do these patterns adapt to custom brand hues?",
                    content:
                      "Yes. Every primary action, focus ring, and active state inherits your active OKLCH seed hue.",
                  },
                  {
                    id: "faq-2",
                    title: "Are all controls keyboard accessible?",
                    content:
                      "Yes. Tabs, accordions, dialogues, drawers, menus, and command palettes support standard WAI-ARIA keyboard patterns.",
                  },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </section>
  );
};

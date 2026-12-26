"use client";

import React, { useState, useMemo, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { ComponentPortalClient } from "@/components/portal/component-portal-client";
import type { ComponentSlug } from "@/lib/component-registry";
import {
  COMPONENT_CATALOG,
  CATALOG_CATEGORIES,
  type CatalogCategory,
  type ComponentCatalogItem,
} from "@/lib/component-catalog";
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
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  Popover,
  PopoverTrigger,
  PopoverContent,
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogDescription,
  Drawer,
  DropdownMenu,
  CommandPalette,
  Accordion,
  Skeleton,
  ProgressBar,
  Avatar,
  AvatarGroup,
  Breadcrumbs,
  Pagination,
  DataTable,
} from "@antigravity/ui";
import {
  Cube,
  Check,
  Copy,
  MagnifyingGlass,
  ArrowUpRight,
  Lock,
  Terminal,
  Sliders,
} from "phosphor-react";
import { useToast } from "@/components/ui/toast-provider";
import { useAuth } from "@/components/auth/auth-provider";

const a11yAttrListeners = new Set<() => void>();

function notifyA11yAttrListeners() {
  a11yAttrListeners.forEach((listener) => listener());
}

function subscribeA11yAttrs(listener: () => void) {
  a11yAttrListeners.add(listener);
  return () => {
    a11yAttrListeners.delete(listener);
  };
}

function getHighContrastSnapshot() {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute("data-contrast") === "high";
}

function getReduceTransparencySnapshot() {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute("data-reduce-transparency") === "true";
}

function getServerFalse() {
  return false;
}

interface TokenMetricRow {
  id: string;
  token: string;
  layer: string;
  contrast: number;
  rendering: string;
  status: "Pass AAA" | "Pass AA" | "Divider";
}

const TOKEN_AUDIT_ROWS: TokenMetricRow[] = [
  {
    id: "1",
    token: "--sys-primary",
    layer: "Primary brand fill",
    contrast: 8.4,
    rendering: "Solid",
    status: "Pass AAA",
  },
  {
    id: "2",
    token: "--sys-surface-low",
    layer: "Standard content card",
    contrast: 14.2,
    rendering: "Solid",
    status: "Pass AAA",
  },
  {
    id: "3",
    token: ".liquid-glass-regular",
    layer: "Floating navigation & modals",
    contrast: 7.1,
    rendering: "Blurred",
    status: "Pass AAA",
  },
  {
    id: "4",
    token: "--sys-outline-variant",
    layer: "Subtle hairline divider",
    contrast: 1.6,
    rendering: "Solid",
    status: "Divider",
  },
];

interface ComponentsSectionProps {
  activeSpecSlug?: ComponentSlug | null;
  onSelectSpecSlug?: (slug: ComponentSlug | null) => void;
  onOpenPatterns?: () => void;
}

const LiveModulePreview: React.FC<{ id: string }> = ({ id }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [page, setPage] = useState(2);
  const [selectVal, setSelectVal] = useState("oklch");
  const [checkVal, setCheckVal] = useState(true);
  const [switchVal, setSwitchVal] = useState(true);
  const { showToast } = useToast();

  switch (id) {
    case "button":
      return (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="sm">
            Primary
          </Button>
          <Button variant="secondary" size="sm">
            Secondary
          </Button>
          <Button variant="ghost" size="sm">
            Ghost
          </Button>
          <Button variant="danger" size="sm">
            Delete
          </Button>
        </div>
      );
    case "form-field":
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Token prefix"
            defaultValue="sys-color"
            helperText="Used across exported CSS variables."
          />
          <FormField
            label="Contrast floor"
            defaultValue="2.1:1"
            errorText="Minimum WCAG AA ratio is 4.5:1."
          />
        </div>
      );
    case "controls":
      return (
        <TooltipProvider delayDuration={150}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--sys-on-surface)] cursor-pointer">
                <Checkbox
                  checked={checkVal}
                  onCheckedChange={(v) => setCheckVal(Boolean(v))}
                />
                <span>Include dark mode</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--sys-on-surface)] cursor-pointer">
                <Switch checked={switchVal} onCheckedChange={setSwitchVal} />
                <span>Auto contrast</span>
              </label>
              <Select value={selectVal} onValueChange={setSelectVal}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="oklch">OKLCH</SelectItem>
                  <SelectItem value="hex">Hex</SelectItem>
                  <SelectItem value="hsl">HSL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Tabs defaultValue="tokens" className="w-full max-w-sm">
                <TabsList>
                  <TabsTrigger value="tokens">Tokens</TabsTrigger>
                  <TabsTrigger value="css">CSS</TabsTrigger>
                </TabsList>
                <TabsContent value="tokens" className="pt-2 text-xs text-[var(--sys-on-surface-secondary)]">
                  Tier-2 semantic variables react live to brand presets.
                </TabsContent>
                <TabsContent value="css" className="pt-2 text-xs font-mono text-[var(--sys-on-surface-secondary)]">
                  --sys-primary: oklch(0.77 0.152 258);
                </TabsContent>
              </Tabs>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="secondary" size="sm">
                    Hover tooltip
                  </Button>
                </TooltipTrigger>
                <TooltipContent>WCAG 2.2 AA accessible hint</TooltipContent>
              </Tooltip>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="secondary" size="sm">
                    Open popover
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <p className="text-xs font-semibold mb-1">Token note</p>
                  <p className="text-xs text-[var(--sys-on-surface-secondary)]">
                    Popovers anchor relative to their trigger and dismiss on Escape.
                  </p>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </TooltipProvider>
      );
    case "badge-alert":
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="accent">Accent</Badge>
            <Badge tone="success">Pass AAA</Badge>
            <Badge tone="warning">Warning</Badge>
            <Badge tone="error">Error</Badge>
          </div>
          <Alert tone="info" title="Semantic surface note">
            Every alert pairs a text role with a matching border and live region role.
          </Alert>
        </div>
      );
    case "toast":
      return (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => showToast("Token export copied to clipboard")}
          >
            Trigger success toast
          </Button>
          <span className="text-xs text-[var(--sys-on-surface-tertiary)]">
            Uses polite aria-live announcements on frosted glass.
          </span>
        </div>
      );
    case "skeleton-progress":
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="space-y-3">
            <ProgressBar label="Bundle verification" value={84} />
            <ProgressBar label="Syncing tokens" indeterminate />
          </div>
        </div>
      );
    case "dialog":
      return (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary" size="sm">
              Open interactive dialogue
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Confirm token publish</DialogTitle>
            <DialogDescription>
              This Radix-backed dialogue traps Tab focus and restores focus when dismissed with
              Escape.
            </DialogDescription>
            <div className="mt-5 flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="secondary" size="sm">
                  Cancel
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="primary" size="sm">
                  Publish
                </Button>
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      );
    case "drawer":
      return (
        <>
          <Button variant="secondary" size="sm" onClick={() => setDrawerOpen(true)}>
            Open right drawer
          </Button>
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title="Token inspector"
            description="Press Escape or click outside to close."
            side="right"
          >
            <div className="space-y-3 text-xs text-[var(--sys-on-surface-secondary)]">
              <p>
                Slide-over sheets preserve primary page context for inspection panels and
                secondary workflows.
              </p>
              <Button variant="primary" size="sm" onClick={() => setDrawerOpen(false)}>
                Done
              </Button>
            </div>
          </Drawer>
        </>
      );
    case "command-palette":
      return (
        <>
          <Button variant="secondary" size="sm" onClick={() => setCmdOpen(true)}>
            Launch Command Palette
          </Button>
          <CommandPalette
            open={cmdOpen}
            onOpenChange={setCmdOpen}
            placeholder="Filter sample actions…"
            items={[
              {
                id: "copy-css",
                label: "Copy OKLCH CSS seed",
                shortcut: "⌘C",
                onSelect: () => showToast("Copied OKLCH CSS seed"),
              },
              {
                id: "open-wcag",
                label: "Run WCAG contrast audit",
                shortcut: "G A",
                onSelect: () => showToast("Contrast audit ready"),
              },
              {
                id: "export-figma",
                label: "Download Figma DTCG JSON",
                onSelect: () => showToast("Export queued"),
              },
            ]}
          />
        </>
      );
    case "dropdown-menu":
      return (
        <div className="flex items-center gap-3">
          <DropdownMenu
            triggerLabel="Actions"
            surface="solid"
            items={[
              {
                id: "dup",
                label: "Duplicate preset",
                shortcut: "⌘D",
                onSelect: () => showToast("Preset duplicated"),
              },
              {
                id: "export",
                label: "Export tokens",
                onSelect: () => showToast("Tokens exported"),
              },
              {
                id: "archive",
                label: "Archive (locked)",
                disabled: true,
                onSelect: () => {},
              },
            ]}
          />
          <span className="text-xs text-[var(--sys-on-surface-tertiary)]">
            Supports ArrowUp/Down, Enter, and Escape.
          </span>
        </div>
      );
    case "navigation":
      return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Breadcrumbs
            items={[
              { label: "Library", href: "#components" },
              { label: "Navigation" },
              { label: "Pagination" },
            ]}
          />
          <Pagination currentPage={page} totalPages={4} onPageChange={setPage} />
        </div>
      );
    case "data-table":
      return (
        <DataTable<TokenMetricRow>
          searchable
          selectable
          searchPlaceholder="Filter tokens…"
          searchKeys={["token", "layer", "status"]}
          columns={[
            { key: "token", header: "Token", sortable: true, mono: true },
            { key: "layer", header: "Role" },
            {
              key: "contrast",
              header: "Contrast",
              sortable: true,
              align: "right",
              mono: true,
              render: (val) => `${String(val)}:1`,
            },
            {
              key: "status",
              header: "Status",
              align: "right",
              render: (val) => (
                <Badge tone={val === "Divider" ? "neutral" : "success"}>
                  {String(val)}
                </Badge>
              ),
            },
          ]}
          rows={TOKEN_AUDIT_ROWS}
        />
      );
    case "avatar":
      return (
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <Avatar alt="Rolan Bacalla" size="md" status="online" />
            <Avatar alt="Alex Morgan" size="md" status="away" />
            <Avatar alt="Sam Patel" size="md" status="busy" />
          </div>
          <AvatarGroup
            max={3}
            avatars={[
              { alt: "Rolan Bacalla", status: "online" },
              { alt: "Alex Morgan" },
              { alt: "Sam Patel" },
              { alt: "Maya Chen" },
              { alt: "Jordan Lee" },
            ]}
          />
        </div>
      );
    case "accordion":
      return (
        <Accordion
          defaultOpenId="a1"
          items={[
            {
              id: "a1",
              title: "Why use semantic tokens instead of hex codes?",
              content:
                "Semantic roles flip cleanly between light and dark polarity while staying aligned with brand seed presets.",
            },
            {
              id: "a2",
              title: "Does Accordion respect reduced motion?",
              content:
                "Yes. Transitions opt out cleanly under prefers-reduced-motion: reduce.",
            },
          ]}
        />
      );
    default:
      return null;
  }
};

export const ComponentsSection: React.FC<ComponentsSectionProps> = ({
  activeSpecSlug: controlledSlug,
  onSelectSpecSlug,
  onOpenPatterns,
}) => {
  const [internalSlug, setInternalSlug] = useState<ComponentSlug | null>(null);
  const activeSpecSlug = controlledSlug !== undefined ? controlledSlug : internalSlug;
  const setActiveSpecSlug = (slug: ComponentSlug | null) => {
    if (onSelectSpecSlug) {
      onSelectSpecSlug(slug);
    } else {
      setInternalSlug(slug);
    }
  };

  const [category, setCategory] = useState<CatalogCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string>("button");
  const [sliderValue, setSliderValue] = useState(72);
  const [morphActive, setMorphActive] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const highContrast = useSyncExternalStore(
    subscribeA11yAttrs,
    getHighContrastSnapshot,
    getServerFalse
  );
  const reduceTransparency = useSyncExternalStore(
    subscribeA11yAttrs,
    getReduceTransparencySnapshot,
    getServerFalse
  );

  const { showToast } = useToast();
  const { canCopySnippets, user, openAuthModal, logAuditEvent } = useAuth();

  const handleToggleHighContrast = () => {
    const next = !highContrast;
    if (next) {
      document.documentElement.setAttribute("data-contrast", "high");
      showToast("High-contrast mode enabled across the workbench");
    } else {
      document.documentElement.removeAttribute("data-contrast");
      showToast("Standard contrast restored");
    }
    notifyA11yAttrListeners();
  };

  const handleToggleReduceTransparency = () => {
    const next = !reduceTransparency;
    if (next) {
      document.documentElement.setAttribute("data-reduce-transparency", "true");
      showToast("Reduced transparency enabled — glass surfaces are now solid");
    } else {
      document.documentElement.removeAttribute("data-reduce-transparency");
      showToast("Liquid glass transparency restored");
    }
    notifyA11yAttrListeners();
  };

  const copyCommand = (id: string, cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedId(`cli-${id}`);
    showToast(`Copied: ${cmd}`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copySnippet = (id: string, text: string) => {
    if (!canCopySnippets) {
      if (user?.emailVerified) {
        void logAuditEvent("blocked_export_attempt", `Component snippet: ${id}`);
      }
      openAuthModal(
        "Component TSX source snippets unlock for approved reviewers. Sign in or submit a brief access request to continue."
      );
      return;
    }
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    void logAuditEvent("export_copy", `Component snippet: ${id}`);
    showToast("Copied component snippet to clipboard");
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((item) => {
      const matchCategory = category === "All" || item.category === category;
      if (!matchCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.exports.some((ex) => ex.toLowerCase().includes(q))
      );
    });
  }, [category, searchQuery]);

  const handleOpenSpec = (item: ComponentCatalogItem) => {
    if (!item.specSlug) return;
    setActiveSpecSlug(item.specSlug);
    window.setTimeout(() => {
      document.getElementById("inline-component-spec")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 60);
  };

  return (
    <section id="components" className="live-seed-scope scroll-mt-24 space-y-10">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--sys-outline-variant)]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--sys-primary)]">
            Library / Components
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[var(--sys-on-surface)]">
            Components &amp; API Reference
          </h2>
          <p className="text-sm text-[var(--sys-on-surface-secondary)] max-w-2xl leading-relaxed">
            Every preview below renders directly from <code className="font-mono text-xs">@antigravity/ui</code>,
            adapting live to your selected OKLCH brand seed and light/dark mode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono text-[var(--sys-on-surface-tertiary)] inline-flex items-center gap-1.5">
            <Cube size={15} className="text-[var(--sys-primary)]" />
            {COMPONENT_CATALOG.length} modules · {CATALOG_CATEGORIES.length - 1} categories
          </span>
          {onOpenPatterns && (
            <Button variant="secondary" size="sm" onClick={onOpenPatterns}>
              <span>View Patterns &amp; Examples</span>
              <ArrowUpRight size={14} />
            </Button>
          )}
        </div>
      </div>

      {/* Live Quick-Check Workbench (Buttons + Global Accessibility Controls) */}
      <div id="comp-buttons" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 tonal-card p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sys-outline-variant)] pb-3.5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-primary)]">
                Actions
              </p>
              <h3 className="text-base font-semibold text-[var(--sys-on-surface)]">
                Real <code className="font-mono text-sm">Button</code> Primitives &amp; Shape Morph
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                copySnippet(
                  "btn",
                  COMPONENT_CATALOG[0].usage
                )
              }
              className="text-xs font-medium text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              {!canCopySnippets ? (
                <>
                  <Lock size={13} className="text-[var(--sys-primary)]" />
                  <span>Code locked</span>
                </>
              ) : copiedId === "btn" ? (
                <>
                  <Check size={13} className="text-[var(--text-feedback-success)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy snippet</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary Action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Destructive</Button>
          </div>

          <div className="p-4 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[var(--sys-on-surface)]">
                Active Corner Morph
              </div>
              <div className="text-[11px] text-[var(--sys-on-surface-secondary)]">
                Press and hold any button above, or toggle between resting and pill geometry.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMorphActive(!morphActive)}
              style={{
                borderRadius: morphActive ? "9999px" : "12px",
                transition: "all 280ms var(--ease-spatial-spring)",
              }}
              className={cn(
                "min-h-[40px] px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer",
                morphActive
                  ? "bg-[var(--sys-primary)] text-[var(--sys-on-primary)]"
                  : "bg-[var(--sys-surface-lowest)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)]"
              )}
            >
              {morphActive ? "Pill active" : "Morph shape"}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 tonal-card p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--sys-outline-variant)] pb-3.5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-primary)]">
                Live Workbench Controls
              </p>
              <h3 className="text-base font-semibold text-[var(--sys-on-surface)]">
                Global Contrast, Transparency &amp; Range
              </h3>
            </div>
            <Sliders size={16} className="text-[var(--sys-primary)] shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[var(--sys-on-surface)]">
                  High Contrast
                </div>
                <div className="text-[11px] text-[var(--sys-on-surface-secondary)]">
                  {highContrast ? "Boosted contrast active" : "Standard AA/AAA polarity"}
                </div>
              </div>
              <Switch
                checked={highContrast}
                onCheckedChange={handleToggleHighContrast}
                aria-label="Toggle high contrast"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)] flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[var(--sys-on-surface)]">
                  Reduce Transparency
                </div>
                <div className="text-[11px] text-[var(--sys-on-surface-secondary)]">
                  {reduceTransparency ? "Solid surfaces active" : "Frosted glass enabled"}
                </div>
              </div>
              <Switch
                checked={reduceTransparency}
                onCheckedChange={handleToggleReduceTransparency}
                aria-label="Toggle reduce transparency"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--sys-on-surface-secondary)] font-medium">
                Value Slider
              </span>
              <span className="font-mono font-semibold text-[var(--sys-primary)] tabular-nums">
                {sliderValue}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderValue}
              onChange={(e) => setSliderValue(Number(e.target.value))}
              className="precision-slider"
              aria-label="Value Slider"
            />
          </div>
        </div>
      </div>

      {/* Full @antigravity/ui Module Catalogue (14 Modules) */}
      <div id="comp-catalog" className="scroll-mt-24 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)]">
              Full Package Catalogue
            </h3>
            <p className="text-xs text-[var(--sys-on-surface-secondary)]">
              Search and inspect every module shipped in <code className="font-mono">@antigravity/ui</code>, including live previews, CLI install commands, and Props tables.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <MagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sys-on-surface-tertiary)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter components or exports…"
              aria-label="Filter components or exports"
              className="w-full min-h-[40px] pl-9 pr-3 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] text-xs text-[var(--sys-on-surface)] placeholder:text-[var(--sys-on-surface-tertiary)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Component categories"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATALOG_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={cn(
                  "min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                  active
                    ? "bg-[var(--sys-primary)] text-[var(--sys-on-primary)] font-semibold"
                    : "bg-[var(--sys-surface-low)] text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)] border border-[var(--sys-outline-variant)]"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Expandable Module Cards */}
        <div className="space-y-3">
          {filteredCatalog.length === 0 ? (
            <div className="tonal-card p-8 text-center text-xs text-[var(--sys-on-surface-secondary)]">
              No components match &ldquo;{searchQuery}&rdquo;. Try clearing your filter.
            </div>
          ) : (
            filteredCatalog.map((item) => {
              const isOpen = expandedId === item.id;
              return (
                <article
                  key={item.id}
                  id={`comp-${item.id}`}
                  className="tonal-card overflow-hidden scroll-mt-24"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? "" : item.id)}
                    className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[var(--sys-surface-low)]/70 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sys-primary)]"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <h4 className="text-sm font-semibold text-[var(--sys-on-surface)]">
                          {item.name}
                        </h4>
                        <span className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)]">
                          {item.category}
                        </span>
                        <span aria-hidden="true" className="text-[var(--sys-on-surface-tertiary)]">
                          ·
                        </span>
                        <span className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)]">
                          {item.zLayer}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed max-w-3xl">
                        {item.description}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[var(--sys-primary)] shrink-0 whitespace-nowrap">
                      {isOpen ? "Hide details −" : "Preview & API +"}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[var(--sys-outline-variant)] space-y-5">
                      {/* Live Rendered Primitive */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
                            Live Preview
                          </span>
                          <span className="text-[11px] text-[var(--sys-on-surface-secondary)]">
                            {item.a11ySummary}
                          </span>
                        </div>
                        <div className="p-4 sm:p-5 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)]">
                          <LiveModulePreview id={item.id} />
                        </div>
                      </div>

                      {/* CLI Command + Actions */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[var(--sys-surface-low)] border border-[var(--sys-outline-variant)]">
                        <div className="flex items-center gap-2 min-w-0 font-mono text-xs text-[var(--sys-on-surface)]">
                          <Terminal size={14} className="text-[var(--sys-primary)] shrink-0" />
                          <code className="truncate">{item.cliCommand}</code>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyCommand(item.id, item.cliCommand)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] text-xs font-medium text-[var(--sys-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--sys-surface-high)] cursor-pointer"
                          >
                            {copiedId === `cli-${item.id}` ? (
                              <>
                                <Check size={12} className="text-[var(--text-feedback-success)]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy CLI</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => copySnippet(item.id, item.usage)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] text-xs font-medium text-[var(--sys-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--sys-surface-high)] cursor-pointer"
                          >
                            {!canCopySnippets ? (
                              <>
                                <Lock size={12} className="text-[var(--sys-primary)]" />
                                <span>TSX Locked</span>
                              </>
                            ) : copiedId === item.id ? (
                              <>
                                <Check size={12} className="text-[var(--text-feedback-success)]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy Usage</span>
                              </>
                            )}
                          </button>
                          {item.specSlug && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleOpenSpec(item)}
                            >
                              <span>Full Spec</span>
                              <ArrowUpRight size={13} />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Exports + Props / API Table */}
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sys-on-surface-tertiary)]">
                            Props &amp; API Reference
                          </span>
                          <span className="text-[11px] font-mono text-[var(--sys-on-surface-secondary)]">
                            Exports: {item.exports.join(", ")}
                          </span>
                        </div>
                        <div className="overflow-x-auto rounded-xl border border-[var(--sys-outline-variant)]">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-[var(--sys-surface-low)] border-b border-[var(--sys-outline-variant)] text-[11px] font-semibold text-[var(--sys-on-surface-tertiary)]">
                              <tr>
                                <th className="py-2.5 px-3.5">Prop</th>
                                <th className="py-2.5 px-3.5">Type</th>
                                <th className="py-2.5 px-3.5">Default</th>
                                <th className="py-2.5 px-3.5">Description</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--sys-outline-variant)]">
                              {item.props.map((prop) => (
                                <tr key={prop.name}>
                                  <td className="py-2.5 px-3.5 font-mono font-semibold text-[var(--sys-primary)] whitespace-nowrap">
                                    {prop.name}
                                    {prop.required && (
                                      <span className="ml-1 text-[var(--text-feedback-error)]" title="Required">
                                        *
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3.5 font-mono text-[11px] text-[var(--sys-on-surface)]">
                                    {prop.type}
                                  </td>
                                  <td className="py-2.5 px-3.5 font-mono text-[11px] text-[var(--sys-on-surface-tertiary)] whitespace-nowrap">
                                    {prop.defaultValue}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-[var(--sys-on-surface-secondary)] min-w-[200px]">
                                    {prop.description}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Deep-Link Interactive Component Guides */}
      <div id="comp-specs" className="scroll-mt-24 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[var(--sys-outline-variant)]">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--sys-on-surface)]">
              Deep-Dive Interactive Specs
            </h3>
            <p className="text-xs text-[var(--sys-on-surface-secondary)]">
              Inspect anatomy slots, keyboard maps, 6-state matrices, and token lineage.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(
            [
              {
                slug: "form-field",
                title: "Form Field",
                meta: "Forms · 6 states",
                desc: "Labelled text input with focus rings and polite validation feedback.",
              },
              {
                slug: "modal-dialog",
                title: "Modal Dialogue",
                meta: "Overlays · FocusScope",
                desc: "Focus-trapped modal with Escape dismissal and return focus.",
              },
              {
                slug: "data-table",
                title: "Data Table",
                meta: "Data · Sortable",
                desc: "Searchable table with aria-sort headers and tabular numerals.",
              },
              {
                slug: "button",
                title: "Action Button",
                meta: "Actions · 40px+",
                desc: "Shape-morphing triggers across primary, secondary, and danger tones.",
              },
            ] as const
          ).map((item) => {
            const isSelected = activeSpecSlug === item.slug;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => setActiveSpecSlug(item.slug)}
                className={cn(
                  "group tonal-card text-left p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[var(--sys-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-primary)]",
                  isSelected && "border-[var(--sys-primary)] ring-1 ring-[var(--sys-primary)]/40"
                )}
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono text-[var(--sys-on-surface-tertiary)]">
                    {item.meta}
                  </p>
                  <div className="text-sm font-semibold text-[var(--sys-on-surface)] group-hover:text-[var(--sys-primary)] transition-colors">
                    {item.title}
                  </div>
                  <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[var(--sys-primary)] inline-flex items-center gap-1">
                  {isSelected ? "Viewing spec" : "Open guide"}
                  <ArrowUpRight size={13} />
                </span>
              </button>
            );
          })}
        </div>

        {activeSpecSlug && (
          <div id="inline-component-spec" className="pt-2 scroll-mt-24">
            <ComponentPortalClient
              initialSlug={activeSpecSlug}
              embedded={true}
              onSelectSlug={(slug) => setActiveSpecSlug(slug)}
              onClose={() => setActiveSpecSlug(null)}
            />
          </div>
        )}
      </div>
    </section>
  );
};

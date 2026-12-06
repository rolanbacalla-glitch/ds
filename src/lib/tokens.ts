export interface SeedConfig {
  name: string;
  hue: number;
  chroma: number;
  secondaryHue: number;
  tertiaryHue: number;
  neutralChroma: number;
  radiusScale: number;
}

export const SEED_PRESETS: SeedConfig[] = [
  {
    name: "Cobalt Obsidian",
    hue: 258,
    chroma: 0.19,
    secondaryHue: 215,
    tertiaryHue: 162,
    neutralChroma: 0.012,
    radiusScale: 1,
  },
  {
    name: "Monochrome Swiss",
    hue: 250,
    chroma: 0.02,
    secondaryHue: 250,
    tertiaryHue: 160,
    neutralChroma: 0.003,
    radiusScale: 0.5,
  },
  {
    name: "Emerald Bio-Lab",
    hue: 156,
    chroma: 0.17,
    secondaryHue: 192,
    tertiaryHue: 84,
    neutralChroma: 0.014,
    radiusScale: 1,
  },
  {
    name: "Solar Kinetic",
    hue: 48,
    chroma: 0.18,
    secondaryHue: 24,
    tertiaryHue: 265,
    neutralChroma: 0.012,
    radiusScale: 1.25,
  },
  {
    name: "Crimson Signal",
    hue: 18,
    chroma: 0.21,
    secondaryHue: 342,
    tertiaryHue: 225,
    neutralChroma: 0.01,
    radiusScale: 0.75,
  },
];

export const TONAL_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100] as const;

export interface TonalStop {
  tone: number;
  lightness: number;
  chromaFactor: number;
  oklch: string;
  recommendedText: "light" | "dark";
  contrastVsDarkCanvas: string;
  contrastVsLightCanvas: string;
}

export function computeTonalScale(hue: number, baseChroma: number): TonalStop[] {
  const stepMap: { tone: number; l: number; cf: number }[] = [
    { tone: 0, l: 0.0, cf: 0.0 },
    { tone: 10, l: 0.2, cf: 0.65 },
    { tone: 20, l: 0.29, cf: 0.8 },
    { tone: 30, l: 0.38, cf: 0.92 },
    { tone: 40, l: 0.49, cf: 1.0 },
    { tone: 50, l: 0.59, cf: 1.0 },
    { tone: 60, l: 0.68, cf: 0.95 },
    { tone: 70, l: 0.77, cf: 0.8 },
    { tone: 80, l: 0.85, cf: 0.58 },
    { tone: 90, l: 0.92, cf: 0.32 },
    { tone: 95, l: 0.96, cf: 0.16 },
    { tone: 99, l: 0.99, cf: 0.05 },
    { tone: 100, l: 1.0, cf: 0.0 },
  ];

  return stepMap.map(({ tone, l, cf }) => {
    const c = Number((baseChroma * cf).toFixed(3));
    const oklch = `oklch(${l.toFixed(2)} ${c} ${hue})`;
    // Approximate relative luminance from OKLCH L (L^3 in Oklab)
    const relLum = Math.pow(l, 3);
    const darkCanvasLum = Math.pow(0.135, 3);
    const lightCanvasLum = Math.pow(0.985, 3);

    const ratioDark =
      (Math.max(relLum, darkCanvasLum) + 0.05) / (Math.min(relLum, darkCanvasLum) + 0.05);
    const ratioLight =
      (Math.max(relLum, lightCanvasLum) + 0.05) / (Math.min(relLum, lightCanvasLum) + 0.05);

    return {
      tone,
      lightness: l,
      chromaFactor: cf,
      oklch,
      recommendedText: l > 0.62 ? "dark" : "light",
      contrastVsDarkCanvas: `${ratioDark.toFixed(1)}:1`,
      contrastVsLightCanvas: `${ratioLight.toFixed(1)}:1`,
    };
  });
}

/* ============================================================================
   WCAG 2.2 Perceptual Contrast Engine (Exact OKLCH / sRGB Relative Luminance)
   ============================================================================ */

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Converts OKLCH (L in [0,1], C >= 0, H in degrees) to linear sRGB via Björn Ottosson's Oklab matrices.
 */
export function oklchToLinearSrgb(l: number, c: number, hDeg: number): [number, number, number] {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const r = clamp01(+4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3);
  const g = clamp01(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3);
  const bl = clamp01(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3);

  return [r, g, bl];
}

export function relativeLuminanceFromOklch(l: number, c: number, hDeg: number): number {
  const [r, g, b] = oklchToLinearSrgb(l, c, hDeg);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function relativeLuminanceFromHex(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function parseCssColorToLuminance(colour: string): number {
  const trimmed = colour.trim();
  if (trimmed.startsWith("#")) {
    return relativeLuminanceFromHex(trimmed);
  }
  const oklchMatch = trimmed.match(
    /^oklch\(\s*([0-9.]+%?)\s+([0-9.]+)\s+([0-9.]+)(?:deg)?\s*\)$/i
  );
  if (oklchMatch) {
    const rawL = oklchMatch[1];
    const l = rawL.endsWith("%") ? parseFloat(rawL) / 100 : parseFloat(rawL);
    const c = parseFloat(oklchMatch[2]);
    const h = parseFloat(oklchMatch[3]);
    return relativeLuminanceFromOklch(l, c, h);
  }
  return 0;
}

export function computeWcagContrast(fgColour: string, bgColour: string): number {
  const l1 = parseCssColorToLuminance(fgColour);
  const l2 = parseCssColorToLuminance(bgColour);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Number(ratio.toFixed(2));
}

export interface LiveContrastPair {
  id: string;
  pair: string;
  tokens: string;
  criterion: string;
  minRatio: number;
  thresholdLabel: string;
  lightFg: string;
  lightBg: string;
  darkFg: string;
  darkBg: string;
  lightRatio: number;
  darkRatio: number;
  lightPass: boolean;
  darkPass: boolean;
}

export function computeLiveContrastPairs(seed: SeedConfig): LiveContrastPair[] {
  const h = seed.hue;
  const c = seed.chroma;
  const nc = seed.neutralChroma;

  // Live OKLCH semantic tokens mirroring globals.css & tokens.ts
  const lightCanvas = `oklch(0.985 ${nc.toFixed(4)} ${h})`;
  const lightRecessed = `oklch(0.996 ${(nc * 0.4).toFixed(4)} ${h})`;
  const lightPrimary = `oklch(0.49 ${c.toFixed(3)} ${h})`;
  const lightOnPrimary = "oklch(1.00 0 0)";
  const lightTextPrimary = `oklch(0.16 ${(nc * 1.4).toFixed(4)} ${h})`;
  const lightTextSecondary = `oklch(0.39 ${(nc * 1.1).toFixed(4)} ${h})`;
  const lightTextMuted = `oklch(0.48 ${(nc * 0.8).toFixed(4)} ${h})`;
  const lightBorderDefault = `oklch(0.55 ${(nc * 0.9).toFixed(4)} ${h})`;

  const darkCanvas = `oklch(0.135 ${nc.toFixed(4)} ${h})`;
  const darkRecessed = `oklch(0.110 ${nc.toFixed(4)} ${h})`;
  const darkPrimary = `oklch(0.77 ${(c * 0.8).toFixed(3)} ${h})`;
  const darkOnPrimary = `oklch(0.20 ${(c * 0.65).toFixed(3)} ${h})`;
  const darkTextPrimary = `oklch(0.95 ${(nc * 0.5).toFixed(4)} ${h})`;
  const darkTextSecondary = `oklch(0.76 ${(nc * 0.8).toFixed(4)} ${h})`;
  const darkTextMuted = `oklch(0.66 ${(nc * 0.8).toFixed(4)} ${h})`;
  const darkBorderDefault = `oklch(0.58 ${(nc * 0.9).toFixed(4)} ${h})`;

  // Compiled semantic feedback colours from tokens/semantic.{light,dark}.json
  const lightError = "#b91c1c";
  const lightErrorBg = "#fef2f2";
  const lightSuccess = "#15803d";
  const lightWarning = "#a16207";

  const darkError = "#fca5a5";
  const darkErrorBg = "#450a0a";
  const darkSuccess = "#4ade80";
  const darkWarning = "#facc15";

  const defs: Array<{
    id: string;
    pair: string;
    tokens: string;
    criterion: string;
    minRatio: number;
    lightFg: string;
    lightBg: string;
    darkFg: string;
    darkBg: string;
  }> = [
    {
      id: "body-canvas",
      pair: "Primary Body Ink on Base Canvas",
      tokens: "--sys-on-surface / --sys-surface-canvas",
      criterion: "SC 1.4.3 (AA/AAA)",
      minRatio: 4.5,
      lightFg: lightTextPrimary,
      lightBg: lightCanvas,
      darkFg: darkTextPrimary,
      darkBg: darkCanvas,
    },
    {
      id: "secondary-canvas",
      pair: "Secondary Label Ink on Base Canvas",
      tokens: "--sys-on-surface-secondary / --sys-surface-canvas",
      criterion: "SC 1.4.3 (AA/AAA)",
      minRatio: 4.5,
      lightFg: lightTextSecondary,
      lightBg: lightCanvas,
      darkFg: darkTextSecondary,
      darkBg: darkCanvas,
    },
    {
      id: "muted-canvas",
      pair: "Muted Helper Ink on Base Canvas",
      tokens: "--sys-on-surface-tertiary / --sys-surface-canvas",
      criterion: "SC 1.4.3 (AA)",
      minRatio: 4.5,
      lightFg: lightTextMuted,
      lightBg: lightCanvas,
      darkFg: darkTextMuted,
      darkBg: darkCanvas,
    },
    {
      id: "body-recessed",
      pair: "Primary Body Ink on Recessed Input Well",
      tokens: "--sys-on-surface / --sys-surface-lowest",
      criterion: "SC 1.4.3 (AAA)",
      minRatio: 4.5,
      lightFg: lightTextPrimary,
      lightBg: lightRecessed,
      darkFg: darkTextPrimary,
      darkBg: darkRecessed,
    },
    {
      id: "button-primary",
      pair: "Button Label on Primary Action",
      tokens: "--sys-on-primary / --sys-primary",
      criterion: "SC 1.4.3 (AA)",
      minRatio: 4.5,
      lightFg: lightOnPrimary,
      lightBg: lightPrimary,
      darkFg: darkOnPrimary,
      darkBg: darkPrimary,
    },
    {
      id: "error-canvas",
      pair: "Validation Error Ink on Base Canvas",
      tokens: "--text-feedback-error / --sys-surface-canvas",
      criterion: "SC 1.4.3 / 3.3.1",
      minRatio: 4.5,
      lightFg: lightError,
      lightBg: lightCanvas,
      darkFg: darkError,
      darkBg: darkCanvas,
    },
    {
      id: "error-banner",
      pair: "Validation Error Ink on Subtle Banner",
      tokens: "--text-feedback-error / --bg-feedback-error-subtle",
      criterion: "SC 1.4.3 / 3.3.1",
      minRatio: 4.5,
      lightFg: lightError,
      lightBg: lightErrorBg,
      darkFg: darkError,
      darkBg: darkErrorBg,
    },
    {
      id: "success-canvas",
      pair: "Success Status Ink on Base Canvas",
      tokens: "--text-feedback-success / --sys-surface-canvas",
      criterion: "SC 1.4.3 (AA)",
      minRatio: 4.5,
      lightFg: lightSuccess,
      lightBg: lightCanvas,
      darkFg: darkSuccess,
      darkBg: darkCanvas,
    },
    {
      id: "warning-canvas",
      pair: "Warning Status Ink on Base Canvas",
      tokens: "--text-feedback-warning / --sys-surface-canvas",
      criterion: "SC 1.4.3 (AA)",
      minRatio: 4.5,
      lightFg: lightWarning,
      lightBg: lightCanvas,
      darkFg: darkWarning,
      darkBg: darkCanvas,
    },
    {
      id: "focus-canvas",
      pair: "Focus-Visible Ring on Base Canvas",
      tokens: "--border-focus-ring / --sys-surface-canvas",
      criterion: "SC 2.4.11 Focus",
      minRatio: 3.0,
      lightFg: lightPrimary,
      lightBg: lightCanvas,
      darkFg: darkPrimary,
      darkBg: darkCanvas,
    },
    {
      id: "border-recessed",
      pair: "Control Border on Recessed Well",
      tokens: "--border-default / --sys-surface-lowest",
      criterion: "SC 1.4.11 UI",
      minRatio: 3.0,
      lightFg: lightBorderDefault,
      lightBg: lightRecessed,
      darkFg: darkBorderDefault,
      darkBg: darkRecessed,
    },
  ];

  return defs.map((d) => {
    const lightRatio = computeWcagContrast(d.lightFg, d.lightBg);
    const darkRatio = computeWcagContrast(d.darkFg, d.darkBg);
    return {
      ...d,
      thresholdLabel: `>= ${d.minRatio.toFixed(1)}:1`,
      lightRatio,
      darkRatio,
      lightPass: lightRatio >= d.minRatio,
      darkPass: darkRatio >= d.minRatio,
    };
  });
}

export interface ContrastSwatchOption {
  id: string;
  label: string;
  token: string;
  colour: string;
}

export function getContrastSandboxSwatches(
  seed: SeedConfig,
  theme: "dark" | "light"
): ContrastSwatchOption[] {
  const h = seed.hue;
  const c = seed.chroma;
  const nc = seed.neutralChroma;

  if (theme === "dark") {
    return [
      { id: "canvas", label: "Canvas (Z-0)", token: "--sys-surface-canvas", colour: `oklch(0.135 ${nc.toFixed(4)} ${h})` },
      { id: "card", label: "Card Surface (Z-1)", token: "--sys-surface-low", colour: `oklch(0.165 ${nc.toFixed(4)} ${h})` },
      { id: "container", label: "Container Surface", token: "--sys-surface-container", colour: `oklch(0.190 ${nc.toFixed(4)} ${h})` },
      { id: "text-primary", label: "Primary Text", token: "--sys-on-surface", colour: `oklch(0.95 ${(nc * 0.5).toFixed(4)} ${h})` },
      { id: "text-secondary", label: "Secondary Text", token: "--sys-on-surface-secondary", colour: `oklch(0.76 ${(nc * 0.8).toFixed(4)} ${h})` },
      { id: "primary", label: "Primary Action", token: "--sys-primary", colour: `oklch(0.77 ${(c * 0.8).toFixed(3)} ${h})` },
      { id: "on-primary", label: "On Primary Ink", token: "--sys-on-primary", colour: `oklch(0.20 ${(c * 0.65).toFixed(3)} ${h})` },
      { id: "error", label: "Error Ink", token: "--text-feedback-error", colour: "#fca5a5" },
      { id: "success", label: "Success Ink", token: "--text-feedback-success", colour: "#4ade80" },
    ];
  }

  return [
    { id: "canvas", label: "Canvas (Z-0)", token: "--sys-surface-canvas", colour: `oklch(0.985 ${nc.toFixed(4)} ${h})` },
    { id: "card", label: "Card Surface (Z-1)", token: "--sys-surface-low", colour: `oklch(0.972 ${nc.toFixed(4)} ${h})` },
    { id: "container", label: "Container Surface", token: "--sys-surface-container", colour: `oklch(0.958 ${nc.toFixed(4)} ${h})` },
    { id: "text-primary", label: "Primary Text", token: "--sys-on-surface", colour: `oklch(0.16 ${(nc * 1.4).toFixed(4)} ${h})` },
    { id: "text-secondary", label: "Secondary Text", token: "--sys-on-surface-secondary", colour: `oklch(0.39 ${(nc * 1.1).toFixed(4)} ${h})` },
    { id: "primary", label: "Primary Action", token: "--sys-primary", colour: `oklch(0.49 ${c.toFixed(3)} ${h})` },
    { id: "on-primary", label: "On Primary Ink", token: "--sys-on-primary", colour: "oklch(1.00 0 0)" },
    { id: "error", label: "Error Ink", token: "--text-feedback-error", colour: "#b91c1c" },
    { id: "success", label: "Success Ink", token: "--text-feedback-success", colour: "#15803d" },
  ];
}

export function generateTailwindV4Export(seed: SeedConfig): string {
  return `@import "tailwindcss";

/* ==========================================================================
   Generated by RB Design System Workbench
   Preset: ${seed.name} | Seed Hue: ${seed.hue}° | Chroma: ${seed.chroma}
   ========================================================================== */

@theme {
  --font-sans: "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, monospace;
}

:root {
  --seed-hue: ${seed.hue};
  --seed-chroma: ${seed.chroma};
  --seed-secondary-hue: ${seed.secondaryHue};
  --seed-tertiary-hue: ${seed.tertiaryHue};
  --seed-neutral-chroma: ${seed.neutralChroma};
  --seed-radius-scale: ${seed.radiusScale};

  /* Tier 1: Reference Primary Tonal Scale (OKLCH) */
  --ref-primary-10: oklch(0.20 ${(seed.chroma * 0.65).toFixed(3)} ${seed.hue});
  --ref-primary-20: oklch(0.29 ${(seed.chroma * 0.80).toFixed(3)} ${seed.hue});
  --ref-primary-30: oklch(0.38 ${(seed.chroma * 0.92).toFixed(3)} ${seed.hue});
  --ref-primary-40: oklch(0.49 ${seed.chroma.toFixed(3)} ${seed.hue});
  --ref-primary-50: oklch(0.59 ${seed.chroma.toFixed(3)} ${seed.hue});
  --ref-primary-60: oklch(0.68 ${(seed.chroma * 0.95).toFixed(3)} ${seed.hue});
  --ref-primary-70: oklch(0.77 ${(seed.chroma * 0.80).toFixed(3)} ${seed.hue});
  --ref-primary-80: oklch(0.85 ${(seed.chroma * 0.58).toFixed(3)} ${seed.hue});
  --ref-primary-90: oklch(0.92 ${(seed.chroma * 0.32).toFixed(3)} ${seed.hue});
  --ref-primary-95: oklch(0.96 ${(seed.chroma * 0.16).toFixed(3)} ${seed.hue});

  /* Geometric Radii */
  --sys-radius-xs: ${(4 * seed.radiusScale).toFixed(0)}px;
  --sys-radius-sm: ${(8 * seed.radiusScale).toFixed(0)}px;
  --sys-radius-md: ${(12 * seed.radiusScale).toFixed(0)}px;
  --sys-radius-lg: ${(16 * seed.radiusScale).toFixed(0)}px;
  --sys-radius-xl: ${(24 * seed.radiusScale).toFixed(0)}px;
}

[data-theme="dark"] {
  --sys-surface-canvas: oklch(0.135 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-lowest: oklch(0.110 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-low: oklch(0.165 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-container: oklch(0.190 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-high: oklch(0.225 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-highest: oklch(0.260 ${seed.neutralChroma} ${seed.hue});
  --sys-primary: var(--ref-primary-70);
  --sys-on-primary: var(--ref-primary-10);
}

[data-theme="light"] {
  --sys-surface-canvas: oklch(0.985 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-lowest: oklch(0.996 ${(seed.neutralChroma * 0.4).toFixed(4)} ${seed.hue});
  --sys-surface-low: oklch(0.972 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-container: oklch(0.958 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-high: oklch(0.940 ${seed.neutralChroma} ${seed.hue});
  --sys-surface-highest: oklch(0.920 ${seed.neutralChroma} ${seed.hue});
  --sys-primary: var(--ref-primary-40);
  --sys-on-primary: oklch(1.00 0 0);
}`;
}

export function generateW3CTokensJSON(seed: SeedConfig): string {
  const scale = computeTonalScale(seed.hue, seed.chroma);
  const primaryTokens: Record<string, { $value: string; $type: string }> = {};
  scale.forEach((s) => {
    primaryTokens[String(s.tone)] = {
      $value: s.oklch,
      $type: "color",
    };
  });

  return JSON.stringify(
    {
      $schema: "https://tr.designtokens.org/format/",
      meta: {
        system: "RB Design System",
        preset: seed.name,
        colorSpace: "oklch",
      },
      reference: {
        primary: primaryTokens,
        secondary: {
          "40": { $value: `oklch(0.46 0.15 ${seed.secondaryHue})`, $type: "color" },
          "70": { $value: `oklch(0.74 0.14 ${seed.secondaryHue})`, $type: "color" },
        },
        tertiary: {
          "40": { $value: `oklch(0.45 0.14 ${seed.tertiaryHue})`, $type: "color" },
          "70": { $value: `oklch(0.76 0.15 ${seed.tertiaryHue})`, $type: "color" },
        },
      },
      system: {
        dark: {
          surfaceCanvas: { $value: `oklch(0.135 ${seed.neutralChroma} ${seed.hue})`, $type: "color" },
          surfaceContainer: { $value: `oklch(0.190 ${seed.neutralChroma} ${seed.hue})`, $type: "color" },
          primary: { $value: "{reference.primary.70}", $type: "color" },
        },
        light: {
          surfaceCanvas: { $value: `oklch(0.985 ${seed.neutralChroma} ${seed.hue})`, $type: "color" },
          surfaceContainer: { $value: `oklch(0.958 ${seed.neutralChroma} ${seed.hue})`, $type: "color" },
          primary: { $value: "{reference.primary.40}", $type: "color" },
        },
      },
    },
    null,
    2
  );
}

export function generateDesignMdExport(seed: SeedConfig): string {
  return `# Design System Specification: ${seed.name}

## 1. Architectural Foundations
Synthesises **Google Material 3 Expressive** perceptual OKLCH tonal mathematics with **Apple HIG Liquid Glass** Z-axis spatial discipline and **Swiss Design Engineering** grids.

## 2. Seed & Perceptual Colour Tokens
\`\`\`yaml
seed:
  hue: ${seed.hue}
  chroma: ${seed.chroma}
  secondaryHue: ${seed.secondaryHue}
  tertiaryHue: ${seed.tertiaryHue}
  neutralChroma: ${seed.neutralChroma}
colors:
  dark:
    surface-canvas: "oklch(0.135 ${seed.neutralChroma} ${seed.hue})"
    surface-container-low: "oklch(0.165 ${seed.neutralChroma} ${seed.hue})"
    surface-container: "oklch(0.190 ${seed.neutralChroma} ${seed.hue})"
    surface-container-high: "oklch(0.225 ${seed.neutralChroma} ${seed.hue})"
    primary: "oklch(0.77 ${(seed.chroma * 0.8).toFixed(3)} ${seed.hue})"
  light:
    surface-canvas: "oklch(0.985 ${seed.neutralChroma} ${seed.hue})"
    surface-container-low: "oklch(0.972 ${seed.neutralChroma} ${seed.hue})"
    surface-container: "oklch(0.958 ${seed.neutralChroma} ${seed.hue})"
    surface-container-high: "oklch(0.940 ${seed.neutralChroma} ${seed.hue})"
    primary: "oklch(0.49 ${seed.chroma.toFixed(3)} ${seed.hue})"
\`\`\`

## 3. Z-Axis Spatial Hierarchy Rules
- **Z-Level 0 (Canvas)**: Base environment background.
- **Z-Level 1 (Content Layer)**: 5-step tonal surface containers with 1px specular top hairlines. **Never apply Liquid Glass blur in the content layer.**
- **Z-Level 2 (Floating Control Layer)**: Optical Liquid Glass (\`backdrop-filter: blur(24px) saturate(190%)\`) reserved strictly for navigation docks, command palettes, and transient interactive thumbs.

## 4. Typography Stack
- **Interface & Display**: \`Geist Sans\` (Variable 400–700, neo-grotesque clarity with native tabular figures)
- **Tokens & Code**: \`Geist Mono\` (Variable 400–600, matching x-height with crisp 0/O & 1/l distinction)

## 5. Concentric Geometry
All nested containers obey $R_{\\text{outer}} = R_{\\text{inner}} + P$ with a global radius multiplier of \`${seed.radiusScale}x\`.
`;
}

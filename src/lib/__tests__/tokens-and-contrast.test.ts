import { describe, it, expect } from "vitest";
import {
  SEED_PRESETS,
  computeTonalScale,
  oklchToLinearSrgb,
  computeWcagContrast,
  computeLiveContrastPairs,
  getContrastSandboxSwatches,
  generateTailwindV4Export,
  generateW3CTokensJSON,
  generateDesignMdExport,
} from "@/lib/tokens";

describe("OKLCH token engine & WCAG 2.2 contrast mathematics", () => {
  it("computes a monotonic 13-step OKLCH tonal scale", () => {
    const scale = computeTonalScale(258, 0.19);
    expect(scale).toHaveLength(13);
    expect(scale[0].tone).toBe(0);
    expect(scale[scale.length - 1].tone).toBe(100);

    for (let i = 1; i < scale.length; i++) {
      expect(scale[i].lightness).toBeGreaterThan(scale[i - 1].lightness);
    }
  });

  it("maps OKLCH white/black extremes to accurate linear sRGB and 21:1 WCAG contrast", () => {
    const [rw, gw, bw] = oklchToLinearSrgb(1, 0, 0);
    const [rb, gb, bb] = oklchToLinearSrgb(0, 0, 0);

    expect(rw).toBeCloseTo(1, 3);
    expect(gw).toBeCloseTo(1, 3);
    expect(bw).toBeCloseTo(1, 3);
    expect(rb).toBeCloseTo(0, 3);
    expect(gb).toBeCloseTo(0, 3);
    expect(bb).toBeCloseTo(0, 3);

    expect(computeWcagContrast("#000000", "#ffffff")).toBe(21);
    expect(computeWcagContrast("oklch(0 0 0)", "oklch(1 0 0)")).toBe(21);
    expect(computeWcagContrast("#336699", "#336699")).toBe(1);
  });

  it("evaluates all 11 live dual-polarity semantic pairs for the default Cobalt Obsidian seed", () => {
    const cobalt = SEED_PRESETS[0];
    const pairs = computeLiveContrastPairs(cobalt);

    expect(pairs).toHaveLength(11);
    for (const pair of pairs) {
      expect(pair.lightRatio).toBeGreaterThanOrEqual(pair.minRatio);
      expect(pair.darkRatio).toBeGreaterThanOrEqual(pair.minRatio);
      expect(pair.lightPass).toBe(true);
      expect(pair.darkPass).toBe(true);
    }
  });

  it("recalculates contrast ratios dynamically when seed hue and chroma change", () => {
    const cobaltPairs = computeLiveContrastPairs(SEED_PRESETS[0]);
    const solarPairs = computeLiveContrastPairs(SEED_PRESETS[3]); // Solar Kinetic (Hue 48)

    const cobaltBtn = cobaltPairs.find((p) => p.id === "button-primary");
    const solarBtn = solarPairs.find((p) => p.id === "button-primary");

    expect(cobaltBtn).toBeDefined();
    expect(solarBtn).toBeDefined();
    expect(cobaltBtn?.lightRatio).not.toBe(solarBtn?.lightRatio);
  });

  it("provides theme-aware sandbox swatches for both light and dark polarity", () => {
    const darkSwatches = getContrastSandboxSwatches(SEED_PRESETS[0], "dark");
    const lightSwatches = getContrastSandboxSwatches(SEED_PRESETS[0], "light");

    expect(darkSwatches.length).toBeGreaterThanOrEqual(8);
    expect(lightSwatches.length).toBe(darkSwatches.length);
    expect(darkSwatches[0].colour).toContain("oklch(0.135");
    expect(lightSwatches[0].colour).toContain("oklch(0.985");
  });

  it("exports valid Tailwind v4, W3C DTCG JSON, and DESIGN.md without legacy brand or font drift", () => {
    const seed = SEED_PRESETS[0];
    const tailwindCss = generateTailwindV4Export(seed);
    const dtcgRaw = generateW3CTokensJSON(seed);
    const designMd = generateDesignMdExport(seed);

    expect(tailwindCss).toContain("RB Design System");
    expect(tailwindCss).toContain('"Geist"');
    expect(tailwindCss).toContain('"Geist Mono"');
    expect(tailwindCss).not.toMatch(/Antigravity|Manrope|Newsreader|IBM Plex Mono/i);

    const parsed = JSON.parse(dtcgRaw);
    expect(parsed.meta.system).toBe("RB Design System");
    expect(parsed.meta.preset).toBe(seed.name);
    expect(Object.keys(parsed.reference.primary)).toHaveLength(13);

    expect(designMd).toContain("Geist Sans");
    expect(designMd).toContain("Geist Mono");
    expect(designMd).not.toMatch(/Antigravity|Manrope|Newsreader|IBM Plex Mono/i);
  });
});

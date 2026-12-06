import { describe, it, expect } from "vitest";
import { compileSvgToLottie } from "@/lib/lottie-exporter";
import {
  COMPONENT_REGISTRY,
  COMPONENT_SLUGS,
  getComponentSemanticTokens,
  getComponentTier3Tokens,
} from "@/lib/component-registry";

describe("Lottie vector exporter (Bodymovin v5.12.2)", () => {
  it("compiles SVG vector primitives into a valid LottieDocument", () => {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 48 48");

    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("cx", "24");
    circle.setAttribute("cy", "24");
    circle.setAttribute("r", "12");
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", "#4f46e5");
    circle.setAttribute("stroke-width", "3");
    svg.appendChild(circle);

    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", "18");
    rect.setAttribute("y", "18");
    rect.setAttribute("width", "12");
    rect.setAttribute("height", "12");
    rect.setAttribute("rx", "2");
    rect.setAttribute("fill", "#10b981");
    svg.appendChild(rect);

    const doc = compileSvgToLottie(svg, {
      name: "Pulse Orbit",
      size: 64,
      speed: 1,
      fps: 60,
      reducedMotion: false,
    });

    expect(doc.v).toBe("5.12.2");
    expect(doc.w).toBe(64);
    expect(doc.h).toBe(64);
    expect(doc.fr).toBe(60);
    expect(doc.nm).toBe("Pulse Orbit");
    expect(doc.layers).toHaveLength(2);
    expect(doc.layers.every((layer) => layer.ty === 4)).toBe(true);
    expect(doc.meta?.g).toBe("RB Design System Lottie Exporter");
  });

  it("supports reduced-motion exports cleanly", () => {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 48 48");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M 8 24 L 40 24");
    path.setAttribute("stroke", "#2563eb");
    path.setAttribute("stroke-width", "3");
    svg.appendChild(path);

    const doc = compileSvgToLottie(svg, {
      name: "Static Bar",
      size: 48,
      speed: 1,
      reducedMotion: true,
    });

    expect(doc.layers).toHaveLength(1);
    expect(doc.op).toBeGreaterThan(0);
  });
});

describe("Component registry integrity & brand consistency", () => {
  it("resolves complete specs, tokens, and clean branding for every registered slug", () => {
    expect(COMPONENT_SLUGS.length).toBeGreaterThanOrEqual(4);

    for (const slug of COMPONENT_SLUGS) {
      const spec = COMPONENT_REGISTRY[slug];
      expect(spec).toBeDefined();
      expect(spec.slug).toBe(slug);
      expect(spec.name.length).toBeGreaterThan(2);
      expect(spec.accessibilityRules.length).toBeGreaterThan(0);
      expect(spec.codeSnippet.length).toBeGreaterThan(20);
      expect(spec.summary).not.toMatch(/Antigravity|Manrope|Newsreader/i);

      const semanticTokens = getComponentSemanticTokens(slug);
      const tier3Tokens = getComponentTier3Tokens(slug);
      expect(semanticTokens.length).toBeGreaterThan(0);
      expect(tier3Tokens.length).toBeGreaterThan(0);
    }
  });
});

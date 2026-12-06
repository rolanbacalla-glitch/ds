"use client";

/**
 * Vector SVG + CSS Keyframes -> Lottie JSON (Bodymovin v5.12.2) Compiler
 *
 * Converts any live tokenised SVG micro-animation from the Motion Preview into
 * a standards-compliant, pure-vector Lottie JSON file (.json) preserving:
 * - Current OKLCH brand seed & light/dark colours (resolved to sRGB 0..1)
 * - Optical size & playback speed multiplier
 * - Vector geometry (circle, rect, ellipse, line, polyline, polygon, path incl. arcs)
 * - Linear gradients (Gradient Stroke / Gradient Fill)
 * - Steady-state seamless loop sampling via Web Animations API
 * - Trim Paths & Stroke Dashes for dasharray/dashoffset animations
 * - Keyframe deduplication & collinear pruning for compact output
 */

export interface LottieExportOptions {
  name: string;
  size: number;
  speed: number;
  fps?: number;
  reducedMotion?: boolean;
}

export interface LottieDocument {
  v: string;
  fr: number;
  ip: number;
  op: number;
  w: number;
  h: number;
  nm: string;
  ddd: 0;
  assets: unknown[];
  layers: LottieLayer[];
  meta?: {
    g: string;
    a: string;
    k: string;
    d: string;
  };
}

interface LottieStaticProp<T> {
  a: 0;
  k: T;
}

interface LottieKeyframe {
  t: number;
  s: number[];
  i?: { x: number[]; y: number[] };
  o?: { x: number[]; y: number[] };
}

interface LottieAnimatedProp {
  a: 1;
  k: LottieKeyframe[];
}

type LottieProp<T> = LottieStaticProp<T> | LottieAnimatedProp;

interface LottieLayer {
  ddd: 0;
  ind: number;
  ty: 4;
  nm: string;
  sr: 1;
  ks: {
    o: LottieProp<number>;
    r: LottieProp<number>;
    p: LottieProp<[number, number, number]>;
    a: LottieStaticProp<[number, number, number]>;
    s: LottieProp<[number, number, number]>;
  };
  ao: 0;
  shapes: Record<string, unknown>[];
  ip: number;
  op: number;
  st: 0;
  bm: 0;
}

interface BezierSubpath {
  c: boolean;
  v: [number, number][];
  i: [number, number][];
  o: [number, number][];
}

interface SampledFrame {
  frame: number;
  matrix: [number, number, number, number, number, number];
  opacity: number; // 0..100
  dashArray: number[] | null;
  dashOffset: number;
}

const SVG_SHAPE_SELECTOR = "circle, rect, ellipse, line, polyline, polygon, path";
const VIEWBOX_SIZE = 48;

const round = (n: number, decimals = 3): number => {
  if (!Number.isFinite(n)) return 0;
  const factor = 10 ** decimals;
  const val = Math.round(n * factor) / factor;
  return Object.is(val, -0) ? 0 : val;
};

const clamp = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

// ============================================================================
// 1. CSS Colour Resolution (OKLCH / CSS Variables -> sRGB [r, g, b, a] 0..1)
// ============================================================================
let sharedColorCtx: CanvasRenderingContext2D | null = null;
const colorCache = new Map<string, [number, number, number, number] | null>();

function resolveCssColorToRgba(cssColor: string | null | undefined): [number, number, number, number] | null {
  if (!cssColor) return null;
  const trimmed = cssColor.trim();
  if (!trimmed || trimmed === "none" || trimmed === "transparent" || trimmed.startsWith("url(")) {
    return null;
  }
  if (colorCache.has(trimmed)) {
    return colorCache.get(trimmed) ?? null;
  }

  if (typeof document === "undefined") return [1, 1, 1, 1];

  if (!sharedColorCtx) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    sharedColorCtx = canvas.getContext("2d", { willReadFrequently: true });
  }
  const ctx = sharedColorCtx;
  if (!ctx) return [1, 1, 1, 1];

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "rgba(0,0,0,0)";
  ctx.fillStyle = trimmed;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;

  const rgba: [number, number, number, number] = [
    round(r / 255, 4),
    round(g / 255, 4),
    round(b / 255, 4),
    round(a / 255, 4),
  ];
  colorCache.set(trimmed, rgba);
  return rgba;
}

// ============================================================================
// 2. SVG Path `d` Parser + Elliptical Arc -> Cubic Bezier Converter
// ============================================================================
interface PathToken {
  type: "cmd" | "num";
  value: string;
}

function tokenizeSvgPath(d: string): PathToken[] {
  const tokens: PathToken[] = [];
  const regex = /([MmZzLlHhVvCcSsQqTtAa])|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(d)) !== null) {
    if (match[1]) {
      tokens.push({ type: "cmd", value: match[1] });
    } else if (match[2]) {
      tokens.push({ type: "num", value: match[2] });
    }
  }
  return tokens;
}

/**
 * Converts an SVG elliptical arc from (x1, y1) to (x2, y2) into 1..4 cubic
 * Bezier segments [cp1x, cp1y, cp2x, cp2y, ex, ey] following W3C SVG 1.1 F.6.5/F.6.6.
 */
function arcToCubicBeziers(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  xAxisRotationDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number
): Array<[number, number, number, number, number, number]> {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx < 1e-6 || ry < 1e-6) {
    return [[x1, y1, x2, y2, x2, y2]];
  }

  const phi = (xAxisRotationDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;

  const radiiCheck = x1pSq / rxSq + y1pSq / rySq;
  if (radiiCheck > 1) {
    const scale = Math.sqrt(radiiCheck);
    rx *= scale;
    ry *= scale;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1pSq - ry2 * x1pSq);
  const den = rx2 * y1pSq + ry2 * x1pSq;
  const sign = largeArcFlag === sweepFlag ? -1 : 1;
  const coef = den > 1e-12 ? sign * Math.sqrt(num / den) : 0;

  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const vecAngle = (ux: number, uy: number, vx: number, vy: number): number => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const cosVal = clamp(len > 1e-12 ? dot / len : 1, -1, 1);
    const ang = Math.acos(cosVal);
    return ux * vy - uy * vx < 0 ? -ang : ang;
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;

  const theta1 = vecAngle(1, 0, ux, uy);
  let dTheta = vecAngle(ux, uy, vx, vy);
  if (!sweepFlag && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweepFlag && dTheta < 0) dTheta += 2 * Math.PI;

  const segmentCount = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
  const delta = dTheta / segmentCount;
  const alpha = (4 / 3) * Math.tan(delta / 4);

  const mapPoint = (px: number, py: number): [number, number] => [
    cx + cosPhi * rx * px - sinPhi * ry * py,
    cy + sinPhi * rx * px + cosPhi * ry * py,
  ];

  const segments: Array<[number, number, number, number, number, number]> = [];
  for (let idx = 0; idx < segmentCount; idx++) {
    const t1 = theta1 + idx * delta;
    const t2 = t1 + delta;
    const cos1 = Math.cos(t1);
    const sin1 = Math.sin(t1);
    const cos2 = Math.cos(t2);
    const sin2 = Math.sin(t2);

    const [c1x, c1y] = mapPoint(cos1 - alpha * sin1, sin1 + alpha * cos1);
    const [c2x, c2y] = mapPoint(cos2 + alpha * sin2, sin2 - alpha * cos2);
    const [ex, ey] = idx === segmentCount - 1 ? [x2, y2] : mapPoint(cos2, sin2);
    segments.push([c1x, c1y, c2x, c2y, ex, ey]);
  }
  return segments;
}

function parseSvgPathToLottieSubpaths(d: string, scale: number): BezierSubpath[] {
  const tokens = tokenizeSvgPath(d);
  const subpaths: BezierSubpath[] = [];

  let i = 0;
  let cmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCpX = 0;
  let lastCpY = 0;
  let lastCmd = "";

  type Seg = {
    x0: number;
    y0: number;
    c1x: number;
    c1y: number;
    c2x: number;
    c2y: number;
    x1: number;
    y1: number;
  };
  let currentSegs: Seg[] = [];
  let currentClosed = false;

  const flushSubpath = () => {
    if (currentSegs.length === 0) return;

    const v: [number, number][] = [];
    const inT: [number, number][] = [];
    const outT: [number, number][] = [];

    const first = currentSegs[0];
    v.push([round(first.x0 * scale), round(first.y0 * scale)]);
    inT.push([0, 0]);
    outT.push([
      round((first.c1x - first.x0) * scale),
      round((first.c1y - first.y0) * scale),
    ]);

    for (let k = 0; k < currentSegs.length; k++) {
      const seg = currentSegs[k];
      const isLast = k === currentSegs.length - 1;
      const returnsToStart =
        currentClosed &&
        isLast &&
        Math.hypot(seg.x1 - first.x0, seg.y1 - first.y0) < 1e-3;

      if (returnsToStart) {
        inT[0] = [
          round((seg.c2x - seg.x1) * scale),
          round((seg.c2y - seg.y1) * scale),
        ];
      } else {
        v.push([round(seg.x1 * scale), round(seg.y1 * scale)]);
        inT.push([
          round((seg.c2x - seg.x1) * scale),
          round((seg.c2y - seg.y1) * scale),
        ]);
        const nextSeg = currentSegs[k + 1];
        if (nextSeg) {
          outT.push([
            round((nextSeg.c1x - nextSeg.x0) * scale),
            round((nextSeg.c1y - nextSeg.y0) * scale),
          ]);
        } else {
          outT.push([0, 0]);
        }
      }
    }

    subpaths.push({ c: currentClosed, v, i: inT, o: outT });
    currentSegs = [];
    currentClosed = false;
  };

  const nextNum = (): number => {
    if (i < tokens.length && tokens[i].type === "num") {
      return parseFloat(tokens[i++].value);
    }
    return 0;
  };

  const hasNum = (): boolean => i < tokens.length && tokens[i].type === "num";

  const pushLine = (x1: number, y1: number) => {
    if (Math.hypot(x1 - cx, y1 - cy) > 1e-6) {
      currentSegs.push({ x0: cx, y0: cy, c1x: cx, c1y: cy, c2x: x1, c2y: y1, x1, y1 });
    }
    cx = x1;
    cy = y1;
  };

  while (i < tokens.length) {
    if (tokens[i].type === "cmd") {
      cmd = tokens[i++].value;
    } else if (!cmd) {
      break;
    }

    switch (cmd) {
      case "M":
      case "m": {
        flushSubpath();
        const rel = cmd === "m";
        const nx = nextNum() + (rel ? cx : 0);
        const ny = nextNum() + (rel ? cy : 0);
        cx = nx;
        cy = ny;
        sx = nx;
        sy = ny;
        lastCpX = cx;
        lastCpY = cy;
        lastCmd = cmd;
        // Subsequent coordinate pairs are implicit L / l
        cmd = rel ? "l" : "L";
        break;
      }
      case "L":
      case "l": {
        const rel = cmd === "l";
        do {
          const nx = nextNum() + (rel ? cx : 0);
          const ny = nextNum() + (rel ? cy : 0);
          pushLine(nx, ny);
          lastCpX = cx;
          lastCpY = cy;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "H":
      case "h": {
        const rel = cmd === "h";
        do {
          const nx = nextNum() + (rel ? cx : 0);
          pushLine(nx, cy);
          lastCpX = cx;
          lastCpY = cy;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "V":
      case "v": {
        const rel = cmd === "v";
        do {
          const ny = nextNum() + (rel ? cy : 0);
          pushLine(cx, ny);
          lastCpX = cx;
          lastCpY = cy;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "C":
      case "c": {
        const rel = cmd === "c";
        do {
          const x1 = nextNum() + (rel ? cx : 0);
          const y1 = nextNum() + (rel ? cy : 0);
          const x2 = nextNum() + (rel ? cx : 0);
          const y2 = nextNum() + (rel ? cy : 0);
          const x = nextNum() + (rel ? cx : 0);
          const y = nextNum() + (rel ? cy : 0);
          currentSegs.push({ x0: cx, y0: cy, c1x: x1, c1y: y1, c2x: x2, c2y: y2, x1: x, y1: y });
          lastCpX = x2;
          lastCpY = y2;
          cx = x;
          cy = y;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "S":
      case "s": {
        const rel = cmd === "s";
        do {
          const reflect = /[CcSs]/.test(lastCmd);
          const x1 = reflect ? 2 * cx - lastCpX : cx;
          const y1 = reflect ? 2 * cy - lastCpY : cy;
          const x2 = nextNum() + (rel ? cx : 0);
          const y2 = nextNum() + (rel ? cy : 0);
          const x = nextNum() + (rel ? cx : 0);
          const y = nextNum() + (rel ? cy : 0);
          currentSegs.push({ x0: cx, y0: cy, c1x: x1, c1y: y1, c2x: x2, c2y: y2, x1: x, y1: y });
          lastCpX = x2;
          lastCpY = y2;
          cx = x;
          cy = y;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "Q":
      case "q": {
        const rel = cmd === "q";
        do {
          const qx = nextNum() + (rel ? cx : 0);
          const qy = nextNum() + (rel ? cy : 0);
          const x = nextNum() + (rel ? cx : 0);
          const y = nextNum() + (rel ? cy : 0);
          const c1x = cx + (2 / 3) * (qx - cx);
          const c1y = cy + (2 / 3) * (qy - cy);
          const c2x = x + (2 / 3) * (qx - x);
          const c2y = y + (2 / 3) * (qy - y);
          currentSegs.push({ x0: cx, y0: cy, c1x, c1y, c2x, c2y, x1: x, y1: y });
          lastCpX = qx;
          lastCpY = qy;
          cx = x;
          cy = y;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "T":
      case "t": {
        const rel = cmd === "t";
        do {
          const reflect = /[QqTt]/.test(lastCmd);
          const qx = reflect ? 2 * cx - lastCpX : cx;
          const qy = reflect ? 2 * cy - lastCpY : cy;
          const x = nextNum() + (rel ? cx : 0);
          const y = nextNum() + (rel ? cy : 0);
          const c1x = cx + (2 / 3) * (qx - cx);
          const c1y = cy + (2 / 3) * (qy - cy);
          const c2x = x + (2 / 3) * (qx - x);
          const c2y = y + (2 / 3) * (qy - y);
          currentSegs.push({ x0: cx, y0: cy, c1x, c1y, c2x, c2y, x1: x, y1: y });
          lastCpX = qx;
          lastCpY = qy;
          cx = x;
          cy = y;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "A":
      case "a": {
        const rel = cmd === "a";
        do {
          const rx = nextNum();
          const ry = nextNum();
          const rot = nextNum();
          const largeArc = nextNum();
          const sweep = nextNum();
          const x = nextNum() + (rel ? cx : 0);
          const y = nextNum() + (rel ? cy : 0);
          const cubics = arcToCubicBeziers(cx, cy, rx, ry, rot, largeArc, sweep, x, y);
          for (const [c1x, c1y, c2x, c2y, ex, ey] of cubics) {
            currentSegs.push({ x0: cx, y0: cy, c1x, c1y, c2x, c2y, x1: ex, y1: ey });
            cx = ex;
            cy = ey;
          }
          cx = x;
          cy = y;
          lastCpX = cx;
          lastCpY = cy;
          lastCmd = cmd;
        } while (hasNum());
        break;
      }
      case "Z":
      case "z": {
        currentClosed = true;
        if (Math.hypot(sx - cx, sy - cy) > 1e-3) {
          pushLine(sx, sy);
        }
        cx = sx;
        cy = sy;
        lastCpX = cx;
        lastCpY = cy;
        lastCmd = cmd;
        flushSubpath();
        cmd = "";
        break;
      }
      default:
        cmd = "";
        break;
    }
  }

  flushSubpath();
  return subpaths;
}

// ============================================================================
// 3. SVG Geometry -> Lottie Shape Items
// ============================================================================
function parsePointsAttr(pointsStr: string): [number, number][] {
  const nums = pointsStr.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!nums) return [];
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    pts.push([parseFloat(nums[i]), parseFloat(nums[i + 1])]);
  }
  return pts;
}

function buildGeometryItems(
  el: SVGGeometryElement,
  scale: number
): { items: Record<string, unknown>[]; isClosed: boolean; isCircle: boolean } {
  const tag = el.tagName.toLowerCase();

  if (tag === "circle") {
    const cx = parseFloat(el.getAttribute("cx") ?? "0");
    const cy = parseFloat(el.getAttribute("cy") ?? "0");
    const r = parseFloat(el.getAttribute("r") ?? "0");
    return {
      isClosed: true,
      isCircle: true,
      items: [
        {
          ty: "el",
          d: 1,
          s: { a: 0, k: [round(r * 2 * scale), round(r * 2 * scale)] },
          p: { a: 0, k: [round(cx * scale), round(cy * scale)] },
          nm: "Ellipse Path",
        },
      ],
    };
  }

  if (tag === "ellipse") {
    const cx = parseFloat(el.getAttribute("cx") ?? "0");
    const cy = parseFloat(el.getAttribute("cy") ?? "0");
    const rx = parseFloat(el.getAttribute("rx") ?? "0");
    const ry = parseFloat(el.getAttribute("ry") ?? "0");
    return {
      isClosed: true,
      isCircle: true,
      items: [
        {
          ty: "el",
          d: 1,
          s: { a: 0, k: [round(rx * 2 * scale), round(ry * 2 * scale)] },
          p: { a: 0, k: [round(cx * scale), round(cy * scale)] },
          nm: "Ellipse Path",
        },
      ],
    };
  }

  if (tag === "rect") {
    const x = parseFloat(el.getAttribute("x") ?? "0");
    const y = parseFloat(el.getAttribute("y") ?? "0");
    const width = parseFloat(el.getAttribute("width") ?? "0");
    const height = parseFloat(el.getAttribute("height") ?? "0");
    const rxAttr = el.getAttribute("rx");
    const ryAttr = el.getAttribute("ry");
    const rRaw = parseFloat(rxAttr ?? ryAttr ?? "0");
    const radius = Math.min(Number.isFinite(rRaw) ? rRaw : 0, width / 2, height / 2);
    return {
      isClosed: true,
      isCircle: false,
      items: [
        {
          ty: "rc",
          d: 1,
          s: { a: 0, k: [round(width * scale), round(height * scale)] },
          p: { a: 0, k: [round((x + width / 2) * scale), round((y + height / 2) * scale)] },
          r: { a: 0, k: round(radius * scale) },
          nm: "Rectangle Path",
        },
      ],
    };
  }

  if (tag === "line") {
    const x1 = parseFloat(el.getAttribute("x1") ?? "0");
    const y1 = parseFloat(el.getAttribute("y1") ?? "0");
    const x2 = parseFloat(el.getAttribute("x2") ?? "0");
    const y2 = parseFloat(el.getAttribute("y2") ?? "0");
    return {
      isClosed: false,
      isCircle: false,
      items: [
        {
          ty: "sh",
          d: 1,
          ks: {
            a: 0,
            k: {
              c: false,
              v: [
                [round(x1 * scale), round(y1 * scale)],
                [round(x2 * scale), round(y2 * scale)],
              ],
              i: [
                [0, 0],
                [0, 0],
              ],
              o: [
                [0, 0],
                [0, 0],
              ],
            },
          },
          nm: "Line Path",
        },
      ],
    };
  }

  if (tag === "polyline" || tag === "polygon") {
    const pts = parsePointsAttr(el.getAttribute("points") ?? "");
    const closed = tag === "polygon";
    return {
      isClosed: closed,
      isCircle: false,
      items: [
        {
          ty: "sh",
          d: 1,
          ks: {
            a: 0,
            k: {
              c: closed,
              v: pts.map(([px, py]) => [round(px * scale), round(py * scale)]),
              i: pts.map(() => [0, 0]),
              o: pts.map(() => [0, 0]),
            },
          },
          nm: closed ? "Polygon Path" : "Polyline Path",
        },
      ],
    };
  }

  if (tag === "path") {
    const d = el.getAttribute("d") ?? "";
    const subpaths = parseSvgPathToLottieSubpaths(d, scale);
    const closed = subpaths.length > 0 && subpaths.every((sp) => sp.c);
    return {
      isClosed: closed,
      isCircle: false,
      items: subpaths.map((sp, idx) => ({
        ty: "sh",
        d: 1,
        ks: { a: 0, k: sp },
        nm: `Path ${idx + 1}`,
      })),
    };
  }

  return { items: [], isClosed: false, isCircle: false };
}

// ============================================================================
// 4. Keyframe Compression (Static Collapse + Collinear Pruning)
// ============================================================================
function buildScalarProp(samples: Array<{ frame: number; value: number }>, tolerance = 0.02): LottieProp<number> {
  if (samples.length === 0) return { a: 0, k: 0 };
  const firstVal = samples[0].value;
  const allStatic = samples.every((s) => Math.abs(s.value - firstVal) <= tolerance);
  if (allStatic) {
    return { a: 0, k: round(firstVal) };
  }

  const kept: Array<{ frame: number; value: number }> = [samples[0]];
  for (let idx = 1; idx < samples.length - 1; idx++) {
    const prev = kept[kept.length - 1];
    const curr = samples[idx];
    const next = samples[idx + 1];
    const span = next.frame - prev.frame;
    const t = span > 0 ? (curr.frame - prev.frame) / span : 0;
    const interp = prev.value + (next.value - prev.value) * t;
    if (Math.abs(curr.value - interp) > tolerance) {
      kept.push(curr);
    }
  }
  kept.push(samples[samples.length - 1]);

  const keyframes: LottieKeyframe[] = kept.map((pt, idx) => {
    const isLast = idx === kept.length - 1;
    if (isLast) {
      return { t: pt.frame, s: [round(pt.value)] };
    }
    return {
      t: pt.frame,
      s: [round(pt.value)],
      i: { x: [0.5], y: [0.5] },
      o: { x: [0.5], y: [0.5] },
    };
  });

  return { a: 1, k: keyframes };
}

function buildVec3Prop(
  samples: Array<{ frame: number; value: [number, number, number] }>,
  tolerance = 0.02
): LottieProp<[number, number, number]> {
  if (samples.length === 0) return { a: 0, k: [0, 0, 0] };
  const first = samples[0].value;
  const allStatic = samples.every(
    (s) =>
      Math.abs(s.value[0] - first[0]) <= tolerance &&
      Math.abs(s.value[1] - first[1]) <= tolerance &&
      Math.abs(s.value[2] - first[2]) <= tolerance
  );
  if (allStatic) {
    return { a: 0, k: [round(first[0]), round(first[1]), round(first[2])] };
  }

  const kept: Array<{ frame: number; value: [number, number, number] }> = [samples[0]];
  for (let idx = 1; idx < samples.length - 1; idx++) {
    const prev = kept[kept.length - 1];
    const curr = samples[idx];
    const next = samples[idx + 1];
    const span = next.frame - prev.frame;
    const t = span > 0 ? (curr.frame - prev.frame) / span : 0;
    const dx = Math.abs(curr.value[0] - (prev.value[0] + (next.value[0] - prev.value[0]) * t));
    const dy = Math.abs(curr.value[1] - (prev.value[1] + (next.value[1] - prev.value[1]) * t));
    const dz = Math.abs(curr.value[2] - (prev.value[2] + (next.value[2] - prev.value[2]) * t));
    if (dx > tolerance || dy > tolerance || dz > tolerance) {
      kept.push(curr);
    }
  }
  kept.push(samples[samples.length - 1]);

  const keyframes: LottieKeyframe[] = kept.map((pt, idx) => {
    const rounded: [number, number, number] = [
      round(pt.value[0]),
      round(pt.value[1]),
      round(pt.value[2]),
    ];
    if (idx === kept.length - 1) {
      return { t: pt.frame, s: rounded };
    }
    return {
      t: pt.frame,
      s: rounded,
      i: { x: [0.5, 0.5, 0.5], y: [0.5, 0.5, 0.5] },
      o: { x: [0.5, 0.5, 0.5], y: [0.5, 0.5, 0.5] },
    };
  });

  return { a: 1, k: keyframes };
}

// ============================================================================
// 5. Matrix Decomposition & Anchor Optimisation
// ============================================================================
function applyMatrix(
  m: [number, number, number, number, number, number],
  x: number,
  y: number
): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function chooseOptimalAnchor(
  bbox: { x: number; y: number; width: number; height: number },
  frames: SampledFrame[]
): [number, number] {
  const candidates: [number, number][] = [
    [VIEWBOX_SIZE / 2, VIEWBOX_SIZE / 2],
    [bbox.x + bbox.width / 2, bbox.y + bbox.height / 2],
    [bbox.x + bbox.width / 2, bbox.y + bbox.height],
    [bbox.x, bbox.y + bbox.height / 2],
    [bbox.x + bbox.width / 2, bbox.y],
  ];

  for (const [ax, ay] of candidates) {
    const [p0x, p0y] = applyMatrix(frames[0].matrix, ax, ay);
    const isFixed = frames.every((f) => {
      const [px, py] = applyMatrix(f.matrix, ax, ay);
      return Math.abs(px - p0x) < 0.05 && Math.abs(py - p0y) < 0.05;
    });
    if (isFixed) return [ax, ay];
  }

  return [bbox.x + bbox.width / 2, bbox.y + bbox.height / 2];
}

function decomposeMatrixWithAnchor(
  m: [number, number, number, number, number, number],
  ax: number,
  ay: number,
  scale: number,
  prevAngle: number | null
): { p: [number, number, number]; s: [number, number, number]; r: number } {
  const [ma, mb, mc, md] = m;
  const [px, py] = applyMatrix(m, ax, ay);

  const sx = Math.hypot(ma, mb);
  let sy = Math.hypot(mc, md);
  const det = ma * md - mb * mc;
  if (det < 0) sy = -sy;

  let angleDeg: number;
  if (sx > 1e-4) {
    angleDeg = (Math.atan2(mb, ma) * 180) / Math.PI;
  } else if (Math.abs(sy) > 1e-4) {
    angleDeg = (Math.atan2(-mc, md) * 180) / Math.PI;
  } else {
    angleDeg = prevAngle ?? 0;
  }

  // Unwrap angle continuously across the +/-180° boundary
  if (prevAngle !== null) {
    while (angleDeg - prevAngle > 180) angleDeg -= 360;
    while (angleDeg - prevAngle < -180) angleDeg += 360;
  }

  return {
    p: [px * scale, py * scale, 0],
    s: [sx * 100, sy * 100, 100],
    r: angleDeg,
  };
}

// ============================================================================
// 6. Gradient & Stroke Dash Helpers
// ============================================================================
function parseDashArray(raw: string | null | undefined): number[] | null {
  if (!raw || raw === "none") return null;
  const nums = raw
    .split(/[\s,]+/)
    .map((part) => parseFloat(part))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (nums.length === 0) return null;
  if (nums.length === 1) return [nums[0], nums[0]];
  return nums;
}

function parseLinearGradient(
  svgRoot: SVGSVGElement,
  urlValue: string,
  bbox: { x: number; y: number; width: number; height: number },
  scale: number
): { start: [number, number]; end: [number, number]; stops: number[]; count: number } | null {
  const idMatch = urlValue.match(/url\(["']?#([^"')]+)["']?\)/);
  if (!idMatch) return null;
  const gradEl = svgRoot.querySelector(`#${CSS.escape(idMatch[1])}`);
  if (!gradEl || gradEl.tagName.toLowerCase() !== "lineargradient") return null;

  const parseCoord = (raw: string | null, fallbackPct: number, origin: number, extent: number) => {
    if (!raw) return origin + extent * fallbackPct;
    if (raw.endsWith("%")) {
      return origin + extent * (parseFloat(raw) / 100);
    }
    const v = parseFloat(raw);
    return Number.isFinite(v) ? v : origin + extent * fallbackPct;
  };

  const x1 = parseCoord(gradEl.getAttribute("x1"), 0, bbox.x, bbox.width);
  const y1 = parseCoord(gradEl.getAttribute("y1"), 0, bbox.y, bbox.height);
  const x2 = parseCoord(gradEl.getAttribute("x2"), 1, bbox.x, bbox.width);
  const y2 = parseCoord(gradEl.getAttribute("y2"), 0, bbox.y, bbox.height);

  const stopEls = Array.from(gradEl.querySelectorAll("stop"));
  if (stopEls.length === 0) return null;

  const stops: number[] = [];
  for (const stopEl of stopEls) {
    const rawOffset = stopEl.getAttribute("offset") ?? "0";
    const offset = rawOffset.endsWith("%")
      ? clamp(parseFloat(rawOffset) / 100, 0, 1)
      : clamp(parseFloat(rawOffset) || 0, 0, 1);
    const computedStop = getComputedStyle(stopEl);
    const rgba = resolveCssColorToRgba(computedStop.stopColor || stopEl.getAttribute("stop-color")) ?? [
      1, 1, 1, 1,
    ];
    stops.push(round(offset, 4), rgba[0], rgba[1], rgba[2]);
  }

  return {
    start: [round(x1 * scale), round(y1 * scale)],
    end: [round(x2 * scale), round(y2 * scale)],
    stops,
    count: stopEls.length,
  };
}

function mapLineCap(raw: string): 1 | 2 | 3 {
  if (raw === "round") return 2;
  if (raw === "square") return 3;
  return 1;
}

function mapLineJoin(raw: string): 1 | 2 | 3 {
  if (raw === "round") return 2;
  if (raw === "bevel") return 3;
  return 1;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return Math.max(a, b);
  return Math.abs(Math.round((a * b) / gcd(a, b)));
}

function getEffectiveOpacity(el: Element, stopAt: Element): number {
  let opacity = 1;
  let curr: Element | null = el;
  while (curr && curr !== stopAt) {
    const raw = parseFloat(getComputedStyle(curr).opacity);
    if (Number.isFinite(raw)) {
      opacity *= clamp(raw, 0, 1);
    }
    curr = curr.parentElement;
  }
  return opacity * 100;
}

function getRelativeMatrix(
  svgRoot: SVGSVGElement,
  invSvgCtm: DOMMatrix | null,
  el: SVGGraphicsElement
): [number, number, number, number, number, number] {
  if (invSvgCtm && typeof el.getScreenCTM === "function") {
    const elCtm = el.getScreenCTM();
    if (elCtm) {
      const rel = invSvgCtm.multiply(elCtm);
      return [rel.a, rel.b, rel.c, rel.d, rel.e, rel.f];
    }
  }
  // Fallback identity matrix
  void svgRoot;
  return [1, 0, 0, 1, 0, 0];
}

// ============================================================================
// 7. Main Export Compiler
// ============================================================================
export function compileSvgToLottie(
  sourceSvg: SVGSVGElement,
  options: LottieExportOptions
): LottieDocument {
  const fps = options.fps ?? 60;
  const targetSize = Math.max(24, Math.round(options.size));
  const scale = targetSize / VIEWBOX_SIZE;

  // Mount an invisible 1:1 (48x48px) clone in the document so CSS px === SVG viewBox units
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.left = "-9999px";
  host.style.top = "-9999px";
  host.style.width = `${VIEWBOX_SIZE}px`;
  host.style.height = `${VIEWBOX_SIZE}px`;
  host.style.pointerEvents = "none";
  host.style.visibility = "hidden";
  host.style.overflow = "visible";

  const cloneSvg = sourceSvg.cloneNode(true) as SVGSVGElement;
  cloneSvg.setAttribute("width", String(VIEWBOX_SIZE));
  cloneSvg.setAttribute("height", String(VIEWBOX_SIZE));
  cloneSvg.setAttribute("viewBox", `0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`);
  // Always export live playback even if user paused preview to inspect a frame
  cloneSvg.removeAttribute("data-ml-paused");
  if (options.reducedMotion) {
    cloneSvg.setAttribute("data-ml-reduced", "true");
  } else {
    cloneSvg.removeAttribute("data-ml-reduced");
  }
  cloneSvg.style.setProperty("--ml-speed", String(options.speed));

  host.appendChild(cloneSvg);
  document.body.appendChild(host);

  try {
    // Force initial layout + style flush so Web Animations attach
    void cloneSvg.getBoundingClientRect();

    const animations =
      typeof cloneSvg.getAnimations === "function"
        ? cloneSvg.getAnimations({ subtree: true })
        : [];

    const durationsMs: number[] = [];
    let maxDelayMs = 0;

    for (const anim of animations) {
      const timing = anim.effect?.getComputedTiming();
      const dur = typeof timing?.duration === "number" && Number.isFinite(timing.duration) ? timing.duration : 0;
      const delay = typeof timing?.delay === "number" && Number.isFinite(timing.delay) ? timing.delay : 0;
      if (dur > 0) {
        durationsMs.push(Math.round(dur / 10) * 10);
      }
      if (delay > maxDelayMs) {
        maxDelayMs = delay;
      }
      anim.pause();
    }

    // Determine clean seamless loop duration
    let loopDurationMs = 1000;
    const uniqueDurations = Array.from(new Set(durationsMs)).filter((d) => d > 0);
    if (uniqueDurations.length === 1) {
      loopDurationMs = uniqueDurations[0];
    } else if (uniqueDurations.length > 1) {
      const maxDur = Math.max(...uniqueDurations);
      let combinedLcm = uniqueDurations[0];
      for (let idx = 1; idx < uniqueDurations.length; idx++) {
        combinedLcm = lcm(combinedLcm, uniqueDurations[idx]);
      }
      loopDurationMs = combinedLcm <= 4800 ? combinedLcm : maxDur;
    }

    const totalFrames = Math.max(12, Math.round((loopDurationMs / 1000) * fps));
    const frameStep = totalFrames > 140 ? 2 : 1;

    // Offset sampling past all positive animation-delays so staggered loops start in steady state
    const steadyCycles = Math.max(1, Math.ceil((maxDelayMs + loopDurationMs) / loopDurationMs));
    const loopStartMs = steadyCycles * loopDurationMs;

    const shapeEls = Array.from(
      cloneSvg.querySelectorAll<SVGGeometryElement>(SVG_SHAPE_SELECTOR)
    ).filter((el) => !el.closest("defs"));

    const sampledByEl = new Map<SVGGeometryElement, SampledFrame[]>();
    for (const el of shapeEls) {
      sampledByEl.set(el, []);
    }

    const svgCtm = typeof cloneSvg.getScreenCTM === "function" ? cloneSvg.getScreenCTM() : null;
    const invSvgCtm = svgCtm ? svgCtm.inverse() : null;

    const sampleFramesList: number[] = [];
    for (let f = 0; f < totalFrames; f += frameStep) {
      sampleFramesList.push(f);
    }
    if (sampleFramesList[sampleFramesList.length - 1] !== totalFrames) {
      sampleFramesList.push(totalFrames);
    }

    for (const frame of sampleFramesList) {
      const tMs = loopStartMs + (frame / fps) * 1000;
      for (const anim of animations) {
        anim.currentTime = tMs;
      }
      for (const el of shapeEls) {
        const computed = getComputedStyle(el);
        const matrix = getRelativeMatrix(cloneSvg, invSvgCtm, el);
        const opacity = getEffectiveOpacity(el, cloneSvg);
        const dashArray = parseDashArray(computed.strokeDasharray);
        const dashOffsetRaw = parseFloat(computed.strokeDashoffset);
        const dashOffset = Number.isFinite(dashOffsetRaw) ? dashOffsetRaw : 0;

        sampledByEl.get(el)!.push({
          frame,
          matrix,
          opacity,
          dashArray,
          dashOffset,
        });
      }
    }

    // Build Lottie layers (reversed so SVG last-painted element sits on top at index 0)
    const builtLayers: LottieLayer[] = [];

    shapeEls.forEach((el, elIdx) => {
      const frames = sampledByEl.get(el) ?? [];
      if (frames.length === 0) return;

      const { items: geomItems, isClosed, isCircle } = buildGeometryItems(el, scale);
      if (geomItems.length === 0) return;

      let bbox = { x: 0, y: 0, width: VIEWBOX_SIZE, height: VIEWBOX_SIZE };
      try {
        const b = el.getBBox();
        bbox = { x: b.x, y: b.y, width: b.width, height: b.height };
      } catch {
        // Keep fallback viewBox bbox
      }

      const [ax, ay] = chooseOptimalAnchor(bbox, frames);

      const posSamples: Array<{ frame: number; value: [number, number, number] }> = [];
      const scaleSamples: Array<{ frame: number; value: [number, number, number] }> = [];
      const rotSamples: Array<{ frame: number; value: number }> = [];
      const opacitySamples: Array<{ frame: number; value: number }> = [];

      let prevAngle: number | null = null;
      for (const sf of frames) {
        const dec = decomposeMatrixWithAnchor(sf.matrix, ax, ay, scale, prevAngle);
        prevAngle = dec.r;
        posSamples.push({ frame: sf.frame, value: dec.p });
        scaleSamples.push({ frame: sf.frame, value: dec.s });
        rotSamples.push({ frame: sf.frame, value: dec.r });
        opacitySamples.push({ frame: sf.frame, value: sf.opacity });
      }

      // Compute paint styles from computed CSS (frame 0)
      const computed = getComputedStyle(el);
      const rawFillAttr = el.getAttribute("fill") ?? computed.fill;
      const rawStrokeAttr = el.getAttribute("stroke") ?? computed.stroke;
      const fillOpacityRaw = parseFloat(computed.fillOpacity);
      const fillOpacity = Number.isFinite(fillOpacityRaw) ? fillOpacityRaw : 1;
      const strokeOpacityRaw = parseFloat(computed.strokeOpacity);
      const strokeOpacity = Number.isFinite(strokeOpacityRaw) ? strokeOpacityRaw : 1;
      const strokeWidthRaw = parseFloat(computed.strokeWidth);
      const strokeWidth = Number.isFinite(strokeWidthRaw) ? strokeWidthRaw : 0;

      let totalLen = 0;
      try {
        totalLen = el.getTotalLength();
      } catch {
        totalLen = 0;
      }

      // Check dash / Trim Path behaviour
      const hasAnyDash = frames.some((f) => f.dashArray !== null && f.dashArray.length > 0);
      let trimPathItem: Record<string, unknown> | null = null;
      let strokeDashesItem: Record<string, unknown>[] | null = null;

      if (hasAnyDash && totalLen > 0.1) {
        const firstDash = frames.find((f) => f.dashArray)?.dashArray ?? [totalLen, totalLen];
        const dashPeriod = firstDash[0] + (firstDash[1] ?? firstDash[0]);
        const isRepeatingPattern =
          dashPeriod < totalLen * 0.85 &&
          frames.every((f) => {
            const d = f.dashArray;
            return d && Math.abs(d[0] - firstDash[0]) < 0.1 && Math.abs(f.dashOffset - frames[0].dashOffset) < 0.1;
          });

        if (isRepeatingPattern) {
          strokeDashesItem = [
            { n: "d", nm: "dash", v: { a: 0, k: round(firstDash[0] * scale) } },
            { n: "g", nm: "gap", v: { a: 0, k: round((firstDash[1] ?? firstDash[0]) * scale) } },
            { n: "o", nm: "offset", v: { a: 0, k: round(frames[0].dashOffset * scale) } },
          ];
        } else {
          // Map single-arc / progressive draw animations to native Lottie Trim Paths (tm)
          const circleAngleShift = isCircle ? 90 : 0;
          const sSamples: Array<{ frame: number; value: number }> = [];
          const eSamples: Array<{ frame: number; value: number }> = [];
          const oSamples: Array<{ frame: number; value: number }> = [];

          for (const sf of frames) {
            const dash = sf.dashArray?.[0] ?? totalLen;
            const offset = sf.dashOffset;

            if (!isClosed || dash >= totalLen * 0.98) {
              // Progressive draw / erase along [0, totalLen]
              const segStart = clamp(-offset, 0, totalLen);
              const segEnd = clamp(-offset + dash, 0, totalLen);
              sSamples.push({ frame: sf.frame, value: (segStart / totalLen) * 100 });
              eSamples.push({ frame: sf.frame, value: (segEnd / totalLen) * 100 });
              oSamples.push({ frame: sf.frame, value: circleAngleShift });
            } else {
              // Closed wrapping arc (e.g. spinners, circle-line sweep)
              const endPct = clamp((dash / totalLen) * 100, 0.1, 100);
              const offsetDeg = (-offset / totalLen) * 360 + circleAngleShift;
              sSamples.push({ frame: sf.frame, value: 0 });
              eSamples.push({ frame: sf.frame, value: endPct });
              oSamples.push({ frame: sf.frame, value: offsetDeg });
            }
          }

          trimPathItem = {
            ty: "tm",
            s: buildScalarProp(sSamples, 0.05),
            e: buildScalarProp(eSamples, 0.05),
            o: buildScalarProp(oSamples, 0.05),
            m: 1,
            nm: "Trim Paths",
          };
        }
      }

      const groupItems: Record<string, unknown>[] = [...geomItems];
      if (trimPathItem) {
        groupItems.push(trimPathItem);
      }

      // Paint stroke BEFORE fill in Lottie `it` array so stroke renders on top of fill
      if (strokeWidth > 0 && rawStrokeAttr && rawStrokeAttr !== "none") {
        if (rawStrokeAttr.startsWith("url(")) {
          const grad = parseLinearGradient(cloneSvg, rawStrokeAttr, bbox, scale);
          if (grad) {
            const gsItem: Record<string, unknown> = {
              ty: "gs",
              t: 1,
              s: { a: 0, k: grad.start },
              e: { a: 0, k: grad.end },
              g: { p: grad.count, k: { a: 0, k: grad.stops } },
              o: { a: 0, k: round(strokeOpacity * 100) },
              w: { a: 0, k: round(strokeWidth * scale) },
              lc: mapLineCap(computed.strokeLinecap),
              lj: mapLineJoin(computed.strokeLinejoin),
              ml: 4,
              nm: "Gradient Stroke",
            };
            if (strokeDashesItem) gsItem.d = strokeDashesItem;
            groupItems.push(gsItem);
          }
        } else {
          const strokeRgba = resolveCssColorToRgba(computed.stroke);
          if (strokeRgba && strokeRgba[3] > 0) {
            const stItem: Record<string, unknown> = {
              ty: "st",
              c: { a: 0, k: [strokeRgba[0], strokeRgba[1], strokeRgba[2], 1] },
              o: { a: 0, k: round(strokeRgba[3] * strokeOpacity * 100) },
              w: { a: 0, k: round(strokeWidth * scale) },
              lc: mapLineCap(computed.strokeLinecap),
              lj: mapLineJoin(computed.strokeLinejoin),
              ml: 4,
              nm: "Stroke",
            };
            if (strokeDashesItem) stItem.d = strokeDashesItem;
            groupItems.push(stItem);
          }
        }
      }

      if (rawFillAttr && rawFillAttr !== "none") {
        if (rawFillAttr.startsWith("url(")) {
          const grad = parseLinearGradient(cloneSvg, rawFillAttr, bbox, scale);
          if (grad) {
            groupItems.push({
              ty: "gf",
              t: 1,
              s: { a: 0, k: grad.start },
              e: { a: 0, k: grad.end },
              g: { p: grad.count, k: { a: 0, k: grad.stops } },
              o: { a: 0, k: round(fillOpacity * 100) },
              r: computed.fillRule === "evenodd" ? 2 : 1,
              nm: "Gradient Fill",
            });
          }
        } else {
          const fillRgba = resolveCssColorToRgba(computed.fill);
          if (fillRgba && fillRgba[3] > 0) {
            groupItems.push({
              ty: "fl",
              c: { a: 0, k: [fillRgba[0], fillRgba[1], fillRgba[2], 1] },
              o: { a: 0, k: round(fillRgba[3] * fillOpacity * 100) },
              r: computed.fillRule === "evenodd" ? 2 : 1,
              nm: "Fill",
            });
          }
        }
      }

      // Mandatory group transform terminator
      groupItems.push({
        ty: "tr",
        p: { a: 0, k: [0, 0] },
        a: { a: 0, k: [0, 0] },
        s: { a: 0, k: [100, 100] },
        r: { a: 0, k: 0 },
        o: { a: 0, k: 100 },
        sk: { a: 0, k: 0 },
        sa: { a: 0, k: 0 },
        nm: "Transform",
      });

      builtLayers.push({
        ddd: 0,
        ind: shapeEls.length - elIdx,
        ty: 4,
        nm: `${el.tagName.toLowerCase()}-${elIdx + 1}`,
        sr: 1,
        ks: {
          o: buildScalarProp(opacitySamples, 0.1),
          r: buildScalarProp(rotSamples, 0.05),
          p: buildVec3Prop(posSamples, 0.03),
          a: { a: 0, k: [round(ax * scale), round(ay * scale), 0] },
          s: buildVec3Prop(scaleSamples, 0.05),
        },
        ao: 0,
        shapes: [
          {
            ty: "gr",
            it: groupItems,
            nm: "Shape Group",
          },
        ],
        ip: 0,
        op: totalFrames,
        st: 0,
        bm: 0,
      });
    });

    // Reverse layers so SVG paint order (last child on top) matches Lottie (index 0 on top)
    builtLayers.reverse();

    return {
      v: "5.12.2",
      fr: fps,
      ip: 0,
      op: totalFrames,
      w: targetSize,
      h: targetSize,
      nm: options.name,
      ddd: 0,
      assets: [],
      layers: builtLayers,
      meta: {
        g: "RB Design System Lottie Exporter",
        a: "RB Design System",
        k: `${options.name}, lottie, micro-animation`,
        d: `Exported at ${targetSize}x${targetSize}px (${options.speed}x speed)`,
      },
    };
  } finally {
    host.remove();
  }
}

export function downloadLottieJson(doc: LottieDocument, filenameBase: string): void {
  const safeName = filenameBase.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "animation";
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName}.lottie.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

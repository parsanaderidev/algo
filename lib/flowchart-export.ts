import { buildEdgePath, getFlowBounds, getNodeDimensions } from "@/lib/flowchart-layout";
import { formatBoundaryText, localizeEdgeLabel, type Locale } from "@/lib/i18n";
import type { FlowEdge, FlowNode } from "@/types/algo";

export interface ExportFlowchartOptions {
  title: string;
  description?: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  locale: Locale;
  isDark?: boolean;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapSvgLines(text: string, maxChars: number): string[] {
  const trimmed = text.trim() || " ";
  const explicit = trimmed.split(/\n/);
  if (explicit.length > 1) return explicit.slice(0, 3);
  if (trimmed.length <= maxChars) return [trimmed];

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
    if (lines.length === 2) break;
  }
  if (current && lines.length < 2) lines.push(current);
  return lines;
}

/**
 * Generates a polished, publication-ready SVG string reflecting Algo's exact
 * design system: subtle dot-grid backdrop, clean header, exact dynamic shapes,
 * smooth rounded connectors, centered Yes/No pills, and minimal attribution footer.
 */
export function buildStyledExportSvg({
  title,
  description,
  nodes,
  edges,
  locale,
  isDark = false,
}: ExportFlowchartOptions): { svg: string; width: number; height: number } {
  const bounds = getFlowBounds({ nodes });
  const frameInset = 14;
  const padX = 72;
  const headerH = description ? 82 : 64;
  const footerInnerH = 44;
  const footerDividerY = frameInset + headerH + 36 + bounds.height + 42;
  const canvasW = Math.ceil(Math.max(bounds.width + padX * 2, 680));
  const canvasH = Math.ceil(footerDividerY + footerInnerH + frameInset);

  const offsetX = Math.round((canvasW - bounds.width) / 2 - bounds.minX);
  const offsetY = Math.round(frameInset + headerH + 36 - bounds.minY);
  const headerDividerY = frameInset + headerH;
  const footerCenterY = footerDividerY + footerInnerH / 2;

  const isFa = locale === "fa";
  const fontFamily = isFa
    ? "Peyda, Vazirmatn, sans-serif"
    : "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";

  // Palette matching Algo / Radix tokens
  const palette = isDark
    ? {
        bg: "#0a0a0a",
        frameBg: "#111111",
        frameBorder: "#262626",
        dot: "#222222",
        nodeFill: "#141414",
        nodeStroke: "#3a3a3a",
        nodeText: "#ededed",
        edgeStroke: "#a3a3a3",
        pillFill: "#161616",
        pillBorder: "#2e2e2e",
        pillText: "#d4d4d4",
        titleText: "#ededed",
        subText: "#8f8f8f",
        accent: "#3291ff",
        divider: "#232323",
      }
    : {
        bg: "#f7f7f8",
        frameBg: "#fafafa",
        frameBorder: "#e5e5e5",
        dot: "#e2e2e5",
        nodeFill: "#ffffff",
        nodeStroke: "#c7c7cc",
        nodeText: "#171717",
        edgeStroke: "#525252",
        pillFill: "#ffffff",
        pillBorder: "#d4d4d8",
        pillText: "#404040",
        titleText: "#171717",
        subText: "#737373",
        accent: "#0070f3",
        divider: "#e5e5e5",
      };

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const edgeMarkup = edges
    .map((edge) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return "";
      const displayLabel = localizeEdgeLabel(edge.label, locale);
      const { d, labelPoint } = buildEdgePath(from, to, edge.fromSide, edge.toSide);
      let labelSvg = "";
      if (displayLabel) {
        const pillW = Math.max(40, displayLabel.length * 8 + 18);
        labelSvg = `
          <rect x="${labelPoint.x - pillW / 2}" y="${labelPoint.y - 10.5}" width="${pillW}" height="21" rx="6" fill="${palette.pillFill}" stroke="${palette.pillBorder}" stroke-width="1" />
          <text x="${labelPoint.x}" y="${labelPoint.y}" text-anchor="middle" dominant-baseline="central" font-family="${fontFamily}" font-size="11" font-weight="500" fill="${palette.pillText}">${escapeXml(displayLabel)}</text>`;
      }
      return `<path d="${d}" fill="none" stroke="${palette.edgeStroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#export-arrow)" />${labelSvg}`;
    })
    .join("\n");

  const nodeMarkup = nodes
    .map((rawNode) => {
      const node =
        rawNode.type === "start" || rawNode.type === "end"
          ? { ...rawNode, text: formatBoundaryText(rawNode.type, rawNode.text, locale) }
          : rawNode;
      const dim = getNodeDimensions(node);
      const isWideScript = /[\u0600-\u06ff]/.test(node.text);
      const maxChars =
        node.type === "condition" ? (isWideScript ? 18 : 20) : isWideScript ? 24 : 26;
      const lines = wrapSvgLines(node.text, maxChars);
      const textDir = isWideScript ? 'direction="rtl"' : "";
      const textSvg =
        lines.length === 1
          ? `<text x="${node.x}" y="${node.y}" ${textDir} text-anchor="middle" dominant-baseline="central" font-family="${fontFamily}" font-size="13" font-weight="500" fill="${palette.nodeText}">${escapeXml(lines[0])}</text>`
          : `<text x="${node.x}" y="${node.y}" ${textDir} text-anchor="middle" dominant-baseline="central" font-family="${fontFamily}" font-size="13" font-weight="500" fill="${palette.nodeText}">${lines
              .map(
                (line, idx) =>
                  `<tspan x="${node.x}" dy="${idx === 0 ? `${-(lines.length - 1) * 0.62}em` : "1.28em"}">${escapeXml(line)}</tspan>`,
              )
              .join("")}</text>`;

      let shapeSvg = "";
      if (node.type === "start" || node.type === "end") {
        shapeSvg = `<rect x="${node.x - dim.halfW}" y="${node.y - dim.halfH}" width="${dim.width}" height="${dim.height}" rx="${dim.halfH}" ry="${dim.halfH}" fill="${palette.nodeFill}" stroke="${palette.nodeStroke}" stroke-width="1.5" filter="url(#node-shadow)" />`;
      } else if (node.type === "io") {
        const skew = 16;
        const pts = `${node.x - dim.halfW + skew},${node.y - dim.halfH} ${node.x + dim.halfW},${node.y - dim.halfH} ${node.x + dim.halfW - skew},${node.y + dim.halfH} ${node.x - dim.halfW},${node.y + dim.halfH}`;
        shapeSvg = `<polygon points="${pts}" fill="${palette.nodeFill}" stroke="${palette.nodeStroke}" stroke-width="1.5" stroke-linejoin="round" filter="url(#node-shadow)" />`;
      } else if (node.type === "condition") {
        const pts = `${node.x},${node.y - dim.halfH} ${node.x + dim.halfW},${node.y} ${node.x},${node.y + dim.halfH} ${node.x - dim.halfW},${node.y}`;
        shapeSvg = `<polygon points="${pts}" fill="${palette.nodeFill}" stroke="${palette.nodeStroke}" stroke-width="1.5" stroke-linejoin="round" filter="url(#node-shadow)" />`;
      } else {
        shapeSvg = `<rect x="${node.x - dim.halfW}" y="${node.y - dim.halfH}" width="${dim.width}" height="${dim.height}" rx="8" ry="8" fill="${palette.nodeFill}" stroke="${palette.nodeStroke}" stroke-width="1.5" filter="url(#node-shadow)" />`;
      }
      return `${shapeSvg}\n${textSvg}`;
    })
    .join("\n");

  const headerAlignX = isFa ? canvasW - 36 : 36;
  const headerAnchor = isFa ? "end" : "start";
  const dirAttr = isFa ? 'direction="rtl"' : "";
  const footerText = isFa ? "ساخته‌شده با الگو" : "Created with Algo";
  const safeTitle = escapeXml(title.slice(0, 72));
  const safeDesc = description ? escapeXml(description.slice(0, 110)) : "";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasW} ${canvasH}" width="${canvasW}" height="${canvasH}">
  <defs>
    <clipPath id="header-clip">
      <rect x="32" y="${frameInset}" width="${canvasW - 64}" height="${headerH}" />
    </clipPath>
    <clipPath id="footer-clip">
      <rect x="32" y="${footerDividerY}" width="${canvasW - 64}" height="${footerInnerH}" />
    </clipPath>
    <pattern id="algo-dots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1.15" fill="${palette.dot}" />
    </pattern>
    <marker id="export-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${palette.edgeStroke}" />
    </marker>
    <filter id="node-shadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" flood-color="#000000" flood-opacity="${isDark ? "0.35" : "0.06"}" />
    </filter>
  </defs>

  <rect x="0" y="0" width="${canvasW}" height="${canvasH}" fill="${palette.bg}" />
  <rect x="${frameInset}" y="${frameInset}" width="${canvasW - frameInset * 2}" height="${canvasH - frameInset * 2}" rx="16" fill="${palette.frameBg}" stroke="${palette.frameBorder}" stroke-width="1" />
  <rect x="${frameInset + 1}" y="${headerDividerY}" width="${canvasW - frameInset * 2 - 2}" height="${footerDividerY - headerDividerY}" fill="url(#algo-dots)" />

  <!-- Header -->
  <g clip-path="url(#header-clip)">
    <text x="${headerAlignX}" y="${description ? frameInset + 30 : frameInset + headerH / 2}" ${dirAttr} text-anchor="${headerAnchor}" dominant-baseline="central" font-family="${fontFamily}" font-size="19" font-weight="600" fill="${palette.titleText}">${safeTitle}</text>
    ${
      safeDesc
        ? `<text x="${headerAlignX}" y="${frameInset + 56}" ${dirAttr} text-anchor="${headerAnchor}" dominant-baseline="central" font-family="${fontFamily}" font-size="12.5" fill="${palette.subText}">${safeDesc}</text>`
        : ""
    }
  </g>
  <line x1="${frameInset}" y1="${headerDividerY}" x2="${canvasW - frameInset}" y2="${headerDividerY}" stroke="${palette.divider}" stroke-width="1" />

  <!-- Flowchart Diagram -->
  <g transform="translate(${offsetX}, ${offsetY})">
    ${edgeMarkup}
    ${nodeMarkup}
  </g>

  <!-- Subtle Footer — vertically centered inside the 44px footer band and clipped safely -->
  <line x1="${frameInset}" y1="${footerDividerY}" x2="${canvasW - frameInset}" y2="${footerDividerY}" stroke="${palette.divider}" stroke-width="1" />
  <g clip-path="url(#footer-clip)">
    <g transform="translate(${isFa ? canvasW - 54 : 36}, ${footerCenterY - 9})">
      <rect x="0" y="0" width="18" height="18" rx="4" fill="none" stroke="${palette.subText}" stroke-width="1.4" />
      <path d="M5.8 12.6L9 5.4L12.2 12.6M7 10.4H11" stroke="${palette.subText}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    </g>
    <text x="${isFa ? canvasW - 62 : 62}" y="${footerCenterY}" ${dirAttr} text-anchor="${isFa ? "end" : "start"}" dominant-baseline="central" font-family="${fontFamily}" font-size="12" font-weight="500" fill="${palette.subText}">${escapeXml(footerText)}</text>
  </g>
</svg>`;

  return { svg, width: canvasW, height: canvasH };
}

function makeFilename(title: string, ext: "svg" | "png"): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "flowchart"}.${ext}`;
}

export function downloadFlowchartSvg(options: ExportFlowchartOptions): void {
  const { svg } = buildStyledExportSvg(options);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = makeFilename(options.title, "svg");
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadFlowchartPng(
  options: ExportFlowchartOptions,
): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed even if fonts API fails
    }
  }

  const { svg, width, height } = buildStyledExportSvg(options);
  const scale = 2;
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png", 1),
    );
    if (!pngBlob) return;

    const pngUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = makeFilename(options.title, "png");
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(pngUrl);
  } finally {
    URL.revokeObjectURL(url);
  }
}
